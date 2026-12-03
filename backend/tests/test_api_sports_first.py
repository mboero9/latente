from datetime import datetime, timezone
from app import public_sports
from app.other_sports import _game_summary


def test_fresh_api_nba_table_precedes_espn(monkeypatch):
    primary = {"available": True, "stale": False, "provider": "API-Sports",
               "rows": [{"name": "Verified Team"}],
               "updated_at": datetime.now(timezone.utc).isoformat()}
    monkeypatch.setattr(public_sports, "_nba_snapshot", lambda season: primary)
    def no_espn(*args, **kwargs):
        raise AssertionError("fresh API-Sports table must precede ESPN")
    monkeypatch.setattr(public_sports, "_get", no_espn)
    assert public_sports.nba(2026) is primary


def test_nba_provider_date_object_is_normalized():
    row = _game_summary("nba", {"id": 10, "date": {"start": "2026-12-02T20:00:00Z"},
        "teams": {"home": {"name": "Home"}, "visitors": {"name": "Away"}},
        "status": {"short": 1}})
    assert row["date"] == "2026-12-02T20:00:00Z"
