"""Regression tests for Latente's WhatsApp + Instagram header links."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def source(name: str) -> str:
    return (ROOT / "frontend" / "src" / name).read_text(encoding="utf-8")


def test_instagram_is_next_to_whatsapp_in_header():
    main = source("main.tsx")
    assert 'import { InstagramChannel, WhatsAppChannel } from "./whatsapp-channel";' in main
    assert '<WhatsAppChannel language={language}/>' in main
    assert '<InstagramChannel language={language}/>' in main
    assert main.index('<WhatsAppChannel language={language}/>') < main.index(
        '<InstagramChannel language={language}/>'
    )
    block = main.split('<div class="header-actions">', 1)[1].split("</div>", 1)[0]
    assert '<WhatsAppChannel language={language}/>' in block
    assert '<InstagramChannel language={language}/>' in block


def test_instagram_opens_official_profile_securely_and_is_accessible():
    jsx = source("whatsapp-channel.tsx")
    assert 'href="https://www.instagram.com/latente.cfd/"' in jsx
    assert 'target="_blank" rel="noopener noreferrer"' in jsx
    assert 'aria-label={instagramLabels[language]}' in jsx
    assert 'es: "Seguinos en Instagram' in jsx
    assert 'en: "Follow Latente on Instagram' in jsx
    assert 'pt: "Siga o Latente no Instagram' in jsx
    assert 'class="instagram-channel"' in jsx
    assert 'aria-hidden="true" focusable="false"' in jsx


def test_glossy_icon_respects_mobile_and_accessibility_preferences():
    css = source("whatsapp-channel.css")
    assert ".header .instagram-channel" in css
    assert "linear-gradient(145deg" in css
    assert "box-shadow:" in css
    assert ".instagram-channel:focus-visible" in css
    assert "@media (max-width: 420px)" in css
    assert "@media (max-width: 360px)" in css
    assert "@media (prefers-reduced-motion: reduce)" in css
    assert ".header .header-actions .whatsapp-channel" in css
