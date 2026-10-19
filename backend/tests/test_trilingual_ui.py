"""Regression checks for the three-language Latente navigation and editorial pages."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "frontend/public"
SLUGS = ("sobre-latente", "metodologia", "publicidad")


def test_editorial_pages_offer_es_en_ptbr_and_self_canonical():
    sitemap = (PUBLIC / "sitemap.xml").read_text(encoding="utf-8")
    for slug in SLUGS:
        for prefix, lang in (("", "es"), ("en/", "en"), ("pt/", "pt-BR")):
            url = f"https://latente.cfd/{prefix}{slug}.html"
            page = (PUBLIC / prefix / f"{slug}.html").read_text(encoding="utf-8")
            assert f'lang="{lang}"' in page
            assert f'<link rel="canonical" href="{url}"/>' in page
            assert url in sitemap
            for target in (f"/{slug}.html", f"/en/{slug}.html", f"/pt/{slug}.html"):
                assert target in page



def test_header_nav_labels_have_explicit_english_and_portuguese_translations():
    main = (ROOT / "frontend/src/main.tsx").read_text(encoding="utf-8")
    sports = (ROOT / "frontend/src/i18n-sports.ts").read_text(encoding="utf-8")
    expected = {
        "📺 Dónde ver": ("📺 Where to watch", "📺 Onde assistir"),
        "18+ Dónde apostar": ("18+ Where to bet", "18+ Onde apostar"),
        "✦ HISTÓRICO": ("✦ HISTORY", "✦ HISTÓRICO"),
    }
    for source, (english, portuguese) in expected.items():
        assert f'"{source}": ["{english}", "{portuguese}"]' in sports
        assert f'"{source}"' in main
    assert "<span>{translateText(label, language)}</span>" in main


def test_ui_keeps_language_and_correctly_tracks_dom_changes():
    main = (ROOT / "frontend/src/main.tsx").read_text(encoding="utf-8")
    i18n = (ROOT / "frontend/src/i18n.ts").read_text(encoding="utf-8")
    pt = (ROOT / "frontend/src/i18n-pt.ts").read_text(encoding="utf-8")
    en_extra = (ROOT / "frontend/src/i18n-en-more.ts").read_text(encoding="utf-8")
    assert 'type Language = "es" | "en" | "pt"' in i18n
    for locale in ("es", "en", "pt"):
        assert f'<option value="{locale}">' in main
    assert 'localStorage.setItem("latente-language", next)' in main
    assert 'localStorage.getItem("latente-language")' in main
    assert 'lang = language === "pt" ? "pt-BR"' in i18n
    assert 'translated: string' in i18n
    assert 'childList: true, characterData: true' in i18n
    assert 'document.title = title' in main
    assert len(pt) > 15000 and "Classificação" in pt
    assert "Live · top divisions" in en_extra
