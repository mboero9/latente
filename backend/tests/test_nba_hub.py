"""NBA history scope, real roster coverage and confirmed lineups."""
from copy import deepcopy
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
import httpx
import pytest

from app import nba, public_sports
from app.main import app


@pytest.fixture(autouse=True)
def nba_cache():
    nba._CACHE.clear()
    yield
    nba._CACHE.clear()


def test_title_history_covers_all_franchises_and_preserves_lineage():
    data = nba.history()
    rows = {row["name"]: row for row in data["titles"]["rows"]}
    assert len(rows) == 30
    assert rows["Boston Celtics"]["titles"] == 18
    assert rows["New York Knicks"]["years"] == [1970, 1973, 2026]
    assert rows["Oklahoma City Thunder"]["years"] == [1979, 2025]
    assert rows["Los Angeles Lakers"]["years"][0] == 1949
    assert rows["Brooklyn Nets"]["titles"] == 0  # No ABA championships.
    assert sum(row["titles"] for row in rows.values()) + 1 == 80  # Defunct 1948 Baltimore.


def test_ring_leaderboard_includes_all_ties_at_tenth_place():
    rows = nba.history()["rings"]["rows"]
    assert rows[0]["name"] == "Bill Russell" and rows[0]["rings"] == 11
    assert len(rows) == 13
    assert {row["rank"] for row in rows if row["rings"] == 6} == {10}
    assert all(row["rank"] == 3 for row in rows if row["rings"] == 8)


def test_nba_start_year_selector_requests_espn_final_year(monkeypatch):
    public_sports._CACHE.clear()
    calls = []
    def get(url, params=None):
        calls.append(params)
        return {}
    monkeypatch.setattr(public_sports, "_get", get)
    assert public_sports.nba(2026)["season"] == 2026
    assert calls == [{"season": 2027, "type": 2}]


def scoring_payload():
    return {"resultSets": [{"name": "PTSLeaders",
        "headers": ["PTS", "IS_ACTIVE_FLAG", "PLAYER_NAME", "PLAYER_ID"],
        "rowSet": [[30000-i, "Y" if i == 0 else "N", f"Player {i}", i+1] for i in range(25)]}]}


def test_career_points_use_named_fields_and_reject_incomplete_top25():
    raw = scoring_payload()
    rows = nba.parse_scorers(raw)
    assert rows[0] == {"id": "1", "name": "Player 0", "points": 30000, "active": True, "rank": 1}
    assert len(rows) == 25
    raw["resultSets"][0]["rowSet"].pop()
    assert nba.parse_scorers(raw) == []


def test_scorer_outage_returns_a_dated_verified_snapshot(monkeypatch):
    monkeypatch.setattr(nba, "_get", lambda *a, **k: {})
    data = nba.scorers()
    assert data["available"] and data["snapshot"] and data["stale"]
    assert len(data["rows"]) == 25 and data["updated_at"]
    assert "playoffs" in data["scope"]


def test_cache_keeps_previous_points_and_timestamp_on_refresh_failure(monkeypatch):
    monkeypatch.setattr(nba, "_get", lambda *a, **k: scoring_payload())
    first = nba.scorers()
    nba._CACHE["scorers"] = (0, first)
    monkeypatch.setattr(nba, "_get", lambda *a, **k: {})
    second = nba.scorers()
    assert second["stale"] and not second["snapshot"]
    assert second["updated_at"] == first["updated_at"]
    assert second["rows"] == first["rows"]


def test_roster_keeps_players_without_a_photo_and_deduplicates():
    row = {"id": "123", "displayName": "Player without photo", "jersey": "0",
           "position": {"abbreviation": "PG"}, "age": 24}
    players = nba.parse_roster({"athletes": [row, deepcopy(row), {"id": "no-name"}]})
    assert len(players) == 1 and players[0]["photo"] is None
    assert players[0]["jersey"] == "0" and players[0]["age"] == 24


def summary(state="post", count=5):
    return {"header": {"id": "900", "competitions": [{"status": {"type": {"state": state}}}]},
            "boxscore": {"players": [{"team": {"id": "2"}, "statistics": [{
                "labels": ["MIN", "PTS"], "athletes": [
                    {"athlete": {"id": str(i+1), "displayName": f"Starter {i}"},
                     "starter": True, "stats": ["30", "12"]} for i in range(count)]}]}]}}


def test_starting_five_requires_matching_event_team_and_explicit_starter_flags():
    data = summary()
    assert len(nba.parse_starters(data, "2", "900")) == 5
    assert nba.parse_starters(data, "3", "900") == []
    assert nba.parse_starters(data, "2", "901") == []
    assert nba.parse_starters(summary("pre"), "2", "900") == []
    assert nba.parse_starters(summary(count=4), "2", "900") == []
    data["boxscore"]["players"][0]["statistics"][0]["athletes"][0]["starter"] = False
    assert nba.parse_starters(data, "2", "900") == []


def test_lineup_uses_last_played_game_and_reports_next_match_separately(monkeypatch):
    now = datetime.now(timezone.utc)
    def event(ident, hours, state):
        return {"id": ident, "name": f"Game {ident}", "date": (now+timedelta(hours=hours)).isoformat(),
                "competitions": [{"status": {"type": {"state": state}},
                                  "competitors": [{"team": {"id": "2"}}, {"team": {"id": "3"}}]}]}
    calls = []
    def get(url, params=None):
        calls.append((url, params))
        if url.endswith("/schedule"):
            return {"events": [event("899", -48, "post"), event("900", -24, "post"), event("901", 24, "pre")]}
        assert params == {"event": "900"}
        return summary()
    monkeypatch.setattr(nba, "_get", get)
    data = nba.team_lineup("2")
    assert data["available"] and data["game"]["id"] == "900"
    assert data["next_game"]["id"] == "901" and len(calls) == 2


def test_team_profile_publishes_roster_stadium_coach_and_stats(monkeypatch):
    def get(url, params=None):
        if url.endswith("/roster"):
            return {"team": {"id": "2"}, "season": {"displayName": "2026-27"},
                    "athletes": [{"id": "1", "displayName": "Player"}],
                    "coach": [{"firstName": "Joe", "lastName": "Mazzulla"}]}
        return {"team": {"id": "2", "displayName": "Boston Celtics",
                         "franchise": {"venue": {"fullName": "TD Garden"}},
                         "record": {"items": [{"type": "total", "summary": "7-2",
                                               "stats": [{"name": "avgPointsFor", "value": 114.8}]}]}}}
    monkeypatch.setattr(nba, "_get", get)
    data = nba.team_profile("2")
    assert data["team"]["venue"] == "TD Garden"
    assert data["team"]["coach"] == "Joe Mazzulla"
    assert data["team"]["points_for"] == 114.8 and data["team"]["titles"] == 18
    assert len(data["athletes"]) == 1 and not data["partial"]


def test_unknown_team_is_rejected_without_provider_calls(monkeypatch):
    monkeypatch.setattr(nba, "_get", lambda *a, **k: pytest.fail("Unvalidated provider request"))
    client = TestClient(app)
    for path in ["/api/nba/teams/999", "/api/nba/teams/999/lineup"]:
        assert client.get(path).status_code == 404


def test_new_endpoints_keep_the_public_api_envelope(monkeypatch):
    monkeypatch.setattr(nba, "_get", lambda *a, **k: {})
    client = TestClient(app)
    for path in ["/api/nba/history", "/api/nba/scorers", "/api/nba/teams"]:
        response = client.get(path)
        assert response.status_code == 200
        assert response.json()["data"]["available"] and "meta" in response.json()
