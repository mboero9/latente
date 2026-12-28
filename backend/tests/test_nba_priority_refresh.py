from datetime import datetime, timedelta, timezone
from app.nba_refresh import matchdays, refresh_interval
from app.nba_live import reconcile
from app.other_sports import _game_summary

NOW = datetime(2026, 12, 28, 2, 30, tzinfo=timezone.utc)


def test_overnight_covers_two_provider_dates():
    assert matchdays(NOW) == ["2026-12-28", "2026-12-27"]
    assert matchdays(NOW + timedelta(hours=12)) == ["2026-12-28"]


def test_live_has_priority_and_finished_not_polled():
    game = {"date": (NOW - timedelta(hours=1)).isoformat(), "status": "Live"}
    assert refresh_interval([game], NOW) == timedelta(minutes=5)
    assert refresh_interval([dict(game, status="FT")], NOW) == timedelta(minutes=30)
    assert refresh_interval([], NOW) == timedelta(minutes=30)


def test_missing_timestamp_is_not_live():
    row = {"id": "x", "home": "Detroit Pistons", "away": "Boston Celtics",
           "date": (NOW - timedelta(hours=1)).isoformat(), "state": "in"}
    result = reconcile({"games": [row]}, {}, [], NOW)
    assert result["games"][0]["state"] == "delayed"


def test_api_nba_keeps_current_period():
    row = _game_summary("nba", {"id": 10, "date": {"start": NOW.isoformat()},
        "teams": {"home": {"name": "Detroit Pistons"}, "visitors": {"name": "Boston Celtics"}},
        "status": {"short": 2}, "periods": {"current": 3}})
    assert row["status"] == "Live" and row["period"] == 3


def test_subscription_rejection_retains_snapshot_and_falls_back(monkeypatch):
    from app import nba_refresh
    from app.models import SportSnapshot
    from app.sports_sources import SourceUnavailable
    from app.models import utcnow
    from app.db import session_scope

    now = utcnow()
    day = nba_refresh.matchdays(now)[0]
    old = {"id": 33, "league": "NBA", "home": "Detroit Pistons",
           "away": "Boston Celtics", "date": (now - timedelta(hours=1)).isoformat(),
           "status": "Live", "home_score": 50, "away_score": 49}
    with session_scope() as db:
        db.add(SportSnapshot(sport="nba", dataset="games", ref=day, provider="api_sports",
               source_count=1, updated_at=now - timedelta(hours=1), data=[old]))
        db.add(SportSnapshot(sport="basketball", dataset="leagues", ref="catalog",
               provider="api_sports", source_count=1, updated_at=now,
               data=[{"id": 12, "country": "USA", "name": "NBA"}]))
    monkeypatch.setattr(nba_refresh, "api_key", lambda sport: "test")
    monkeypatch.setattr(nba_refresh, "reserve_quota", lambda *a, **kw: True)
    calls = []
    def fetch(sport, endpoint, params):
        calls.append((sport, endpoint, params))
        if sport == "nba":
            raise SourceUnavailable("plan", "subscription")
        return []
    report = nba_refresh.refresh_once(now, fetch=fetch)
    assert ("nba", day, "blocked") in report
    assert ("basketball", day, "empty") in report
    assert calls[0] == ("nba", "games", {"date": day, "league": "standard"})
    with session_scope() as db:
        assert db.get(SportSnapshot, ("nba", "games", day)).data == [old]
    calls.clear()
    nba_refresh.refresh_once(now + timedelta(minutes=2), fetch=fetch)
    assert not calls
