from datetime import datetime, timezone
from app.models import SportSnapshot
from app.sports_scheduler import automatic_targets, configured_targets
from app.public_sports import _nba_snapshot


def test_discovery_keeps_cross_year_provider_season():
    targets = automatic_targets("basketball", [{"id": 12, "name": "NBA", "country": "USA",
        "seasons": [{"season": "2026-2027", "coverage": {"standings": True}},
                    {"season": "2025-2026", "coverage": {"standings": True}}]}], 2026)
    assert targets == [{"league": 12, "season": "2026-2027", "country": "USA"}]


def test_config_preserves_provider_id_and_rejects_invalid_ranges(monkeypatch):
    monkeypatch.setenv("SPORTS_TARGETS_JSON", '{"basketball":[{"league":12,"season":"2026-2027"},{"league":12,"season":"2026-2099"}]}')
    assert [t["season"] for t in configured_targets()["basketball"]] == ["2026-2027"]


def test_nba_table_can_use_only_verified_exact_basketball_catalogue_pair(db):
    stamp = datetime.now(timezone.utc)
    db.add(SportSnapshot(sport="basketball", dataset="leagues", ref="catalog",
        provider="api_sports", source_count=1, updated_at=stamp,
        data=[{"id": 12, "name": "NBA", "country": "USA", "seasons": [{"season": "2026-2027"}]}]))
    db.add(SportSnapshot(sport="basketball", dataset="standings", ref="12:2026-2027",
        provider="api_sports", source_count=1, updated_at=stamp,
        data=[{"team_id": 140, "team": "Detroit Pistons", "won": 10, "lost": 4}]))
    db.commit()
    result = _nba_snapshot(2026)
    assert result["source_family"] == "basketball"
    assert result["rows"][0]["id"] == "apisports-basketball-140"
    assert result["rows"][0]["wins"] == 10
    assert _nba_snapshot(2025) is None
