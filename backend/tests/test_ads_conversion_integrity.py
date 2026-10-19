"""Paid acquisition is not earned revenue: no automatic Google Ads conversions."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_page_load_does_not_trigger_money_conversion():
    google_tag = (ROOT / "frontend/public/google-tag.js").read_text(encoding="utf-8")
    html = (ROOT / "frontend/index.html").read_text(encoding="utf-8")
    assert "gtag('config', 'AW-18447823536')" in google_tag
    assert "gtag('config', 'G-WGKG57N8FD')" in google_tag
    assert "gtag('event', 'conversion'" not in google_tag
    assert "99qXCJzokJwdELDlzdxE" not in google_tag
    assert "one page-view conversion per document load" not in html
    assert "<script src=\"/google-tag.js\"></script>" in html


def test_adsense_verification_remains_in_place():
    html = (ROOT / "frontend/index.html").read_text(encoding="utf-8")
    ads_txt = (ROOT / "frontend/public/ads.txt").read_text(encoding="utf-8")
    assert "google-adsense-account" in html
    assert "ca-pub-9760821039036895" in html
    assert "pub-9760821039036895" in ads_txt
