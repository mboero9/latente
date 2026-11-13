"""The home spotlight must not hide City or other prominent live football
fixtures behind the first 300 kickoff-ordered matches."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_spotlight_candidates_are_database_only_and_unpaginated():
    source = (ROOT / "backend/app/main.py").read_text(encoding="utf-8")
    block = source.split('@app.get("/api/fixtures/focus")', 1)[1].split(
        '@app.get("/api/fixtures/live/incidents")', 1)[0]
    assert "FOCUS_LEAGUE_ORDER" in source
    assert "39" in source.split("FOCUS_LEAGUE_ORDER =", 1)[1].split(")", 1)[0]
    assert "Fixture.status.in_(LIVE)" in block
    assert "Fixture.league_id.in_(settings.league_ids)" in block
    assert "Fixture.kickoff <= now + timedelta(hours=36)" in block
    assert ".order_by(priority, Fixture.kickoff.desc(), Fixture.id)" in block
    assert ".limit(160)" in block
    assert "func.lower(Team.name).like(\"inter miami%\")" in block
    assert "match_payload(s, live_rows)" in block
    assert "client.get" not in block  # no API-Football call per visitor


def test_spotlight_uses_candidates_not_first_300_chronologically():
    frontend = (ROOT / "frontend/src/main.tsx").read_text(encoding="utf-8")
    assert '"/api/fixtures/focus", DISPLAY_REFRESH_MS' in frontend
    assert "newestFootballFixtures([" in frontend
    assert "focusCandidates?.data?.upcoming || []" in frontend
    assert '/api/fixtures?date=${day}&live=true&limit=300' not in frontend
    # Outside the home exception for Argentina, live matches come first.
    assert "const selection = active.length ? active : matches.filter(" in frontend
    assert "Number.isFinite(new Date(m.kickoff).getTime())" in frontend


def test_premier_league_clubs_receive_high_editorial_priority():
    frontend = (ROOT / "frontend/src/main.tsx").read_text(encoding="utf-8")
    assert "39: 1760" in frontend
    assert "2: 1660" in frontend
    assert '"manchester city"' in frontend
    assert '"man city"' in frontend
    assert '"manchester city fc"' in frontend
    assert "score += elite * 900 + major * 260" in frontend
    assert "if (m.stale) score -= 120" in frontend


def test_inter_miami_is_in_spotlight_even_after_160_other_live_games(monkeypatch):
    """The SQL LIMIT must not hide Red Bull New York v Inter Miami."""
    from dataclasses import replace
    from datetime import timedelta
    from fastapi.testclient import TestClient
    from app import main
    from app.db import session_scope
    from app.ingest import save_fixtures, upsert
    from app.models import League, utcnow
    from test_application import fixture

    monkeypatch.setattr(main, "settings", replace(
        main.settings, mode="api", league_scope="all"))
    kickoff = utcnow() - timedelta(minutes=25)
    with session_scope() as db:
        for league_id, name, country in (
            (2, "UEFA Champions League", "World"),
            (253, "Major League Soccer", "USA"),
        ):
            upsert(db, League, {
                "source": "api", "id": league_id, "name": name,
                "country": country, "kind": "League", "season": 2026,
                "seasons": [2026], "coverage": {}, "updated_at": utcnow(),
            })

        crowded = []
        for i in range(165):
            game = fixture(1000 + i, "1H", kickoff,
                           {"home": 0, "away": 0})
            game["league"]["id"] = 2
            game["teams"]["home"] = {"id": 2000 + i, "name": f"Local {i}"}
            game["teams"]["away"] = {"id": 3000 + i, "name": f"Visita {i}"}
            crowded.append(game)
        save_fixtures(db, crowded, [2, 253])
        miami = fixture(99001, "2H", kickoff, {"home": 0, "away": 1})
        miami["league"]["id"] = 253
        miami["teams"]["home"] = {"id": 50001, "name": "Red Bull New York"}
        miami["teams"]["away"] = {"id": 50002, "name": "Inter Miami CF"}
        save_fixtures(db, [miami], [2, 253])

    with TestClient(main.app) as client:
        response = client.get("/api/fixtures/focus")
    assert response.status_code == 200
    live = response.json()["data"]["live"]
    assert len(live) == 160
    assert live[0]["id"] == 99001
    assert live[0]["away"]["name"] == "Inter Miami CF"
    assert live[0]["status"] == "2H"


def test_inter_miami_remains_focus_candidate_after_kickoff_when_api_still_says_ns(monkeypatch):
    """An NS flag must not remove today's Messi fixture during source lag."""
    from dataclasses import replace
    from datetime import timedelta
    from fastapi.testclient import TestClient
    from app import main
    from app.db import session_scope
    from app.ingest import save_fixtures, upsert
    from app.models import League, utcnow
    from test_application import fixture

    monkeypatch.setattr(main, "settings", replace(
        main.settings, mode="api", league_scope="all"))
    now = utcnow()
    with session_scope() as db:
        for league_id, name in ((253, "Major League Soccer"),
                                (2, "UEFA Champions League")):
            upsert(db, League, {
                "source": "api", "id": league_id, "name": name,
                "country": "USA" if league_id == 253 else "World",
                "kind": "League", "season": 2026,
                "seasons": [2026], "coverage": {}, "updated_at": now,
            })
        miami = fixture(99112, "NS", now - timedelta(minutes=50),
                        {"home": None, "away": None})
        miami["league"]["id"] = 253
        miami["teams"]["home"] = {"id": 50001, "name": "New England Revolution"}
        miami["teams"]["away"] = {"id": 50002, "name": "Inter Miami CF"}
        other = fixture(99113, "1H", now - timedelta(minutes=35),
                        {"home": 1, "away": 0})
        other["league"]["id"] = 2
        other["teams"]["home"] = {"id": 60001, "name": "Club Local"}
        other["teams"]["away"] = {"id": 60002, "name": "Club Visitante"}
        save_fixtures(db, [miami, other], [2, 253])

    with TestClient(main.app) as client:
        response = client.get("/api/fixtures/focus")
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["live"][0]["id"] == 99113
    assert data["upcoming"][0]["id"] == 99112
    assert data["upcoming"][0]["status"] == "NS"


