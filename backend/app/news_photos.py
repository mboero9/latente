"""Read actual news-article OpenGraph photos from approved sports publishers.

No guessed player image, general sports illustration, site logo or arbitrary
image scraping. Client receives a publisher-hosted photo only if the fetched
page title corresponds to the requested headline.
"""
from __future__ import annotations

from difflib import SequenceMatcher
from functools import lru_cache
from html.parser import HTMLParser
from html import unescape
from urllib.parse import urljoin, urlsplit

import httpx
from fastapi import APIRouter, Query

router = APIRouter()

ARTICLE_HOSTS = frozenset({
    "www.bbc.co.uk", "www.bbc.com", "www.espn.com",
    "www.espn.co.uk", "www.espn.in",
    "thehockeynews.com", "www.thehockeynews.com",
    "www.formula1.com", "www.motogp.com",
    "www.nfl.com", "www.nhl.com", "www.mlb.com",
    "www.wnba.com", "www.nba.com", "www.world.rugby",
    "www.fiba.basketball", "www.pgatour.com",
    "www.icc-cricket.com", "www.ufc.com",
    "www.afl.com.au", "www.cahockey.org.ar",
    "www.ihf.info", "www.fivb.com",
    "bwfbadminton.com", "www.pokernews.com",
    "www.mmafighting.com", "www.boxingscene.com",
    "en.volleyballworld.com",
})


def _article_url(value: str) -> bool:
    try:
        parts = urlsplit(value)
        return (parts.scheme == "https" and parts.hostname in ARTICLE_HOSTS
                and parts.port in (None, 443)
                and not parts.username and not parts.password
                and len(parts.path) > 8)
    except ValueError:
        return False


def _photo_url(value: str, article_url: str) -> str:
    value = urljoin(article_url, unescape(value.strip()))
    try:
        parsed = urlsplit(value)
        if not (parsed.scheme == "https" and parsed.hostname
                and parsed.port in (None, 443) and not parsed.username
                and not parsed.password and len(value) < 1600):
            return ""
        host = parsed.hostname.lower()
        if host == "localhost" or host.endswith((".localhost", ".local")):
            return ""
        # Reject ordinary branding placeholders / favicons as "news photos".
        lower_path = parsed.path.lower()
        if any(x in lower_path for x in ("favicon", "site-logo", "default-avatar", "placeholder")):
            return ""
        if lower_path.endswith((".svg", ".gif", ".ico")):
            return ""
        return value
    except ValueError:
        return ""


class _Meta(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.image = ""
        self.title = ""
        self.twitter_image = ""

    def handle_starttag(self, tag: str, attrs: list):
        if tag.lower() != "meta":
            return
        meta = dict(attrs)
        key = (meta.get("property") or meta.get("name") or "").strip().lower()
        content = (meta.get("content") or "").strip()
        if key == "og:image" and content and not self.image:
            self.image = content
        elif key in {"og:title", "twitter:title"} and content and not self.title:
            self.title = unescape(content)
        elif key == "twitter:image" and content and not self.twitter_image:
            self.twitter_image = content


def _same_article(expected: str, actual: str) -> bool:
    if not expected or not actual:
        return False
    a = " ".join(expected.casefold().split())
    b = " ".join(actual.casefold().split())
    # Publishers append a site suffix or shorten a subtitle. Do not accept
    # generic category pages merely because their URL is on the allowlist.
    return a in b or SequenceMatcher(None, a, b).ratio() >= .54


@lru_cache(maxsize=500)
def _fetch_article_photo(url: str, title: str) -> str:
    if not _article_url(url):
        return ""
    try:
        headers = {"User-Agent": "Mozilla/5.0 (compatible; LatenteNoticias/1.0)",
                   "Accept": "text/html"}
        with httpx.Client(timeout=httpx.Timeout(5.5), follow_redirects=False,
                          trust_env=False, headers=headers) as client:
            response = client.get(url)
            if response.status_code in (301, 302, 307, 308):
                redirect = urljoin(url, response.headers.get("location", ""))
                if not _article_url(redirect):
                    return ""
                response = client.get(redirect)
                url = redirect
        if response.status_code != 200 or "text/html" not in response.headers.get("content-type", ""):
            return ""
        meta = _Meta()
        meta.feed(response.text[:700_000])
        if not _same_article(title, meta.title):
            return ""
        return _photo_url(meta.image or meta.twitter_image, url)
    except (httpx.HTTPError, ValueError, TypeError, UnicodeError):
        return ""


@router.get("/api/news/photo")
def news_article_photo(url: str = Query(..., min_length=15, max_length=1100),
                       title: str = Query(..., min_length=6, max_length=200)):
    return {"image": _fetch_article_photo(url, title)}
