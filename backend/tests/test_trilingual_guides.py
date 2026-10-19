"""Static football guides should honor the same locale as the SPA."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "frontend/public"


def test_football_guides_have_language_selector_and_translation_script():
    paths = [PUBLIC / "guias-de-futbol.html"] + sorted((PUBLIC / "guias").glob("*.html"))
    assert len(paths) == 9
    for path in paths:
        html = path.read_text(encoding="utf-8")
        assert '<script src="/guide-i18n.js" defer></script>' in html, path
        assert 'id="guide-language"' in html, path
        for language in ("es", "en", "pt"):
            assert f'<option value="{language}">' in html, path


def test_guide_translations_cover_all_visible_paragraphs_and_headings():
    import html as html_module
    import re

    js = (PUBLIC / "guide-i18n.js").read_text(encoding="utf-8")
    translations = set(re.findall(r'^\["([^"]+)",', js, flags=re.MULTILINE))
    for path in [PUBLIC / "guias-de-futbol.html", *(PUBLIC / "guias").glob("*.html")]:
        doc = path.read_text(encoding="utf-8")
        body = doc.split("<body>", 1)[1].split("</body>", 1)[0]
        # Original guide text remains crawlable Spanish without JavaScript.
        for phrase in re.findall(r">([^<>]+)<", body):
            phrase = html_module.unescape(phrase.strip())
            if not phrase or len(phrase) < 4:
                continue
            if phrase in {"latente.cfd", "Copa Argentina", "Copa Libertadores",
                          "UEFA Champions League", "WhatsApp ↗", "Telegram ↗",
                          "🇦🇷 ES", "🇺🇸 EN", "🇧🇷 PT"}:
                continue
            assert phrase in translations, (path.name, phrase)
