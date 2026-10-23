"""Adaptive API quota policy: preserve football livescores and important leagues."""
from dataclasses import replace
from datetime import datetime, timezone

from app import worker
from app.models import ApiUsage, SyncJob
from app.priority_budget import (
    PRIMARY_LEAGUES, league_tier, historic_season_count,
    refresh_seconds, extra_quota_headroom, cooldown_seconds,
)


def test_football_api_one_global_live_feed_remains_preferred():
    source = __import__("pathlib").Path(__file__).resolve().parents[1] / "app/worker.py"
    text = source.read_text()
    assert '"live": "all"' in text
    assert 'cache_extended_fixtures(s, rows)' in text
    assert "quota_safe_live_interval() if rows else max(600, settings.live_seconds)" in text


def test_priority_tiers_preserve_editorial_core_and_lower_argentina():
    assert {128, 253, 39, 140, 2, 13}.issubset(PRIMARY_LEAGUES)
    assert league_tier(128, "Argentina") == 0
    assert league_tier(253, "USA") == 0
    assert league_tier(129, "Argentina", (129,)) == 1
    assert league_tier(132, "Argentina") == 2
    assert league_tier(99998, "South Africa") == 3
    assert historic_season_count(0) == 1
    assert historic_season_count(1) == 0
    assert historic_season_count(2, featured_cup=True) == 1


def test_match_day_adapts_without_paying_to_poll_inactive_leagues():
    assert refresh_seconds("standings", 0, has_games=True) == 3600
    assert refresh_seconds("standings", 0, has_games=False) == 14400
    assert refresh_seconds("standings", 2, has_games=True) == 43200
    assert refresh_seconds("standings", 2, has_games=False) == 172800
    assert refresh_seconds("scorers", 0, has_games=True) < refresh_seconds("scorers", 1, has_games=True)
    assert refresh_seconds("fixtures", 0, has_games=True) < refresh_seconds("fixtures", 2, has_games=True)
    assert refresh_seconds("teams", 1, has_games=False) >= 7 * 86400
    assert refresh_seconds("standings", 0, has_games=True, archived=True) >= 30 * 86400
    assert cooldown_seconds(2) > cooldown_seconds(0)
    assert extra_quota_headroom(2, 6000) > extra_quota_headroom(1, 6000)


def _catalogue(league_id, name, country):
    return {"league":{"id":league_id,"name":name,"type":"League"},
            "country":{"name":country},
            "seasons":[
                {"year":2026,"current":True,"coverage":{}},
                {"year":2025,"current":False,"coverage":{}},
            ]}


def test_catalogue_no_longer_queues_old_minor_league_seasons(db, monkeypatch):
    monkeypatch.setattr(worker, "settings", replace(
        worker.settings, mode="api", profile="live",
        league_scope="all", league_ids=(128, 129, 253)))
    worker.save_catalog(db, [
        _catalogue(128, "Liga Profesional Argentina", "Argentina"),
        _catalogue(129, "Primera Nacional", "Argentina"),
        _catalogue(132, "Primera C", "Argentina"),
    ])
    db.flush()
    assert db.get(SyncJob, "standings:128:2026") is not None
    assert db.get(SyncJob, "standings:128:2025") is not None
    assert db.get(SyncJob, "standings:129:2026") is not None
    assert db.get(SyncJob, "standings:129:2025") is None
    assert db.get(SyncJob, "standings:132:2026") is not None
    assert db.get(SyncJob, "standings:132:2025") is None


def test_background_tiers_preserve_provider_actual_remaining(db, monkeypatch):
    # A hypothetical 1000 supplier requests remaining is NOT bumped to 6000.
    monkeypatch.setattr(worker, "settings", replace(worker.settings, profile="live", daily_budget=6000))
    monkeypatch.setattr(worker, "budget_reserved_for_live", lambda: 720)
    from app.models import utcnow
    db.add(ApiUsage(day=utcnow().date(), requests=1000, provider_remaining=1000))
    db.flush()
    assert worker.budget_allows_tier(db, 0)
    assert not worker.budget_allows_tier(db, 1)
    assert not worker.budget_allows_tier(db, 2)
    usage = db.get(ApiUsage, utcnow().date())
    assert usage.provider_remaining == 1000
    usage.provider_remaining = 0
    assert not worker.budget_allows_tier(db, 0)
