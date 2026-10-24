from datetime import datetime, timezone
import pytest
from app import f1_api_sports as f1

NOW = datetime(2026, 10, 24, 21, 15, tzinfo=timezone.utc)
SESSION = {"id": 123, "type": "1st Qualifying", "status": "Live",
           "season": 2026, "date": "2026-10-24T21:00:00+00:00", "laps": {"total": None}}
RANKINGS = [{"race": {"id": 123}, "position": 2,
             "driver": {"id": 44, "name": "Lewis Hamilton", "number": 44},
             "team": {"name": "Ferrari"}, "time": "1:33.701", "gap": "+0.105", "pits": None},
            {"race": {"id": 123}, "position": 1,
             "driver": {"id": 16, "name": "Charles Leclerc", "number": 16},
             "team": {"name": "Ferrari"}, "time": "1:33.596", "gap": None, "pits": 0}]


@pytest.fixture(autouse=True)
def clean(monkeypatch):
    monkeypatch.setenv("API_FOOTBALL_KEY", "test-server-key")
    monkeypatch.delenv("FORMULA1_API_KEY", raising=False)
    f1._cache.update(expires=0, scope=None, snapshot=None)
    f1._status_cache.update(expires=0, key=None, data=None)


def provider(calls, *, limit=100, error=None, active=True, races=None):
    def fetch(endpoint, params):
        calls.append((endpoint, params))
        if endpoint == "status":
            return {"response": {"subscription": {"plan": "Free" if limit == 100 else "Pro", "active": active},
                                 "requests": {"limit_day": limit, "current": 3},
                                 "account": {"email": "private@example.com"}}, "errors": []}
        if error:
            return {"errors": error, "response": []}
        return {"response": (races if races is not None else [SESSION]) if endpoint == "races" else RANKINGS,
                "errors": []}
    return fetch


def test_existing_key_fetches_live_qualifying_and_shares_cache():
    calls, quotas = [], []
    fetch = provider(calls)
    reserve = lambda sport, cap: quotas.append((sport, cap)) or True
    data = f1.api_sports_timing(fetch, reserve, NOW)
    assert data["active"] and data["session"] == "1st Qualifying"
    assert data["provider"] == f1.PROVIDER and data["refresh_seconds"] == 300
    assert [d["rank"] for d in data["drivers"]] == [1, 2]
    assert data["drivers"][0]["lap_time"] == "1:33.596"
    assert data["drivers"][0]["pits"] == 0
    assert data["drivers"][0]["tyre"] is None
    assert [c[0] for c in calls] == ["status", "races", "rankings/races"]
    assert calls[1][1] == {"date": "2026-10-24"}
    assert calls[2][1] == {"race": 123}
    assert quotas == [("f1", 90), ("f1", 90)]
    assert f1.api_sports_timing(fetch, reserve, NOW) == data
    assert len(calls) == 3
    assert "private@example.com" not in str(f1._status_cache)


def test_pro_uses_faster_refresh_without_changing_subscription():
    data = f1.api_sports_timing(provider([], limit=7500), lambda *a, **k: True, NOW)
    assert data["active"] and data["refresh_seconds"] == 45


@pytest.mark.parametrize("patch", [{"status": "Scheduled"}, {"status": "Completed"},
    {"season": 2025}, {"date": "2026-10-23T21:00:00Z"},
    {"date": "2026-10-24T23:00:00Z"}, {"date": "2026-10-24T21:00:00"}])
def test_schedule_or_stale_sessions_are_never_live(patch):
    calls = []
    data = f1.api_sports_timing(provider(calls, races=[{**SESSION, **patch}]),
                               lambda *a, **k: True, NOW)
    assert not data["active"] and not data["drivers"]
    assert [c[0] for c in calls] == ["status", "races"]


def test_provider_selects_latest_actual_session():
    earlier = {**SESSION, "id": 122, "date": "2026-10-24T20:00:00Z"}
    assert f1.current_session([earlier, SESSION], NOW) == SESSION


@pytest.mark.parametrize("error,code", [
    ({"requests": "You have reached the request limit"}, "quota_exhausted"),
    ({"plan": "Free plans do not have access to this season"}, "plan_required"),
    ({"token": "Invalid API key"}, "authentication_failed"),
])
def test_provider_rejection_is_explained_and_negatively_cached(error, code):
    calls = []
    fetch = provider(calls, error=error)
    data = f1.api_sports_timing(fetch, lambda *a, **k: True, NOW)
    assert not data["active"] and data["reason_code"] == code
    assert f1.api_sports_timing(fetch, lambda *a, **k: True, NOW) == data
    assert len(calls) == 2
    assert "test-server-key" not in str(data)


def test_inactive_plan_sends_no_metered_requests():
    calls = []
    data = f1.api_sports_timing(provider(calls, active=False),
                               lambda *a, **k: pytest.fail("No quota reservation expected"), NOW)
    assert data["reason_code"] == "plan_required"
    assert [c[0] for c in calls] == ["status"]


def test_persisted_budget_failure_sends_no_race_requests():
    calls = []
    data = f1.api_sports_timing(provider(calls), lambda *a, **k: False, NOW)
    assert data["reason_code"] == "quota_exhausted"
    assert [c[0] for c in calls] == ["status"]


def test_missing_key_does_not_contact_provider(monkeypatch):
    monkeypatch.delenv("API_FOOTBALL_KEY")
    data = f1.api_sports_timing(lambda *a: pytest.fail("No network expected"), now=NOW)
    assert not data["configured"] and data["reason_code"] == "missing_key"


def test_wrong_session_duplicate_and_invalid_positions_are_rejected():
    extra = [{**RANKINGS[0], "race": {"id": 999}},
             {**RANKINGS[0], "position": float("inf")},
             {**RANKINGS[0], "position": True},
             {**RANKINGS[0], "position": 0},
             {**RANKINGS[0], "position": 2.5}, RANKINGS[0]]
    data = f1.normalize_rankings(SESSION, RANKINGS + extra, NOW)
    assert len(data["drivers"]) == 2


def test_race_elapsed_time_is_not_mislabeled_as_lap_time():
    data = f1.normalize_rankings({**SESSION, "type": "Race"},
        [{**RANKINGS[0], "time": "+20.886", "gap": None}], NOW)
    assert data["drivers"][0]["lap_time"] is None
    assert data["drivers"][0]["gap"] == "+20.886"
