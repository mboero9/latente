"""Live highlights expose verified incidents only, never inferred cards/goals."""
from pathlib import Path

from app.live_incidents import compact_live_incidents

ROOT = Path(__file__).resolve().parents[2]


def test_compact_events_exclude_invalid_or_unconfirmed_goals():
    records = [
        {"type": "Goal", "detail": "Normal Goal", "team_id": 11,
         "minute": 14, "extra": None, "player": "Jugador A"},
        {"type": "Goal", "detail": "Missed Penalty", "team_id": 11,
         "minute": 17, "player": "Jugador B"},
        {"type": "Var", "detail": "Goal cancelled", "team_id": 12,
         "minute": 20, "player": "Jugador C"},
        {"type": "Card", "detail": "Yellow Card", "team_id": 12,
         "minute": 25, "player": "Jugador D"},
        {"type": "Card", "detail": "Second Yellow card", "team_id": 11,
         "minute": 30, "player": "Jugador E"},
        {"type": "Card", "detail": "Red Card", "team_id": 12,
         "minute": 47, "extra": 3, "player": "Jugador F"},
        {"type": "Goal", "detail": "Own Goal", "team_id": 12,
         "minute": 49, "player": "Jugador G"},
        {"type": "Subst", "detail": "Substitution", "team_id": 11},
        {"type": "Goal", "detail": "Disallowed goal", "team_id": 11,
         "minute": 50, "player": "Jugador H"},
        {"type": "Goal", "detail": "Normal Goal", "team_id": "bad"},
    ]
    data = compact_live_incidents(records)
    assert [row["kind"] for row in data] == ["goal", "yellow", "red", "red", "goal"]
    assert data[0]["minute"] == 14
    assert data[3]["extra"] == 3
    assert data[4]["own_goal"] is True
    assert data[4]["penalty"] is False


def test_empty_event_snapshot_is_not_fabricated():
    assert compact_live_incidents([]) == []
    assert compact_live_incidents(None) == []
    assert compact_live_incidents([{"type": "Card", "detail": "Unknown Card", "team_id": 2}]) == []


def test_compact_read_endpoint_uses_postgres_only():
    main = (ROOT / "backend/app/main.py").read_text(encoding="utf-8")
    method = main.split('@app.get("/api/fixtures/live/incidents")', 1)[1].split(
        '@app.get(', 1)[0]
    assert "select(FixtureDetails, Fixture)" in method
    assert "Fixture.status.in_(LIVE)" in method
    assert "limit(300)" in method
    assert "client.get(" not in method
    assert "settings.accepts_league" not in method  # server-side scope check below
    assert "Fixture.league_id.in_(settings.league_ids)" in method


def test_live_view_prioritizes_clubs_without_duplicate_goal_panels():
    view = (ROOT / "frontend/src/main.tsx").read_text(encoding="utf-8")
    strip = (ROOT / "frontend/src/live-incidents.tsx").read_text(encoding="utf-8")
    assert "En vivo · competiciones principales" in view
    assert "focusPriority(b) - focusPriority(a)" in view
    assert "featuredIds = new Set(featuredLive.map(m=>m.id))" in view
    assert "const pageSize = league ? 35 : 300" in view
    # Show compact, provider-verified incidents for live and finished games.
    # This replaces the former no-incidents-on-home editorial preference.
    assert 'LiveIncidentStrip match={m} snapshot={incidents} compact' in view
    assert '["FT", "AET", "PEN"].includes(m.status)' in view
    assert '/api/fixtures/incidents?ids=' in view
    assert "<PriorityGoals" not in view
    assert 'class="match-aggregate-band"' in view
    assert 'Global: {m.aggregate.home}–{m.aggregate.away}' in view
    css = (ROOT / "frontend/src/style.css").read_text(encoding="utf-8")
    assert ".match-row-container > .match-aggregate-band" in css
    assert ".score .match-aggregate" not in css
    assert "⚽" in strip and "🟨" in strip and "🟥" in strip
    assert "Incidencias pendientes del proveedor" in strip


def test_matchday_incidents_include_live_and_finished_with_no_fake_authors(monkeypatch):
    from dataclasses import replace
    from fastapi.testclient import TestClient
    from app import main
    from app.db import session_scope
    from app.ingest import save_fixtures
    from app.match_details import store_details
    from test_application import league, fixture

    fake = replace(main.settings, mode="api", league_scope="all", league_ids=(128,))
    monkeypatch.setattr(main, "settings", fake)
    with session_scope() as db:
        league(db)
        save_fixtures(db, [
            fixture(1, "2H", goals={"home": 1, "away": 0}),
            fixture(2, "FT", goals={"home": 2, "away": 1}),
            fixture(3, "FT", goals={"home": 1, "away": 0}),
            fixture(4, "NS"),
        ], [128])
        store_details(db, 1, [{
            "time": {"elapsed": 23}, "team": {"id": 1},
            "player": {"name": "Goleador en vivo"}, "type": "Goal",
            "detail": "Normal Goal",
        }], [])
        store_details(db, 2, [{
            "time": {"elapsed": 48}, "team": {"id": 2},
            "player": {"name": "Autor final"}, "type": "Goal",
            "detail": "Penalty",
        }, {
            "time": {"elapsed": 79}, "team": {"id": 1},
            "player": {"name": "Expulsado"}, "type": "Card",
            "detail": "Red Card",
        }], [])
    with TestClient(main.app) as client:
        response = client.get("/api/fixtures/incidents?ids=1,2,3,4")
        assert response.status_code == 200
        by_id = {x["fixture_id"]: x for x in response.json()["data"]}
        assert set(by_id) == {1, 2}
        assert by_id[1]["events"][0]["player"] == "Goleador en vivo"
        assert [x["kind"] for x in by_id[2]["events"]] == ["goal", "red"]
        assert by_id[2]["events"][0]["penalty"] is True
        assert by_id[2]["events"][1]["player"] == "Expulsado"
        assert client.get("/api/fixtures/incidents?ids=1,nope").status_code == 422
        assert client.get("/api/fixtures/incidents?ids=" +
                          ",".join(str(i) for i in range(1, 352))).status_code == 422


def test_matchday_incident_endpoint_does_not_call_provider():
    main = (ROOT / "backend/app/main.py").read_text(encoding="utf-8")
    method = main.split('@app.get("/api/fixtures/incidents")', 1)[1].split(
        '@app.get(', 1)[0]
    assert "select(FixtureDetails, Fixture)" in method
    assert "Fixture.status.in_(" in method
    assert '"FT", "AET", "PEN"' in method
    assert "client.get(" not in method
    assert "Fixture.league_id.in_(settings.league_ids)" in method


def test_final_spotlight_keeps_goals_and_cards_visible():
    view = (ROOT / "frontend/src/main.tsx").read_text(encoding="utf-8")
    focus = view.split("function Focus({ match: m, tz, incidents }:", 1)[1].split(
        "function MatchListing(", 1)[0]
    assert "(active || finished)" in focus
    assert "<LiveIncidentStrip match={m} snapshot={incidents} compact />" in focus
    assert "Goles y tarjetas: detalle pendiente de confirmación" in focus
    assert "Ver ficha ↗" in focus
