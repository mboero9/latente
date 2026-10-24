"""F1 live timing never guesses standings or queries a vendor without a license."""
from datetime import datetime, timezone
from app.f1_live_timing import f1_live_timing, normalize_live_timing
import app.f1_live_timing as f1

NOW=datetime(2026,10,24,16,0,tzinfo=timezone.utc)
FIXTURE={
    "id":19615512,"sport_id":2,"league_id":3468,"state_id":27,
    "name":"Race","starting_at_timestamp":int(NOW.timestamp())-1800,
    "length":57,
    "lineups":[
        {"player_id":7,"driver_name":"Charles Leclerc","driver_number":16,
         "team":{"name":"Ferrari"},
         "details":[{"type_id":9709,"result":{"pitstops":2}},
                    {"type_id":9738,"result":{"in_pit":True}}]},
        {"player_id":8,"driver_name":"Lewis Hamilton","driver_number":44,
         "team":{"name":"Ferrari"}},
    ],
    "results":[
        {"participant_id":7,"description":"POSITION","result":{"position":1}},
        {"participant_id":7,"description":"TYRE","result":{"compound":"SOFT","age":12}},
        {"participant_id":7,"description":"TIME","result":{"time":"1:36.701"}},
        {"participant_id":8,"description":"POSITION","result":{"position":2}},
        {"participant_id":8,"description":"GAP_TO_LEADER","result":{"gap":"2.105"}},
    ],
}


def test_live_sorting_and_details_are_normalized_only_from_source():
    data=normalize_live_timing([FIXTURE],NOW)
    assert data["active"] is True and data["state"]=="LIVE"
    assert [x["driver"] for x in data["drivers"]]==["Charles Leclerc","Lewis Hamilton"]
    assert data["drivers"][0]["tyre"]=="SOFT"
    assert data["drivers"][0]["pits"]==2
    assert data["drivers"][0]["in_pit"] is True
    assert data["drivers"][1]["gap"]=="2.105"
    assert data["drivers"][1]["lap_time"] is None


def test_finished_unstarted_and_unrelated_series_cannot_be_live():
    for patch in ({"state_id":5},{"state_id":1},
                  {"sport_id":1},{"league_id":999}):
        assert not normalize_live_timing([{**FIXTURE,**patch}],NOW)["active"]
    yesterday=datetime(2026,10,25,16,0,tzinfo=timezone.utc)
    assert not normalize_live_timing([FIXTURE],yesterday)["active"]
    assert not normalize_live_timing([{"name":"Race","state_id":27}],NOW)["active"]
    assert not normalize_live_timing([{**FIXTURE,"lineups":[]}],NOW)["active"]


def test_commercial_permission_missing_sends_zero_provider_requests(monkeypatch):
    monkeypatch.delenv("API_FOOTBALL_KEY",raising=False)
    monkeypatch.delenv("FORMULA1_API_KEY",raising=False)
    monkeypatch.setenv("SPORTMONKS_MOTORSPORT_TOKEN","fake-unit-test")
    monkeypatch.delenv("F1_LIVE_COMMERCIAL_APPROVED",raising=False)
    assert f1_live_timing(fetch=lambda: (_ for _ in ()).throw(
        AssertionError("vendor must not be contacted")))["configured"] is False
    monkeypatch.setenv("F1_LIVE_COMMERCIAL_APPROVED","true")
    monkeypatch.delenv("SPORTMONKS_MOTORSPORT_TOKEN")
    assert f1_live_timing(fetch=lambda: (_ for _ in ()).throw(
        AssertionError("vendor must not be contacted")))["configured"] is False


def test_provider_failure_is_non_live_and_not_simulated(monkeypatch):
    monkeypatch.setenv("SPORTMONKS_MOTORSPORT_TOKEN","fake-unit-test")
    monkeypatch.setenv("F1_LIVE_COMMERCIAL_APPROVED","true")
    f1._cache.update(expires=0,snapshot=None)
    bad=f1_live_timing(fetch=lambda: {"data":"invalid"})
    assert bad["active"] is False and bad["drivers"]==[]
    f1._cache.update(expires=0,snapshot=None)

