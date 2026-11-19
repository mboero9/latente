"""Publish true article photographs as small first-party WebP thumbnails.

Only approved publisher article URLs and their image CDN hosts are requested.
This is not an open proxy. Absence or failed verification returns 404 so the
frontend displays a text card instead of an unrelated or synthetic photograph.
"""
from __future__ import annotations

import io
import json
import re
from difflib import SequenceMatcher
from functools import lru_cache
from html import unescape
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

import httpx
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
from PIL import Image, ImageOps, UnidentifiedImageError

router = APIRouter()
ARTICLE_HOSTS = frozenset({
    "www.bbc.co.uk", "www.bbc.com", "www.espn.com",
    "www.espn.co.uk", "www.espn.in",
    "thehockeynews.com", "www.thehockeynews.com",
    "www.formula1.com", "www.motogp.com", "www.nfl.com", "www.nhl.com",
    "www.mlb.com", "www.wnba.com", "www.nba.com", "www.world.rugby",
    "www.fiba.basketball", "www.pgatour.com", "www.icc-cricket.com",
    "www.ufc.com", "www.afl.com.au", "www.cahockey.org.ar",
    "www.ihf.info", "www.fivb.com", "bwfbadminton.com",
    "www.pokernews.com", "www.mmafighting.com", "www.boxingscene.com",
    "en.volleyballworld.com", "www.ole.com.ar", "ge.globo.com", "www.theguardian.com",
    "www.skysports.com", "www.nytimes.com", "www.autosport.com",
    "www.reuters.com", "www.cbssports.com",
    "es.motorsport.com", "www.motorsport.com", "es.pokernews.com",
})
# Official media / publisher CDNs only. Keep explicit to prevent SSRF.
PHOTO_HOST_SUFFIXES = (
    "formula1.com", "bbci.co.uk", "bbc.co.uk", "bbc.com",
    "espncdn.com", "espn.com", "minutemediacdn.com",
    "thehockeynews.com", "motogp.com", "dorna.com",
    "nhl.com", "nfl.com", "mlb.com", "nba.com", "wnba.com",
    "world.rugby", "fiba.basketball", "pgatour.com",
    "icc-cricket.com", "ufc.com", "afl.com.au",
    "cahockey.org.ar", "ihf.info", "fivb.com",
    "volleyballworld.com", "bwfbadminton.com",
    "pokernews.com", "mmafighting.com", "boxingscene.com",
    "cloudinary.com", "ole.com.ar", "globo.com", "glbimg.com", "clarin.com",
    "guim.co.uk", "theguardian.com", "365dm.com", "skysports.com",
    "autosport.com", "motorsport.com", "nytimes.com", "nyt.com", "cbssports.com",
)


def _public_https(value: str, hosts: frozenset[str] | None = None) -> bool:
    try:
        p = urlsplit(value)
        if p.scheme != "https" or not p.hostname or p.port not in (None, 443):
            return False
        if p.username or p.password or not p.hostname.isascii() or len(value) > 1800:
            return False
        host = p.hostname.lower().rstrip(".")
        if host in ("localhost", "0.0.0.0") or host.endswith((".local", ".localhost")):
            return False
        if hosts is not None:
            return host in hosts
        return any(host == s or host.endswith("." + s) for s in PHOTO_HOST_SUFFIXES)
    except ValueError:
        return False


def _article_url(value: str) -> bool:
    if not _public_https(value, ARTICLE_HOSTS):
        return False
    path = urlsplit(value).path.strip("/")
    # Only a specific article can supply a photo, not a media homepage or feed.
    return len(path) > 24 and "/" in path and not path.endswith((
        "/latest-news", "/news/latest", "/media-center/news", "/news"
    ))


def _photo_url(value: str, page_url: str) -> str:
    uri = urljoin(page_url, unescape(value.strip()))
    if not _public_https(uri):
        return ""
    path = urlsplit(uri).path.lower()
    if any(x in path for x in (
        "favicon", "site-logo", "placeholder", "logo-default",
        "default-avatar", "app-icon"
    )) or path.endswith((".svg", ".gif", ".ico")):
        return ""
    return uri


