"""Contract tests for the season-wide, quota-aware F1 starting-grid feed."""
from datetime import datetime, timedelta, timezone

import pytest
from app import f1_race_grid as grid

NOW = datetime(2026, 10, 24, 23, 30, tzinfo=timezone.utc)
RACE = {
    "id": 9876, "type": "Race", "status": "Scheduled", "season": 2026,
    "date": "2026-10-25T20:00:00Z",
    "competition": {"name": "United States Grand Prix"},
}
GRID = [{
    "race_id": 9876, "position": i,
    "driver": {"name": f"Piloto {i}", "number": i,
               "image": f"https://media.api-sports.io/formula-1/drivers/{i}.png"},
    "team": {"name": "Ferrari" if i < 3 else "McLaren"},
    "time": f"1:3{i % 10}.000",
} for i in range(1, 13)]


@pytest.fixture(autouse=True)
def clean(monkeypatch):
    grid._cache.update(expires=0, year=None, data=None)
    monkeypatch.setenv("FORMULA1_API_KEY", "server-only-test-f1-key")


def mock_provider(calls, *, races=None, rankings=None, limit=7500):
    def fetch(endpoint, params):
        calls.append((endpoint, params))
        if endpoint == "status":
            return {"errors": [], "response": {
                "subscription": {"active": True, "plan": "Pro"},
                "requests": {"limit_day": limit, "current": 0},
            }}
        if endpoint == "races":
            return {"errors": [], "response": [RACE] if races is None else races}
        if endpoint == "rankings/startinggrid":
            return {"errors": [], "response": GRID if rankings is None else rankings}
        raise AssertionError(f"Unexpected endpoint {endpoint}")
    return fetch


def test_grid_for_austin_and_reuse_cache_without_extra_vendor_requests():
    calls, reservations = [], []
    reserve = lambda sport, cap: reservations.append((sport, cap)) or True
    response = grid.current_race_grid(NOW, mock_provider(calls), reserve)
    assert response["weekend"]["session"]["kind"] == "race"
    assert response["weekend"]["event"] == "United States Grand Prix"
    assert response["weekend"]["session"]["status"] == "upcoming"
    assert response["completed"]["grid"] is True
    assert len(response["completed"]["rows"]) == 12
    assert response["completed"]["rows"][0]["driver"] == "Piloto 1"
    assert response["completed"]["rows"][0]["photo"].startswith("https://media.api-sports.io/")
    assert [name for name, _ in calls] == ["status", "races", "rankings/startinggrid"]
    assert calls[1][1] == {"season": 2026, "type": "Race"}
    assert calls[2][1] == {"race": 9876}
    assert reservations == [("f1", 5000), ("f1", 5000)]
    assert grid.current_race_grid(NOW, mock_provider(calls), reserve) == response
    assert len(calls) == 3


def test_only_upcoming_actual_race_not_finished_session():
    old = {**RACE, "id": 9875, "status": "Completed",
           "date": (NOW - timedelta(days=1)).isoformat()}
    next_race = {**RACE, "id": 9877,
                 "date": (NOW + timedelta(days=7)).isoformat()}
    assert grid.nearest_race([old, next_race], NOW) is None
    assert grid.nearest_race([{**RACE, "type": "1st Qualifying"}, RACE], NOW) == RACE


def test_reject_partial_grid_or_mismatched_race_id():
    assert grid.grid_rows(GRID[:9], 9876) == []
    assert grid.grid_rows([{**x, "race_id": 777} for x in GRID], 9876) == []
    assert grid.grid_rows([{**x, "position": 1} for x in GRID], 9876) == []
    rows = grid.grid_rows(GRID + [{**GRID[0], "position": 1}], 9876)
    assert len(rows) == 12


def test_missing_key_or_quota_makes_no_paid_api_requests(monkeypatch):
    monkeypatch.delenv("FORMULA1_API_KEY")
    monkeypatch.delenv("API_FOOTBALL_KEY", raising=False)
    assert grid.current_race_grid(NOW, lambda *a: pytest.fail("No request"),
                                  lambda *a, **kw: pytest.fail("No quota")) == {
                                      "weekend": None, "completed": None}
    monkeypatch.setenv("FORMULA1_API_KEY", "test")
    grid._cache.update(expires=0, year=None, data=None)
    calls = []
    data = grid.current_race_grid(NOW, mock_provider(calls),
                                  lambda *a, **kw: False)
    assert data["completed"] is None
    assert [name for name, _ in calls] == ["status"]


def test_future_round_is_selected_by_date_not_austin_constant():
    brazil = {**RACE, "id": 9911,
              "date": "2026-11-08T18:00:00Z",
              "competition": {"name": "São Paulo Grand Prix"}}
    now = datetime(2026, 11, 7, 20, tzinfo=timezone.utc)
    calls = []
    data = grid.current_race_grid(now, mock_provider(calls, races=[brazil],
                                      rankings=[{**item, "race_id": 9911} for item in GRID]),
                                  lambda *a, **kw: True)
    assert data["weekend"]["event"] == "São Paulo Grand Prix"
    assert data["completed"]["rows"][0]["rank"] == 1
