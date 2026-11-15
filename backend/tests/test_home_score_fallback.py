"""Fallback parsers never invent results or match fixtures by a single name."""
from datetime import datetime, timezone
from app.home_score_fallback import sportscore_events, sportsdb_events
from app.espn_football_fallback import find_unique_event


def test_sportscore_match_and_reject_unverified():
    row = {"home": "Boca Juniors", "away": "Banfield",
           "home_score": 2, "away_score": 1, "status": "finished",
           "time": "2026-11-14T23:00:00Z", "slug": "boca-vs-banfield"}
    events = sportscore_events({"matches": [row, {**row, "status": "upcoming"}]})
    assert len(events) == 1
    fixture = {"home": "Boca Juniors", "away": "Banfield",
               "kickoff": datetime(2026, 11, 14, 23, tzinfo=timezone.utc)}
    assert find_unique_event(fixture, events) == events[0]
    assert find_unique_event({**fixture, "away": "River Plate"}, events) is None
    assert sportscore_events({"matches": [{**row, "home_score": None}]}) == []


def test_sportsdb_match_and_missing_timestamp():
    row = {"idEvent": "123", "strHomeTeam": "Boca Juniors", "strAwayTeam": "Banfield",
           "intHomeScore": "2", "intAwayScore": "1", "strStatus": "Match Finished",
           "strTimestamp": "2026-11-14T23:00:00Z"}
    assert sportsdb_events({"events": [row]})[0]["status"] == "FT"
    assert sportsdb_events({"events": [{**row, "strTimestamp": None}]}) == []
    assert sportsdb_events({"events": [{**row, "strStatus": "Not Started"}]}) == []
