from copy import deepcopy
from datetime import datetime, timedelta, timezone
import httpx
import pytest
from app import f1_espn as f1

NOW = datetime(2026, 10, 24, 21, 30, tzinfo=timezone.utc)
SESSION = {"id": "401839121", "date": "2026-10-24T21:00Z",
    "type": {"abbreviation": "Qual"},
    "status": {"type": {"state": "in", "completed": False}},
    "competitors": [
        {"id": "5498", "order": 1, "athlete": {"displayName": "Charles Leclerc"}, "statistics": []},
        {"id": "5829", "order": 2, "athlete": {"displayName": "Kimi Antonelli"}, "statistics": []}]}
EVENT = {"id": "600057446", "name": "United States Grand Prix", "season": {"year": 2026},
         "competitions": [SESSION]}
CORE = {"id": SESSION["id"], "date": SESSION["date"], "competitors": [
    {"id": "5498", "order": 1, "vehicle": {"number": "16", "manufacturer": "Ferrari"}},
    {"id": "5829", "order": 2, "vehicle": {"number": "12", "manufacturer": "Mercedes"}}]}


@pytest.fixture(autouse=True)
def clean():
    f1._cache.update(expires=0, snapshot=None, day=None)


def test_confirmed_session_order_and_vehicles_are_cached_for_everyone():
    calls = []
    def fetch(url, params):
        calls.append((url, params))
        return {"events": [EVENT]} if url == f1.SCOREBOARD else CORE
    data = f1.espn_f1_timing(fetch, NOW)
    assert data["active"] and data["session"] == "Qualifying"
    assert data["provider"] == "ESPN F1" and data["positions_only"]
    assert data["drivers"][0]["driver"] == "Charles Leclerc"
    assert data["drivers"][0]["team"] == "Ferrari"
    assert data["drivers"][0]["number"] == 16
    assert data["drivers"][0]["lap_time"] is None
    assert data["drivers"][0]["pits"] is None
    assert data["drivers"][0]["tyre"] is None
    assert f1.espn_f1_timing(fetch, NOW) == data and len(calls) == 2
    assert calls[0][1] == {"dates": "20261024"}
    assert calls[1][0] == f1.CORE + "/600057446/competitions/401839121"


@pytest.mark.parametrize("state,completed", [("pre", False), ("post", False), ("in", True)])
def test_scheduled_or_inconsistent_status_cannot_be_live(state, completed):
    event = deepcopy(EVENT)
    event["competitions"][0]["status"]["type"] = {"state": state, "completed": completed}
    assert f1.select_session({"events": [event]}, NOW) is None


@pytest.mark.parametrize("when", [NOW - timedelta(days=1), NOW + timedelta(hours=2)])
def test_stale_and_future_session_are_not_live(when):
    event = deepcopy(EVENT)
    event["competitions"][0]["date"] = when.isoformat()
    assert f1.select_session({"events": [event]}, NOW) is None


def test_completed_classification_is_published_without_live_badge():
    event = deepcopy(EVENT)
    session = event["competitions"][0]
    session["status"]["type"] = {"state": "post", "completed": True}
    data = f1.normalize_order(event, session, CORE, NOW)
    assert not data["active"] and not data["drivers"]
    assert data["completed"]["available"] and data["completed"]["kind"] == "qualifying"
    assert len(data["completed"]["rows"]) == 2
    assert data["completed"]["provider"] == "ESPN F1"


def test_optional_core_outage_retains_verified_scoreboard_order():
    def fetch(url, params):
        if url == f1.SCOREBOARD:
            return {"events": [EVENT]}
        raise httpx.ReadTimeout("offline")
    data = f1.espn_f1_timing(fetch, NOW)
    assert data["active"] and len(data["drivers"]) == 2
    assert data["drivers"][0]["number"] is None
    assert data["drivers"][0]["team"] is None


def test_external_reference_is_not_followed_and_ids_are_validated():
    event = deepcopy(EVENT)
    event["competitions"][0]["id"] = "https://example.invalid/"
    assert f1.select_session({"events": [event]}, NOW) is None
    event = deepcopy(EVENT)
    event["season"]["year"] = 2025
    assert f1.select_session({"events": [event]}, NOW) is None


def test_mismatching_core_session_cannot_override_the_scoreboard():
    changed = deepcopy(CORE)
    changed["id"] = "999"
    changed["competitors"][0]["order"] = 2
    rows = f1.normalize_order(EVENT, SESSION, changed, NOW)["drivers"]
    assert rows[0]["driver"] == "Charles Leclerc" and rows[0]["number"] is None


def test_scoreboard_outage_does_not_replay_live_positions():
    def fetch(url, params):
        raise httpx.ReadTimeout("offline")
    data = f1.espn_f1_timing(fetch, NOW)
    assert not data["active"] and not data["drivers"]
    assert data["reason_code"] == "provider_unavailable"
