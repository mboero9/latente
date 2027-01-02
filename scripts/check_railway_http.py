"""Exercise the disposable Railway Compose stack, never production."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import re
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen

BASE = "http://127.0.0.1:8088"
AGENTS = ("Mozilla/5.0 (availability-test)", "AdsBot-Google", "Googlebot")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def get(path, agent=AGENTS[0]):
    request = Request(BASE + path, headers={"User-Agent": agent})
    try:
        response = build_opener(NoRedirect).open(request, timeout=40)
    except HTTPError as error:
        response = error
    with response:
        return response.status, response.headers, response.read()


def comparable_body(body: bytes) -> bytes:
    # nginx deliberately generates a unique CSP nonce per HTML response.
    # Every other byte must still be identical across human/crawler requests.
    return re.sub(rb'nonce="[a-f0-9]{32}"', b'nonce="PER_RESPONSE_NONCE"', body)


def check_news_cover():
    """The lead story's local artwork must load as an image, not the SPA fallback."""
    code, _, index = get("/noticias/")
    assert code == 200, code
    lead = re.search(rb'<article\b[^>]*>\s*<a href="(/noticias/[a-z0-9-]+/)"', index)
    assert lead, "Missing lead story in Latente News"
    path = lead[1].decode("ascii")
    code, _, article = get(path)
    assert code == 200, (path, code)
    assert f'rel="canonical" href="https://latente.ar{path}"'.encode() in article, path
    hero = re.search(rb'<figure class="portada">\s*<img\b[^>]*\bsrc="([^"]+)"', article)
    assert hero, path
    src = hero[1]
    if src.startswith(b"/images/notas/"):
        card = index[lead.start():].split(b"</article>", 1)[0]
        assert b'src="' + src + b'"' in card, path
    preview = re.search(rb'<meta property="og:image" content="https://latente\.ar(/images/notas/[^"]+)"', article)
    assert preview, path
    for image in {src, preview[1]}:
        if image.startswith(b"/images/notas/"):
            code, headers, body = get(image.decode("ascii"), "Googlebot")
            assert code == 200 and headers.get_content_type().startswith("image/") and body, image
            if image.split(b"?", 1)[0].endswith(b".jpg"):
                assert body.startswith(b"\xff\xd8") and body.endswith(b"\xff\xd9"), image


    # Check full-size inline graphics on the first few stories, including
    # a secondary story whose lead image is a separate schedule card.
    stories = re.findall(rb'<article\b[^>]*>\s*<a href="(/noticias/[a-z0-9-]+/)"', index)
    for story in list(dict.fromkeys(stories))[:3]:
        if story == lead[1]:
            page = article
        else:
            status, _, page = get(story.decode("ascii"))
            assert status == 200, (story, status)
            # Check the cover of each secondary story too. A 200 alone may
            # be the SPA fallback when a new image is missing from the build.
            cover = re.search(rb'<figure class="portada">\s*<img\b[^>]*\bsrc="([^"]+)"', page)
            assert cover, story
            if cover[1].startswith(b"/images/notas/"):
                status, headers, content = get(cover[1].decode("ascii"), "Googlebot")
                assert status == 200 and headers.get_content_type().startswith("image/") and content, cover[1]
        for figure in re.findall(rb'<figure class="grafica grafica-placa">(.*?)</figure>', page, re.S):
            picture = re.search(rb'<img src="(/images/notas/fotos/[a-z0-9-]+\.jpg)" alt="[^"]+"', figure)
            assert picture, story
            status, headers, content = get(picture[1].decode("ascii"))
            assert status == 200 and headers.get_content_type() == "image/jpeg", picture[1]
            assert content.startswith(b"\xff\xd8") and content.endswith(b"\xff\xd9"), picture[1]


