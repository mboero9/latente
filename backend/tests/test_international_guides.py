"""English (US leagues) and Portuguese (Brazil/Portugal) guides used as ad landing pages.

They must be real, crawlable, original pages in their own language, linked from
the sitemap, free of league or club marks and of betting content.
"""
import re
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "frontend/public"

GUIDES = {
    "en/nba.html": ("en", "/#/sport/nba"),
    "en/nfl.html": ("en", "/#/sport/nfl"),
    "en/nhl.html": ("en", "/#/sport/nhl"),
    "en/mlb.html": ("en", "/#/sport/mlb"),
    "en/mls.html": ("en", "/#/league/253"),
    "en/wnba.html": ("en", "/#/sport/wnba"),
    "en/premier-league.html": ("en", "/#/league/39"),
    "en/champions-league.html": ("en", "/#/league/2"),
    "en/europa-league.html": ("en", "/#/league/3"),
    "en/conference-league.html": ("en", "/#/league/848"),
    "pt/brasileirao-serie-a.html": ("pt-BR", "/#/league/71"),
    "pt/brasileirao-serie-b.html": ("pt-BR", "/#/league/72"),
    "pt/brasileirao-serie-c.html": ("pt-BR", "/#/league/75"),
    "pt/liga-portugal.html": ("pt-PT", "/#/league/94"),
    "pt/liga-portugal-2.html": ("pt-PT", "/#/league/95"),
}
HUBS = {"en/guides.html": "en", "pt/guias.html": "pt-BR"}
BANNED = ("apuesta", "aposta", "betting", "odds", "casino", "cassino", "betclic", "betano",
          "bet365", "/logos/", "/images/clubs/", "football/teams/")


def sitemap_urls():
    tree = ElementTree.parse(PUBLIC / "sitemap.xml")
    return [n.text for n in tree.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]


def test_guides_are_original_indexable_pages_in_their_language():
    urls = sitemap_urls()
    bodies = set()
    for path, (lang, data_link) in GUIDES.items():
        page = (PUBLIC / path).read_text(encoding="utf-8")
        url = f"https://latente.ar/{path}"
        assert f'<html lang="{lang}">' in page, path
        assert f'<link rel="canonical" href="{url}"/>' in page, path
        assert f'hreflang="{lang}" href="{url}"' in page, path
        assert 'name="robots" content="index,follow' in page, path
        assert '<link rel="stylesheet" href="/editorial.css"/>' in page, path
        assert 'src="/latente-logo-3d.png"' in page, path
        assert '<script src="/editorial-language.js" defer></script>' in page, path
        assert re.search(r'class="guide-banner-art" src="/images/guides/[a-z-]+-night\.svg"', page), path
        assert '<link rel="stylesheet" href="/guide-plus.css"/>' in page, path
        assert '<script src="/guide-live.js" defer></script>' in page, path
        assert re.search(r'<section class="live-board" data-live data-lang="%s"' % re.escape(lang), page), path
        assert page.count("<h1>") == 1 and page.count("<h2>") >= 5, path
        assert len(page) > 5000, path  # substantive text, not a thin landing page
        assert f'href="{data_link}"' in page, path
        assert "independ" in page.lower(), path  # states it is not an official site
        assert not any(term in page.lower() for term in BANNED), path
        assert url in urls, path
        body = page.split("<main>", 1)[1]
        assert body not in bodies
        bodies.add(body)


def test_hero_art_exists_and_has_no_external_marks():
    for path in GUIDES:
        page = (PUBLIC / path).read_text(encoding="utf-8")
        hero = re.search(r'src="/images/guides/([a-z-]+-night\.svg)"', page).group(1)
        for name in (hero, hero.replace("-night.svg", "-3d.svg")):
            svg = (PUBLIC / "images/guides" / name).read_text(encoding="utf-8")
            assert svg.startswith("<svg") and "<title" in svg
            assert "<image" not in svg and "href=\"http" not in svg


def test_hubs_link_every_guide_and_are_in_sitemap():
    urls = sitemap_urls()
    assert len(urls) == len(set(urls))
    for hub, lang in HUBS.items():
        page = (PUBLIC / hub).read_text(encoding="utf-8")
        assert f'<html lang="{lang}">' in page
        assert f"https://latente.ar/{hub}" in urls
        prefix = hub.split("/")[0]
        for path in GUIDES:
            if path.startswith(prefix + "/"):
                assert f'href="/{path}"' in page, (hub, path)
    for path in ("en/sobre-latente.html", "en/metodologia.html", "en/publicidad.html"):
        assert 'href="/en/guides.html"' in (PUBLIC / path).read_text(encoding="utf-8")
    for path in ("pt/sobre-latente.html", "pt/metodologia.html", "pt/publicidad.html"):
        assert 'href="/pt/guias.html"' in (PUBLIC / path).read_text(encoding="utf-8")


def test_live_script_is_safe_and_same_origin():
    js = (PUBLIC / "guide-live.js").read_text(encoding="utf-8")
    assert "innerHTML" not in js and "eval(" not in js and "document.write" not in js
    assert "textContent" in js
    # Only Latente's own API is called; images only from the providers the app already uses.
    for path in re.findall(r"getJSON\(`([^`]+)`", js):
        assert path.startswith("/api/"), path
    assert '"media.api-sports.io"' in js and "CREST_HOSTS" in js
    assert 'rel = "nofollow noopener noreferrer"' in js


LOGO_SRC = re.compile(
    r'<div class="guide-mark(?: guide-mark--card)?"><img class="guide-league-logo" data-mark '
    r'src="(https://media\.api-sports\.io/football/leagues/\d+\.png|'
    r'https://commons\.wikimedia\.org/wiki/Special:FilePath/[A-Za-z0-9%._-]+)" alt="[^"]+"')


def test_every_guide_and_hub_card_identifies_its_competition_logo():
    for path in GUIDES:
        html = (PUBLIC / path).read_text(encoding="utf-8")
        assert len(LOGO_SRC.findall(html)) == 1, path
        assert "not affiliated" in html or "não tem" in html, path
    for hub, count in (("en/guides.html", 10), ("pt/guias.html", 5)):
        html = (PUBLIC / hub).read_text(encoding="utf-8")
        assert len(LOGO_SRC.findall(html)) == count, hub
        assert "/guide-live.js" in html, hub


def test_logo_tiles_are_dropped_when_an_image_fails():
    js = (PUBLIC / "guide-live.js").read_text(encoding="utf-8")
    assert 'img[data-mark]' in js and "naturalWidth === 0" in js
