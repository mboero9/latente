from datetime import datetime, timezone

import pytest
from app import f1_mexico_qualifying as mexico

NOW = datetime(2026, 10, 31, 21, 47, tzinfo=timezone.utc)


def row(idx, rank, race):
    return {
        "race": {"id": race}, "position": rank,
        "driver": {"id": idx, "name": f"Driver {idx}", "number": idx},
        "team": {"name": "Example Team"}, "time": f"1:1{rank:02d}.123",
    }


def fake_provider(calls, statuses=None):
    statuses = statuses or {}
    races = [
        {"id": 101, "type": "1st Qualifying", "season": 2026,
         "status": "Finished", "date": "2026-10-31T21:00:00+00:00",
         "competition": {"name": "Mexico City Grand Prix"}},
        {"id": 102, "type": "2nd Qualifying", "season": 2026,
         "status": "Finished", "date": "2026-10-31T21:25:00+00:00",
         "competition": {"name": "Mexico City Grand Prix"}},
        {"id": 103, "type": "3rd Qualifying", "season": 2026,
         "status": statuses.get("q3", "Live"),
         "date": "2026-10-31T21:47:00+00:00",
         "competition": {"name": "Mexico City Grand Prix"}},
    ]
    values = {
        101: [row(i, i, 101) for i in range(1, 23)],
        102: [row(i, i, 102) for i in range(1, 17)],
        103: [row(i, i, 103) for i in range(1, 11)],
    }

    def fetch(endpoint, params):
        calls.append((endpoint, params))
        if endpoint == "status":
            return {"errors": [], "response": {
                "subscription": {"active": True},
                "requests": {"limit_day": 7500, "current": 3},
            }}
        if endpoint == "races":
            return {"errors": [], "response": races}
        return {"errors": [], "response": values[params["race"]]}
    return fetch


@pytest.fixture(autouse=True)
def reset(monkeypatch):
    monkeypatch.setenv("FORMULA1_API_KEY", "private-test-value")
    mexico._cache.update(data=None, until=0)


def test_mexico_qualifying_assembles_22_positions_without_guessing():
    calls = []
    result = mexico.mexico_qualifying(
        NOW, fetch=fake_provider(calls), reserve=lambda *a, **kw: True)
    assert result["available"] and result["stage"] == "q3"
    assert not result["final"]
    assert len(result["rows"]) == 22
    assert [r["rank"] for r in result["rows"]] == list(range(1, 23))
    assert result["rows"][0]["q1"] and result["rows"][0]["q2"] and result["rows"][0]["q3"]
    assert result["rows"][10]["q1"] and result["rows"][10]["q2"]
    assert result["rows"][10]["q3"] is None
    assert result["rows"][16]["q1"] and result["rows"][16]["q2"] is None
    assert [c[0] for c in calls] == ["status", "races", "rankings/races",
                                      "rankings/races", "rankings/races"]
    assert "private-test-value" not in str(result)


def test_final_classification_requires_finished_q3_and_all_positions():
    result = mexico.mexico_qualifying(
        NOW, fetch=fake_provider([], {"q3": "Finished"}),
        reserve=lambda *a, **kw: True)
    assert result["final"] and result["available"]
    assert not result["grid_confirmed"]
    assert all(r["grid_rank"] is None for r in result["rows"])


def test_partial_rankings_never_fabricate_removed_drivers():
    stages = {
        "q1": {1: {"position": 1, "driver": "Driver 1", "team": "X", "number": 1, "time": "1:18.1"}},
        "q2": {}, "q3": {},
    }
    assert len(mexico.assemble(stages)) == 1


def test_missing_key_and_outside_event_skip_network(monkeypatch):
    monkeypatch.delenv("FORMULA1_API_KEY")
    monkeypatch.delenv("API_FOOTBALL_KEY", raising=False)
    no_network = lambda *a: pytest.fail("Unexpected API request")
    assert mexico.mexico_qualifying(NOW, fetch=no_network)["reason_code"] == "missing_key"
    assert mexico.mexico_qualifying(
        datetime(2027, 1, 1, tzinfo=timezone.utc),
        fetch=no_network)["reason_code"] == "outside_event_window"


def test_quota_exhaustion_does_not_spend_calls():
    calls = []
    value = mexico.mexico_qualifying(
        NOW, fetch=fake_provider(calls), reserve=lambda *a, **kw: False)
    assert value["reason_code"] == "quota_exhausted"
    assert [c[0] for c in calls] == ["status"]