def test_inter_miami_fallback_is_not_open_ended_after_kickoff():
    source = (ROOT / "backend/app/main.py").read_text(encoding="utf-8")
    block = source.split('@app.get("/api/fixtures/focus")', 1)[1].split(
        '@app.get("/api/history/scorer-leagues")', 1)[0]
    assert "or_(argentina_national_match, miami_match, argentine_marquee)," in block
    assert "Fixture.kickoff >= now - timedelta(hours=3)" in block
    assert "Fixture.kickoff <= now + timedelta(hours=36)" in block
    assert 'Fixture.status.in_(("NS", "TBD"))' in block

def test_argentine_marquee_candidates_survive_delayed_ns():
    source = (ROOT / "backend/app/main.py").read_text(encoding="utf-8")
    block = source.split('@app.get("/api/fixtures/focus")', 1)[1].split(
        '@app.get("/api/history/scorer-leagues")', 1)[0]
    assert "Fixture.league_id == 128" in block
    assert '("boca juniors", "boca", "river plate", "river")' in block
    assert "or_(argentina_national_match, miami_match, argentine_marquee)," in block
    assert "Fixture.kickoff >= now - timedelta(hours=3)" in block


def test_argentina_is_a_focus_candidate_ahead_of_other_upcoming_matches(monkeypatch):
    from dataclasses import replace
    from datetime import timedelta
    from fastapi.testclient import TestClient
    from app import main
    from app.db import session_scope
    from app.ingest import save_fixtures, upsert
    from app.models import League, utcnow
    from test_application import fixture

    monkeypatch.setattr(main, "settings", replace(
        main.settings, mode="api", league_scope="all"))
    now = utcnow()
    with session_scope() as db:
        for league_id, name in ((10, "Friendlies"), (2, "UEFA Champions League")):
            upsert(db, League, {
                "source": "api", "id": league_id, "name": name, "country": "World",
                "kind": "Cup", "season": 2026, "seasons": [2026], "coverage": {},
                "updated_at": now,
            })
        argentina = fixture(99114, "NS", now - timedelta(minutes=25),
                            {"home": None, "away": None})
        argentina["league"]["id"] = 10
        argentina["teams"]["home"] = {"id": 26, "name": "Argentina"}
        argentina["teams"]["away"] = {"id": 7, "name": "Uruguay"}
        other = fixture(99115, "NS", now + timedelta(hours=1),
                        {"home": None, "away": None})
        other["league"]["id"] = 2
        other["teams"]["home"] = {"id": 60001, "name": "Club Local"}
        other["teams"]["away"] = {"id": 60002, "name": "Club Visitante"}
        save_fixtures(db, [argentina, other], [2, 10])

    with TestClient(main.app) as client:
        response = client.get("/api/fixtures/focus")
    assert response.status_code == 200
    upcoming = response.json()["data"]["upcoming"]
    assert upcoming[0]["id"] == 99114
    assert upcoming[0]["status"] == "NS"
    assert any(match["id"] == 99115 for match in upcoming)
