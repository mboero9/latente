"""The Google Trends watch must never auto-publish or invent destinations."""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "marketing/trends_sports_review.py"


def load():
    spec = spec_from_file_location("trends_sports_review", SCRIPT)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_whitelist_filters_non_sports_and_gambling():
    trends = load()
    xml = b"""<?xml version="1.0" encoding="utf-8"?>
    <rss xmlns:ht="https://trends.google.com/trending/rss"><channel>
      <item><title>new york rb - inter miami</title><ht:approx_traffic>50K+</ht:approx_traffic></item>
      <item><title>a que hora corre colapinto</title><ht:approx_traffic>5K+</ht:approx_traffic></item>
      <item><title>tabla de promedios argentina</title><ht:approx_traffic>2K+</ht:approx_traffic></item>
      <item><title>casino y apuestas messi</title><ht:approx_traffic>500K+</ht:approx_traffic></item>
      <item><title>el precio del dolar hoy</title><ht:approx_traffic>100K+</ht:approx_traffic></item>
      <item><title>motogp posiciones</title><ht:approx_traffic>2K+</ht:approx_traffic></item>
    </channel></rss>"""
    items = trends.parse_feed(xml)
    suggestions = trends.shortlist(items)
    assert len(suggestions) == 4
    assert all(s["status"] == "SUGERENCIA_NO_PUBLICADA" for s in suggestions)
    assert all("apuestas" not in s["query"] for s in suggestions)
    assert all("dolar" not in s["query"] for s in suggestions)
    ready = [s for s in suggestions if s["landing_has_indexable_html_in_repo"]]
    assert len(ready) == 3
    assert all(s["landing"].startswith("https://latente.cfd/analisis/") for s in ready)
    pending = [s for s in suggestions if not s["landing_has_indexable_html_in_repo"]]
    assert len(pending) == 1 and pending[0]["landing"] is None


def test_no_paid_ads_automation_and_all_eligible_landing_paths_exist():
    trends = load()
    source = SCRIPT.read_text(encoding="utf-8")
    assert "execute_action" not in source
    assert "googleads.googleapis.com" not in source
    assert "status" in source and "SUGERENCIA_NO_PUBLICADA" in source
    for group, pattern, page in trends.GROUPS:
        if page is not None:
            assert trends.valid_landing(page), (group, page)
