"""Featured homepage posters must only advertise verified major-league recaps."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace

from app.featured_highlights import FEATURED_LEAGUES, assemble_featured

ROOT = Path(__file__).resolve().parents[2]
NOW = datetime(2026, 10, 19, 1, 0, tzinfo=timezone.utc)


def fixture(fid, league_id, home_id, away_id, hours_ago=24, status="FT"):
    return SimpleNamespace(
        id=fid, league_id=league_id, home_id=home_id, away_id=away_id,
        kickoff=NOW-timedelta(hours=hours_ago), status=status,
        round="Regular Season", home_goals=3, away_goals=0,
    )


def clip(title, video_id="aBcDef12345", ago=12, kind="organizer"):
    return {
        "video_id": video_id, "title": title, "channel": "Canal verificado",
        "source_kind": kind,
        "published_at": (NOW-timedelta(hours=ago)).isoformat(),
    }


def test_verified_top_competition_returns_real_match_score_and_channel():
    match = fixture(120, 128, 1, 2)
    highlights = assemble_featured(
        [match],
        {120: clip("Belgrano vs River Plate RESUMEN y goles")},
        {1: "Belgrano", 2: "River Plate"},
        {128: "Liga Profesional"}, NOW,
    )
    assert len(highlights) == 1
    assert highlights[0]["fixture_id"] == 120
    assert highlights[0]["video_id"] == "aBcDef12345"
    assert highlights[0]["home_goals"] == 3
    assert highlights[0]["channel"] == "Canal verificado"
    assert "_priority" not in highlights[0]


def test_missing_wrong_stale_unfinished_or_minor_games_do_not_get_video_cards():
    fixtures = [
        fixture(1, 128, 1, 2, status="1H"),
        fixture(2, 128, 1, 2),
        fixture(3, 128, 1, 2),
        fixture(4, 128, 1, 2),
        fixture(5, 999, 1, 2),
        fixture(6, 128, 1, 2, hours_ago=240),
    ]
    snapshots = {
        1: clip("Belgrano vs River Plate RESUMEN"),
        2: clip("Belgrano vs Boca Juniors RESUMEN"),  # wrong opponent
        3: clip("Belgrano vs River Plate RESUMEN", video_id="bad"),
        4: clip("Belgrano vs River Plate RESUMEN", ago=90),  # before kickoff
        5: clip("Belgrano vs River Plate RESUMEN"),
        6: clip("Belgrano vs River Plate RESUMEN"),
    }
    result = assemble_featured(fixtures, snapshots, {1:"Belgrano",2:"River Plate"},
                               {128:"Liga Profesional",999:"Amistoso"},NOW)
    assert result == []
    assert 128 in FEATURED_LEAGUES
    assert 999 not in FEATURED_LEAGUES


def test_limit_three_and_recent_and_priority_order():
    fixtures = [
        fixture(8, 128, 1, 2, hours_ago=10),
        fixture(9, 13, 1, 2, hours_ago=25),
        fixture(10, 39, 1, 2, hours_ago=15),
        fixture(11, 140, 1, 2, hours_ago=19),
    ]
    snapshots = {match.id: clip("Belgrano vs River Plate Highlights",
                               ago=1) for match in fixtures}
    results=assemble_featured(fixtures,snapshots,{1:"Belgrano",2:"River Plate"},
                              {128:"Liga Profesional",13:"Libertadores",
                               39:"Premier League",140:"LaLiga"},NOW)
    assert [x["fixture_id"] for x in results] == [8,9,10]


def test_frontend_shows_only_verified_posters_and_mobile_layout():
    ui = (ROOT / "frontend/src/featured-video-highlights.tsx").read_text(encoding="utf-8")
    app = (ROOT / "frontend/src/main.tsx").read_text(encoding="utf-8")
    css = (ROOT / "frontend/src/style.css").read_text(encoding="utf-8")
    api = (ROOT / "backend/app/main.py").read_text(encoding="utf-8")
    assert '"/api/highlights/featured"' in ui
    assert "SAFE_VIDEO.test(video.video_id)" in ui
    assert "https://i.ytimg.com/vi/" in ui
    assert "youtube.com/watch?v=" in ui
    assert 'rel="noopener noreferrer"' in ui
    assert "!videos.length) return null" in ui
    assert "!league && <FeaturedVideoHighlights/>" in app
    assert "@app.get(\"/api/highlights/featured\")" in api
    assert "@media(max-width:600px)" in css
    assert ".featured-video-card" in css
