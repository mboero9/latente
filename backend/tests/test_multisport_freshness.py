from datetime import date, datetime, timezone
from types import SimpleNamespace

from app import public_sports
from app.sports_scheduler import nba_season, job_priority
from app.models import SportSnapshot


def test_nba_season_start_year():
    assert nba_season(date(2027, 1, 15)) == 2026
    assert nba_season(date(2026, 12, 2)) == 2026


def test_tables_precede_secondary_calendar():
    today = "2026-12-02"
    assert job_priority("games", today, today) < job_priority("standings", "standard:2026", today)
    assert job_priority("standings", "standard:2026", today) < job_priority("games", "2026-12-03", today)


def test_nba_fallback_reads_exact_persisted_season(db, monkeypatch):
    import httpx
    public_sports._CACHE.clear()
    db.add(SportSnapshot(sport="nba", dataset="standings", ref="standard:2026",
        provider="api_sports", data=[{"team_id": 1, "team": "Verified Team",
        "won": 10, "lost": 5, "group": "East", "rank": 2,
        "raw_stats": {"win": {"percentage": "0.667"}}}], source_count=1,
        updated_at=datetime(2026, 12, 2, tzinfo=timezone.utc)))
    db.commit()
    def unavailable(url, params=None):
        raise httpx.ConnectError("unavailable")
    monkeypatch.setattr(public_sports, "_get", unavailable)
    result = public_sports.nba(2026)
    assert result["available"] and result["provider"] == "API-Sports"
    assert result["rows"][0]["wins"] == 10
    assert result["updated_at"].startswith("2026-12-02")
    assert not public_sports.nba(2025)["available"]
    public_sports._CACHE.clear()
