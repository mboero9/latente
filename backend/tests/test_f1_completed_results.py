"""Commercial-use safeguards for completed F1 qualifying/race results."""
from datetime import datetime, timezone
import app.public_sports as public
from app.f1_completed_results import completed_f1_results, normalize_completed_result


def fixture(kind="qualifying", date="2026-10-25", season="2026", circuit="americas", count=22):
    category = "QualifyingResults" if kind == "qualifying" else "Results"
    rows = []
    for idx in range(1, count+1):
        value = {
            "position": str(idx), "number": str(idx),
            "Driver": {"givenName": "Pilot", "familyName": str(idx)},
            "Constructor": {"name": "Mercedes"},
        }
        if kind == "qualifying":
            value.update(Q1="1:37.123", Q2="1:36.123" if idx<=15 else None,
                         Q3="1:35.123" if idx<=10 else None)
        else:
            value.update(Time={"time": f"+{idx}.24"}, status="Finished")
        rows.append(value)
    return {"MRData": {"RaceTable": {"Races": [
        {"season":season, "date":date, "Circuit":{"circuitId":circuit},
         "raceName":"United States Grand Prix", category:rows},
    ]}}}


def at(day, hour):
    return datetime(2026, 10, day, hour, tzinfo=timezone.utc)


def test_normalizer_uses_only_verified_2026_austin_records():
    result = normalize_completed_result(fixture(), "qualifying")
    assert result["available"] is True and result["kind"] == "qualifying"
    assert len(result["rows"]) == 22
    assert result["rows"][0]["q3"] == "1:35.123"
    assert result["rows"][15]["time"] == "1:37.123"
    assert "formula1.com" in result["official_url"]
    for wrong in ({"season":"2025"},{"date":"2026-10-18"},{"circuit":"monza"},{"count":3}):
        assert not normalize_completed_result(fixture(**wrong),"qualifying")["available"]
    assert not normalize_completed_result({}, "race")["available"]


def test_without_commercial_authorization_never_contacts_jolpica(monkeypatch):
    monkeypatch.delenv("JOLPICA_COMMERCIAL_APPROVED", raising=False)
    public._CACHE.clear()
    def forbidden(path):
        raise AssertionError("A free noncommercial endpoint cannot be fetched")
    res = completed_f1_results(at(25,23),fetch=forbidden)
    assert res["authorized"] is False and res["available"] is False
    assert not public._CACHE


def test_austin_schedule_must_finish_before_exposing_published_results(monkeypatch):
    monkeypatch.setenv("JOLPICA_COMMERCIAL_APPROVED", "true")
    public._CACHE.clear()
    calls=[]
    def fetch(path):
        calls.append(path)
        return fixture(kind="race" if "/results.json" in path else "qualifying")
    # No qualifying results before the session ends at 22 UTC.
    assert completed_f1_results(at(24,21),fetch=fetch)["reason"] == "session_not_finished"
    assert calls == []
    after_qualifying=completed_f1_results(at(24,23),fetch=fetch)
    assert after_qualifying["kind"]=="qualifying"
    assert len(calls)==1
    # The same result is cached instead of fetched once per visitor.
    completed_f1_results(at(25,20),fetch=fetch)
    assert len(calls)==1
    # After race ends, the completed race result replaces qualifying.
    finished=completed_f1_results(at(25,23),fetch=fetch)
    assert finished["kind"]=="race"
    assert len(calls)==2
    public._CACHE.clear()


def test_fail_closed_if_race_results_not_available(monkeypatch):
    monkeypatch.setenv("JOLPICA_COMMERCIAL_APPROVED", "true")
    public._CACHE.clear()
    seen=[]
    def fetch(path):
        seen.append(path)
        return fixture(kind="race",count=2) if "/results.json" in path else fixture()
    result=completed_f1_results(at(25,23),fetch=fetch)
    assert result["kind"]=="qualifying"
    assert len(seen)==2
    assert completed_f1_results(at(29,12),fetch=fetch)["available"] is False
    public._CACHE.clear()
