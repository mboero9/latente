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
    assert 'href="https://www.instagram.com/_latente.ar/"' in jsx
    assert 'target="_blank" rel="noopener noreferrer"' in jsx
    assert 'aria-label={instagramLabels[language]}' in jsx
    assert 'es: "Seguinos en el Instagram oficial de Latente' in jsx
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


def test_whatsapp_has_3d_circle_and_works_with_instagram():
    jsx = source("whatsapp-channel.tsx")
    css = source("whatsapp-channel.css")
    assert 'href="https://whatsapp.com/channel/0029Vb927Xm2ER6eBGynbD2b"' in jsx
    assert 'aria-label={labels[language]}' in jsx
    assert "class=\"whatsapp-channel\"" in jsx
    assert ".header .whatsapp-channel {" in css
    assert "border-radius: 50%;" in css
    assert "background: linear-gradient(145deg, #80ffc0" in css
    assert "0 4px 0 #11783d" in css
    assert ".header .whatsapp-channel::before" in css
    assert ".header .whatsapp-channel:focus-visible" in css
    assert ".header .whatsapp-channel span { display: none; }" in css
    assert "@media (max-width: 420px)" in css
    assert ".header .header-actions .whatsapp-channel" in css
    assert "@media (max-width: 360px)" in css
    assert "@media (prefers-reduced-motion: reduce)" in css
    assert ".header .instagram-channel" in css
