"""Stuck provider states must not turn an archived match into a live game."""
from dataclasses import replace
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import select

from app import main
from app.db import session_scope
from app.ingest import save_fixtures, upsert
from app.live_window import current_live_window
from app.models import Fixture, FixtureDetails, utcnow
from test_application import fixture, league


def test_time_bounds_keep_midnight_and_recent_interruptions_but_exclude_stale_records(db):
    now = datetime(2026, 10, 23, 0, 35, tzinfo=timezone.utc)
    league(db)
    save_fixtures(db, [
        fixture(1, "2H", now - timedelta(hours=2)),  # previous UTC day
        fixture(2, "INT", now - timedelta(hours=3)),
        fixture(3, "INT", now - timedelta(days=7)),
        fixture(4, "1H", now - timedelta(hours=2)),
        fixture(5, "1H", now + timedelta(hours=4)),
    ], [128])
    for match in db.scalars(select(Fixture)):
        match.updated_at = now - timedelta(minutes=1)
    db.get(Fixture, ("api", 4)).updated_at = now - timedelta(hours=7)
    db.get(Fixture, ("api", 2)).updated_at = now - timedelta(minutes=11)
    db.flush()
    ids = set(db.scalars(select(Fixture.id).where(current_live_window(now))))
    # Even a freshly reimported old INT remains archived, not live.
    assert ids == {1}


def test_live_lists_filter_before_count_and_limit_but_preserve_the_match_archive(monkeypatch):
    monkeypatch.setattr(main, "settings", replace(main.settings, mode="api", league_scope="all"))
    now = utcnow()
    old_date = (now - timedelta(days=7)).date().isoformat()
    with session_scope() as db:
        league(db)
        save_fixtures(db, [
            fixture(1, "INT", now - timedelta(days=7), {"home": 0, "away": 1}),
            fixture(2, "2H", now - timedelta(minutes=80), {"home": 1, "away": 1}),
            fixture(3, "FT", now - timedelta(days=2), {"home": 2, "away": 1}),
        ], [128])
        for fixture_id in [1, 2]:
            upsert(db, FixtureDetails, {
                "source": "api", "fixture_id": fixture_id,
                "events": [{"type": "Goal", "detail": "Normal Goal", "team_id": 1, "minute": 14}],
                "events_checked_at": now, "updated_at": now,
            })
    with TestClient(main.app) as client:
        # Date remains required, but live matches may cross that day's boundary.
        live = client.get(f"/api/fixtures?date={now.date()}&live=true&limit=1").json()
        assert [row["id"] for row in live["data"]] == [2]
        assert live["meta"]["total"] == 1
        focus = client.get("/api/fixtures/focus").json()
        assert [row["id"] for row in focus["data"]["live"]] == [2]
        incidents = client.get("/api/fixtures/live/incidents").json()
        assert [row["fixture_id"] for row in incidents["data"]] == [2]
        forms = client.get("/api/fixtures/live/form").json()
        assert [row["fixture_id"] for row in forms["data"]] == [2]
        archive = client.get(f"/api/fixtures?date={old_date}&tz=UTC").json()
        assert len(archive["data"]) == 1
        old = archive["data"][0]
        assert (old["id"], old["status"], old["home_goals"], old["away_goals"]) == (1, "INT", 0, 1)
        assert client.get("/api/fixtures/1").json()["data"]["status"] == "INT"


def test_focus_excludes_a_freshly_reimported_match_stuck_in_first_half(monkeypatch):
    monkeypatch.setattr(main, "settings", replace(main.settings, mode="api", league_scope="all"))
    now = utcnow()
    stuck = fixture(1648690, "1H", now - timedelta(hours=4, minutes=8))
    stuck["fixture"]["status"]["elapsed"] = 16
    active = fixture(1649464, "2H", now - timedelta(minutes=70))
    active["fixture"]["status"]["elapsed"] = 56

    with session_scope() as db:
        league(db)
        # Both snapshots were just received, but only the second can be live.
        save_fixtures(db, [stuck, active], [128])

    with TestClient(main.app) as client:
        live = client.get("/api/fixtures/focus").json()["data"]["live"]
        assert [match["id"] for match in live] == [1649464]
        assert live[0]["elapsed"] == 56

        detail = client.get("/api/fixtures/1648690").json()["data"]
        assert detail["stale"] is True
        assert (detail["status"], detail["elapsed"]) == ("1H", 16)
