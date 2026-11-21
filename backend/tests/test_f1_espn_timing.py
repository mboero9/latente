from copy import deepcopy
import time
import pytest
from app import f1_espn_timing as timing


def payload(stats, session="401839136"):
    return {"competition": {"$ref": f"http://sports.core.api.espn.com/v2/sports/racing/leagues/f1/events/600057449/competitions/{session}?lang=en"},
            "splits": {"categories": [{"name": "general", "stats": stats}]}}


def stat(name, value, display):
    return {"name": name, "value": value, "displayValue": display}


@pytest.fixture(autouse=True)
def clean():
    timing._cache.clear()


def test_practice_best_lap_and_gaps_are_taken_from_espn_statistics():
    result = timing.parse_timing(payload([
        stat("totalTime", 94041, "1:34.041"),
        stat("gapToLeader", 165, "+0.165"),
    ]), "FP3")
    assert result["lap_time"] == "1:34.041"
    assert result["gap"] == "+0.165"


def test_zero_qualifying_placeholders_are_never_published_as_lap_times():
    result = timing.parse_timing(payload([
        stat("qual1TimeMS", 0, "0.000"), stat("qual2TimeMS", 0, "0.000"),
        stat("qual3TimeMS", 0, "0.000"), stat("gapToLeader", 165, "+0.165"),
    ]), "Qual")
    assert result["lap_time"] is None
    assert result["q1"] is None and result["q2"] is None and result["q3"] is None
    assert result["gap"] == "+0.165"


def test_qualifying_prefers_latest_completed_round_not_a_faster_earlier_round():
    result = timing.parse_timing(payload([
        stat("qual1TimeMS", 92000, "1:32.000"),
        stat("qual2TimeMS", 93000, "1:33.000"), stat("qual3TimeMS", 0, "0.000"),
    ]), "Qual")
    assert result["lap_time"] == "1:33.000"


def test_cumulative_race_time_is_never_mislabeled_as_a_lap():
    result = timing.parse_timing(payload([
        stat("totalTime", 5400000, "1:30:00.000"), stat("gapToLeader", 1, "+1 Lap"),
    ]), "Race")
    assert result["lap_time"] is None and result["gap"] == "+1 Lap"


def test_background_enrichment_is_cached_and_does_not_mutate_the_scoreboard(monkeypatch):
    pending = []
    class DeferredThread:
        def __init__(self, *, target, **kwargs):
            pending.append(target)
        def start(self):
            pass
    monkeypatch.setattr(timing.threading, "Thread", DeferredThread)
    event = {"id": "600057449"}
    session = {"id": "401839136", "date": "2026-11-21T04:00Z", "type": {"abbreviation": "Qual"}}
    core = {**session, "competitors": [{"id": "5501", "statistics": {"$ref": "https://untrusted.invalid/"}}]}
    calls = []
    def request(url, params):
        calls.append(url)
        return payload([stat("qual1TimeMS", 94000, "1:34.000"), stat("gapToLeader", 165, "+0.165")])
    snapshot = {"event_id": event["id"], "fixture_id": session["id"], "positions_only": True,
                "drivers": [{"driver_id": "5501", "lap_time": None, "gap": None}]}
    original = deepcopy(snapshot)
    timing.queue_timing(event, session, core, request)
    timing.queue_timing(event, session, core, request)
    assert len(pending) == 1 and not calls
    assert timing.attach_timing(snapshot)["positions_only"]
    monkeypatch.undo()
    pending.pop()()
    result = timing.attach_timing(snapshot)
    assert result["drivers"][0]["lap_time"] == "1:34.000"
    assert result["drivers"][0]["gap"] == "+0.165" and not result["positions_only"]
    assert snapshot == original
    assert calls == [timing.CORE + "/600057449/competitions/401839136/competitors/5501/statistics"]
    timing.queue_timing(event, session, core, request)
    assert len(calls) == 1


def test_mismatched_session_and_driver_identity_do_not_leak_old_timing(monkeypatch):
    entry = {"values": {"5501": {"lap_time": "1:34.000", "gap": "+0.165"}}, "updated": {"5501": time.monotonic()}}
    timing._cache[("600057449", "401839136")] = entry
    snapshot = {"event_id": "600057449", "fixture_id": "different", "drivers": [{"driver_id": "5501", "gap": None}]}
    assert timing.attach_timing(snapshot)["drivers"][0]["gap"] is None
    snapshot["fixture_id"] = "401839136"
    snapshot["drivers"][0]["driver_id"] = "4665"
    assert timing.attach_timing(snapshot)["drivers"][0]["gap"] is None


def test_failed_refresh_cannot_keep_old_live_times_visible_indefinitely():
    timing._cache[("600057449", "401839136")] = {
        "values": {"5501": {"lap_time": "1:34.000", "gap": "+0.165"}},
        "updated": {"5501": time.monotonic() - 91},
    }
    snapshot = {"event_id": "600057449", "fixture_id": "401839136",
                "positions_only": True, "drivers": [{"driver_id": "5501", "gap": None}]}
    assert timing.attach_timing(snapshot)["drivers"][0]["gap"] is None


def test_positions_without_times_activate_backup_and_replace_the_entire_order():
    primary = {"active": True, "session": "3rd Qualifying", "drivers": [{"driver": "A", "lap_time": None}]}
    fallback = {"active": True, "session": "Qualifying", "drivers": [{"driver": "B", "gap": "+0.165"}]}
    assert timing.needs_timing_fallback(primary)
    assert timing.choose_timing_feed(primary, fallback) is fallback
    primary["drivers"][0]["lap_time"] = "1:34.123"
    assert not timing.needs_timing_fallback(primary)
    assert timing.choose_timing_feed(primary, fallback) is primary


def test_earlier_practice_or_published_results_cannot_replace_active_qualifying():
    primary = {"active": True, "session": "1st Qualifying", "drivers": [{"driver": "A"}]}
    fallback = {"active": True, "session": "3rd Practice", "drivers": [{"lap_time": "1:34.123"}]}
    assert timing.choose_timing_feed(primary, fallback) is primary
    fallback = {"active": False, "completed": {"available": True}}
    assert timing.choose_timing_feed(primary, fallback) is primary
