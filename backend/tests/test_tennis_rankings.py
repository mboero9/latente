from datetime import datetime, timedelta, timezone
from unittest.mock import Mock

import httpx
import pytest

from app import tennis_rankings as tennis
from app.models import SportSnapshot
from app.espn_scores import normalize_games


def payload(stamp=None):
    return {"rankings": [{"type": "atp", "update": stamp or datetime.now(timezone.utc).isoformat(),
        "ranks": [{"current": i, "previous": i + 1, "points": 10000 - i,
                   "athlete": {"id": str(i), "displayName": "Player " + str(i), "flagAltText": "Argentina",
                   "headshot": "https://untrusted.invalid/photo.png",
                   "links": [{"rel": ["playercard"], "href": "https://www.espn.com/tennis/player/_/id/" + str(i)}]}}
                  for i in range(1, 16)]}]}


def test_worker_persists_provider_date_and_readers_never_contact_source(db, monkeypatch):
    date = datetime.now(timezone.utc) - timedelta(days=2)
    fetch = Mock(return_value=payload(date.isoformat()))
    assert tennis.sync_once(fetch) == {"attempts": 1, "updated": True}
    assert tennis.sync_once(fetch) == {"attempts": 0, "updated": False}
    assert fetch.call_count == 1
    monkeypatch.setattr(tennis, "_get", Mock(side_effect=AssertionError("reader must not call provider")))
    result = tennis.public_rankings()
    assert result["available"] and not result["stale"]
    assert result["rankingDate"] == date.date().isoformat()
    assert len(result["players"]) == 15
    assert "photo" not in result["players"][0]


def test_failed_refresh_preserves_verified_data_and_persisted_cooldown(db):
    assert tennis.sync_once(lambda url: payload())["updated"]
    row = db.get(SportSnapshot, ("tennis", "rankings", "atp"))
    row.updated_at = datetime.now(timezone.utc) - timedelta(hours=7)
    db.commit()
    fetch = Mock(side_effect=httpx.ConnectError("untrusted upstream error"))
    assert tennis.sync_once(fetch) == {"attempts": 1, "updated": False}
    assert tennis.sync_once(fetch) == {"attempts": 0, "updated": False}
    assert fetch.call_count == 1
    assert tennis.public_rankings()["available"]
    assert len(tennis.public_rankings()["players"]) == 15


@pytest.mark.parametrize("invalid", ["missing_player", "duplicate_rank", "negative_points", "future_date", "unsafe_profile"])
def test_invalid_rankings_never_replace_verified_top15(invalid):
    source = payload()
    ranks = source["rankings"][0]["ranks"]
    if invalid == "missing_player": ranks.pop()
    if invalid == "duplicate_rank": ranks[-1]["current"] = 1
    if invalid == "negative_points": ranks[0]["points"] = -1
    if invalid == "unsafe_profile": ranks[0]["athlete"]["links"][0]["href"] = "https://untrusted.invalid/"
    if invalid == "future_date": source["rankings"][0]["update"] = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
    with pytest.raises(ValueError): tennis.normalize(source)


def test_regressed_provider_date_is_rejected_and_old_week_is_marked_stale(db):
    date = datetime.now(timezone.utc) - timedelta(days=10)
    assert tennis.sync_once(lambda url: payload(date.isoformat()))["updated"]
    row = db.get(SportSnapshot, ("tennis", "rankings", "atp"))
    row.updated_at = datetime.now(timezone.utc) - timedelta(hours=7)
    db.commit()
    assert tennis.sync_once(lambda url: payload((date - timedelta(days=7)).isoformat()))["updated"] is False
    result = tennis.public_rankings()
    assert result["stale"] and result["rankingDate"] == date.date().isoformat()


def test_nested_tennis_matches_use_contest_ids_dates_and_official_set_winners():
    sides = [{"homeAway": side, "athlete": {"displayName": name},
              "linescores": [{"value": points, "winner": winner} for points, winner in sets]}
             for side, name, sets in [("home", "Player A", [(2, False), (6, False)]),
                                      ("away", "Player B", [(6, True), (7, True)])]]
    contest = {"id": "final-id", "date": "2026-11-22T17:15Z", "competitors": sides,
               "status": {"type": {"completed": True, "state": "post", "description": "Final"}}}
    source = {"events": [{"id": "tournament-id", "name": "ATP Finals", "date": "2026-11-15T05:00Z",
              "groupings": [{"grouping": {"slug": "mens-doubles"}, "competitions": [contest]},
                            {"grouping": {"slug": "mens-singles"}, "competitions": [contest]}]}]}
    games = normalize_games(source, "TENNIS")
    assert len(games) == 1 and games[0]["id"] == "final-id"
    assert games[0]["date"] == contest["date"]
    assert (games[0]["home_score"], games[0]["away_score"]) == (0, 2)
    assert games[0]["score_unit"] == "sets" and games[0]["tournament"] == "ATP Finals"
    contest["status"]["type"]["completed"] = False
    assert normalize_games(source, "TENNIS")[0]["home_score"] is None
