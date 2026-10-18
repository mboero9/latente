"""F1 archive, portraits and phone-first championship tables do not disappear
when an outside sports API is delayed, rate-limited or temporarily unavailable.
"""
from datetime import datetime, timezone
from pathlib import Path
import httpx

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

def test_archive_is_still_visible_if_jolpica_fails(monkeypatch):
    import app.f1_history as history
    monkeypatch.setattr(history,"_champion_rows",
        lambda *_args: (_ for _ in ()).throw(httpx.ConnectError("offline")))
    data=f1_champions()
    assert data["available"]
    assert data["cached_archive"] is True
    assert len(data["drivers"])==76
    assert len(data["constructors"])==68
    assert not any(row["year"]>=datetime.now(timezone.utc).year
                   for row in data["drivers"])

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