class _Meta(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.og_image = ""
        self.twitter_image = ""
        self.og_title = ""
        self.ld_images: list[str] = []
        self.figure_images: list[str] = []
        self._script_ld = False
        self._ld = []
        self._figure = 0

    def handle_starttag(self, tag: str, attrs: list):
        attrs = dict(attrs)
        if tag == "meta":
            key = (attrs.get("property") or attrs.get("name") or "").lower().strip()
            val = (attrs.get("content") or "").strip()
            if key in ("og:image", "og:image:url") and val and not self.og_image:
                self.og_image = val
            elif key == "twitter:image" and val and not self.twitter_image:
                self.twitter_image = val
            elif key in ("og:title", "twitter:title") and val and not self.og_title:
                self.og_title = unescape(val)
        elif tag == "script" and "ld+json" in attrs.get("type", "").lower():
            self._script_ld = True
            self._ld = []
        elif tag == "figure":
            self._figure += 1
        elif tag == "img" and self._figure:
            url = attrs.get("src") or attrs.get("data-src") or ""
            if url and len(self.figure_images) < 8:
                self.figure_images.append(url)

    def handle_endtag(self, tag: str):
        if tag == "figure":
            self._figure = max(0, self._figure - 1)
        if tag == "script" and self._script_ld:
            self._script_ld = False
            try:
                raw = json.loads("".join(self._ld)[:200_000])
                for data in (raw if isinstance(raw, list) else [raw]):
                    if not isinstance(data, dict):
                        continue
                    graph = data.get("@graph")
                    for obj in (graph if isinstance(graph, list) else [data]):
                        if not isinstance(obj, dict):
                            continue
                        typ = str(obj.get("@type", "")).lower()
                        if not any(t in typ for t in ("article", "news", "reportage")):
                            continue
                        image = obj.get("image")
                        for val in (image if isinstance(image, list) else [image]):
                            url = val if isinstance(val, str) else val.get("url") if isinstance(val, dict) else ""
                            if url:
                                self.ld_images.append(url)
            except (ValueError, TypeError):
                pass

    def handle_data(self, data: str):
        if self._script_ld and sum(map(len, self._ld)) < 200_000:
            self._ld.append(data)


def _same_article(expected: str, actual: str) -> bool:
    if not expected or not actual:
        return False
    a = " ".join(re.findall(r"\w+", expected.lower()))
    b = " ".join(re.findall(r"\w+", actual.lower()))
    return a in b or SequenceMatcher(None, a, b).ratio() >= .52


@lru_cache(maxsize=384)
def _resolve_article_image(url: str, title: str) -> str:
    if not _article_url(url):
        return ""
    try:
        headers = {"User-Agent": "Mozilla/5.0 (compatible; LatenteNoticias/1.0)",
                   "Accept": "text/html"}
        with httpx.Client(timeout=httpx.Timeout(7.0), follow_redirects=False,
                          trust_env=False, headers=headers) as client:
            for _ in range(3):
                r = client.get(url)
                if r.status_code in (301, 302, 303, 307, 308):
                    redirected = urljoin(url, r.headers.get("location", ""))
                    if not _article_url(redirected):
                        return ""
                    url = redirected
                    continue
                if r.status_code != 200 or "text/html" not in r.headers.get("content-type", ""):
                    return ""
                if len(r.content) > 1_500_000:
                    return ""
                parser = _Meta()
                parser.feed(r.text)
                # The feed sometimes publishes a translated title. Trust the
                # source article's own metadata for a specific article URL.
                if not parser.og_title and not parser.ld_images:
                    return ""
                for candidate in (
                    parser.og_image, parser.twitter_image,
                    *parser.ld_images, *parser.figure_images
                ):
                    photo = _photo_url(candidate, url) if candidate else ""
                    if photo:
                        return photo
                return ""
    except (httpx.HTTPError, ValueError, UnicodeError, TypeError):
        return ""
    return ""


@lru_cache(maxsize=384)
def _make_thumb(url: str, title: str) -> bytes | None:
    remote = _resolve_article_image(url, title)
    if not remote:
        return None
    try:
        with httpx.Client(timeout=httpx.Timeout(7.0), follow_redirects=False,
                          trust_env=False, headers={"Accept":"image/avif,image/webp,image/jpeg,image/png,image/*"}) as client:
            image_url=remote
            payload=None
            for _ in range(3):
                with client.stream("GET", image_url) as r:
                    if r.status_code in (301,302,303,307,308):
                        redirected=urljoin(image_url,r.headers.get("location",""))
                        if not _public_https(redirected):
                            return None
                        image_url=redirected
                        continue
                    if r.status_code != 200 or not r.headers.get("content-type","").lower().startswith("image/"):
                        return None
                    chunks=[]
                    length=0
                    for chunk in r.iter_bytes():
                        length+=len(chunk)
                        if length > 5_000_000:
                            return None
                        chunks.append(chunk)
                    payload=b"".join(chunks)
                    break
            if not payload:
                return None
        with Image.open(io.BytesIO(payload)) as image:
            if image.width < 280 or image.height < 160 or image.width*image.height>24_000_000:
                return None
            image = ImageOps.exif_transpose(image).convert("RGB")
            image = ImageOps.fit(image, (640, 360), method=Image.Resampling.LANCZOS)
            out=io.BytesIO()
            image.save(out, "WEBP", quality=78, method=4)
            return out.getvalue()
    except (httpx.HTTPError, UnidentifiedImageError, OSError, ValueError):
        return None


@router.get("/api/news/thumb")
def news_thumb(url: str = Query(..., min_length=15, max_length=1300),
               title: str = Query(..., min_length=6, max_length=200)):
    result = _make_thumb(url, title)
    if not result:
        raise HTTPException(404, "No hay una foto verificable para esta noticia")
    return Response(content=result, media_type="image/webp",
                    headers={"Cache-Control":"public, max-age=86400",
                             "X-Content-Type-Options":"nosniff"})


@router.get("/api/news/photo")
def news_article_photo(url: str = Query(..., min_length=15, max_length=1300),
                       title: str = Query(..., min_length=6, max_length=200)):
    return {"image": _resolve_article_image(url, title)}
