"""F1 archive, portraits and phone-first championship tables do not disappear
when an outside sports API is delayed, rate-limited or temporarily unavailable.
"""
from datetime import datetime
from pathlib import Path
import httpx
import pytest

from app.f1_archive import archive_champions
from app.f1_driver_media_2026 import saved_2026_media
from app.f1_history import f1_champions, f1_driver_gallery, permitted_photo

ROOT=Path(__file__).resolve().parents[2]

def read(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_all_f1_world_champions_1950_to_2025_are_present():
    data=archive_champions(2025)
    assert len(data["drivers"])==76
    assert len(data["constructors"])==68
    assert [r["year"] for r in data["drivers"]]==list(range(2025,1949,-1))
    assert [r["year"] for r in data["constructors"]]==list(range(2025,1957,-1))
    drivers={row["year"]:row["name"] for row in data["drivers"]}
    constructors={row["year"]:row["name"] for row in data["constructors"]}
    assert drivers[2025]=="Lando Norris"
    assert drivers[2024]=="Max Verstappen"
    assert drivers[1950]=="Giuseppe Farina"
    assert drivers[1951]=="Juan Manuel Fangio"
    assert constructors[2025]=="McLaren"
    assert constructors[2024]=="McLaren"
    assert constructors[1958]=="Vanwall"
    assert all(row["points"] is None and row["wins"] is None for row in data["drivers"])

@pytest.mark.parametrize("calendar_year", [2026, 2027])
def test_archive_is_still_visible_if_jolpica_fails(monkeypatch, calendar_year):
    import app.f1_history as history

    class CalendarDateTime(datetime):
        @classmethod
        def now(cls, tz=None):
            return cls(calendar_year, 12, 8, tzinfo=tz)

    attempts = []

    def offline(category, end_year):
        attempts.append((category, end_year))
        raise httpx.ConnectError("offline")

    monkeypatch.setattr(history, "datetime", CalendarDateTime)
    monkeypatch.setattr(history, "_cached", lambda _key, _ttl, fetch: fetch())
    monkeypatch.setattr(history, "_champion_rows", offline)
    data = f1_champions()

    assert data["available"]
    assert data["cached_archive"] is True
    assert data["through"] == 2026
    assert attempts == [("drivers", 2026), ("constructors", 2026)]
    assert [row["year"] for row in data["drivers"]] == list(range(2026, 1949, -1))
    assert [row["year"] for row in data["constructors"]] == list(range(2026, 1957, -1))
    assert data["drivers"][0]["name"] == "Kimi Antonelli"
    assert data["constructors"][0]["name"] == "Mercedes"

def test_2026_gallery_contains_all_verified_openf1_headshots(monkeypatch):
    import app.f1_history as history
    media=saved_2026_media()
    assert len(media)==22
    assert {x["last_name"] for x in media}.issuperset(
        {"Colapinto","Verstappen","Hamilton","Norris","Antonelli"})
    assert all(permitted_photo(x["headshot_url"]) for x in media)
    monkeypatch.setattr(history,"_cached",
        lambda *_args: {"available":False,"message":"upstream unavailable"})
    gallery=f1_driver_gallery(2026)
    assert gallery["available"] and len(gallery["drivers"])==22
    assert next(x for x in gallery["drivers"] if x["name"]=="Franco Colapinto")["photo"]

def test_f1_mobile_cards_and_nonstretching_rankings():
    page=read("frontend/src/reference-sports.tsx")
    champions=read("frontend/src/f1-champions.tsx")
    gallery=read("frontend/src/f1-driver-gallery.tsx")
    css=read("frontend/src/style.css")
    home=read("frontend/src/main.tsx")
    assert "{isF1 && <F1DriverGallery/>}" in page
    assert '"/api/f1/driver-media"' in gallery
    assert "f1-gallery-grid" in gallery
    assert "f1-history-mobile-rows" in champions
    assert 'row.points??"—"' in champions
    assert 'row.wins??"—"' in champions
    assert ".f1-champions-table{display:none;}" in css
    assert ".f1-gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr))" in css
    assert ".sport-landing .table-scroll>table{width:max-content;min-width:100%;}" in css
    assert "f1-home-mobile-copy" in home
    assert ".f1-home-mobile-copy" in css

def test_lindblad_uses_specific_2026_f1_portrait_not_generic_placeholder(monkeypatch):
    import app.f1_history as history
    from app.f1_driver_media_2026 import OFFICIAL_2026_PORTRAIT_OVERRIDES
    official=OFFICIAL_2026_PORTRAIT_OVERRIDES["lindblad"]
    assert official.startswith("https://media.formula1.com/image/upload/")
    assert "arvlin01" in official
    assert "d_driver_fallback_image.png" not in official
    media=saved_2026_media()
    lindblad=next(d for d in media if d["last_name"]=="Lindblad")
    assert lindblad["headshot_url"]==official
    monkeypatch.setattr(history,"_cached",lambda *_args: {"available":True,"rows":[{
        "full_name":"Arvid Lindblad","last_name":"Lindblad",
        "headshot_url":history.permitted_photo(
            "https://media.formula1.com/d_driver_fallback_image.png/old.jpg"),
    }]})
    gallery=history.f1_driver_gallery(2026)
    assert next(d for d in gallery["drivers"] if d["name"]=="Arvid Lindblad")["photo"]==official
    enriched=history.enrich_driver_rows(
        [{"name":"Arvid Lindblad","family_name":"Lindblad"}],
        [{"last_name":"Lindblad","headshot_url":
            "https://media.formula1.com/d_driver_fallback_image.png/old.jpg"}],
    )
    assert enriched[0]["photo"]==official


def test_archived_gallery_survives_utc_year_rollover(monkeypatch):
    import app.f1_history as history

    class NewYear(datetime):
        @classmethod
        def now(cls, tz=None):
            return cls(2027, 1, 1, tzinfo=tz)

    calls = []
    monkeypatch.setattr(history, "datetime", NewYear)
    monkeypatch.setattr(history, "current_driver_media", lambda year: calls.append(year) or [])
    archive = history.f1_driver_gallery(2026)
    assert archive["season"] == 2026 and archive["available"]
    assert len(archive["drivers"]) == 22
    assert not history.f1_driver_gallery(2025)["available"]
    assert not history.f1_driver_gallery(2028)["available"]
    assert calls == []
    current = history.f1_driver_gallery()
    assert current["season"] == 2027 and not current["drivers"]
    assert calls == [2027]