def check_special_edition():
    """Verify every article and cover in the January multisport edition."""
    root = Path(__file__).resolve().parents[1]
    manifest = root / "frontend/content/especiales/2027-01-02.json"
    entries = json.loads(manifest.read_text(encoding="utf-8"))
    assert len(entries) == 15
    for entry in entries:
        slug = entry["slug"]
        assert re.fullmatch(r"[a-z0-9-]+", slug)
        path = f"/noticias/{slug}/"
        status, _, page = get(path)
        assert status == 200 and f'rel="canonical" href="https://latente.ar{path}"'.encode() in page, path
        src = f"/images/notas/es/{slug}.jpg"
        assert f'src="{src}'.encode() in page, src
        status, headers, data = get(src)
        assert status == 200 and headers.get_content_type() == "image/jpeg", src
        assert data.startswith(b"\xff\xd8") and data.endswith(b"\xff\xd9"), src


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--api-unavailable", action="store_true")
    args = parser.parse_args()
    for path in ("/", "/?gclid=diagnostic", "/publicidad.html", "/robots.txt", "/ads.txt"):
        samples = [get(path, agent) for agent in AGENTS]
        assert all(row[0] == 200 for row in samples), (path, [r[0] for r in samples])
        assert len({comparable_body(row[2]) for row in samples}) == 1, path
    # These paths must fail closed at the edge, even when the API is down.
    for path in ("/api/docs", "/api/docs/", "/api/docs/oauth2-redirect",
                 "/api/openapi.json", "/api/openapi.json/", "/api/DOCS/"):
        code, headers, _ = get(path)
        assert code == 404 and not headers.get("Location"), (path, code)
    for path in ("/", "/publicidad.html", "/api/docs/"):
        _, headers, body = get(path)
        directives = {parts[0]: set(parts[1:]) for part in
                      headers["Content-Security-Policy"].split(";")
                      if (parts := part.split())}
        connections = directives["connect-src"]
        assert "'self'" in connections
        assert not connections.intersection({"http:", "*", "data:"})
        assert "https://www.googletagmanager.com" in connections
        assert "https://*.google-analytics.com" in connections
        # Production already uses Google's nonce/strict-dynamic AdSense policy.
        # Verify the policy and actual nonce pairing instead of an obsolete
        # allowlist-only policy. No nginx or advertising configuration changes.
        scripts = directives["script-src"]
        nonce = next(token[7:-1] for token in scripts if token.startswith("'nonce-"))
        assert re.fullmatch(r"[a-f0-9]{32}", nonce), nonce
        assert "'strict-dynamic'" in scripts
        assert directives["object-src"] == {"'none'"}
        assert directives["base-uri"] == {"'self'"}
        if b"<script" in body:
            tags = re.findall(rb"<script\b[^>]*>", body)
            assert all(('nonce="' + nonce + '"').encode() in tag for tag in tags), path
    for agent in AGENTS:
        code, headers, body = get("/api/health", agent)
        if args.api_unavailable:
            # Docker may refuse immediately or time out after the IP stops.
            assert code in (502, 504), (agent, code)  # Never fake health.
        else:
            assert code == 200 and json.loads(body) == {"status": "ok"}
            assert headers["Cache-Control"] == "no-store"
    if not args.api_unavailable:
        check_news_cover()
        check_special_edition()
        # Local galleries must not consume the HTML throttle's burst of 60.
        path = "/images/clubs/velez-sarsfield.webp"
        with ThreadPoolExecutor(max_workers=4) as pool:
            codes = list(pool.map(lambda _: get(path)[0], range(90)))
        assert set(codes) == {200}, codes
        for path in ("/images/missing.webp", "/images/.env", "/images/test.sql"):
            assert get(path)[0] == 404, path
        # Country is a visitor hint: it must not leak through shared caches.
        for country in ("AR", "BR"):
            request = Request(BASE + "/api/visitor/country", headers={"CF-IPCountry": country})
            with urlopen(request, timeout=10) as response:
                assert response.headers["Cache-Control"] == "no-store"
                assert json.load(response)["data"]["country"] == country
    print("HTTP parity, readiness and asset checks passed")


if __name__ == "__main__":
    main()
