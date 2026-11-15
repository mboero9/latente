"""Regresiones: ESPN no mezcla partidos ni fabrica minutos/penales."""
from datetime import datetime, timezone, timedelta

from app.espn_football_fallback import normalized_team, parsed_espn_event, find_unique_event, LEAGUES
from pathlib import Path


def event(state="in", name="STATUS_SECOND_HALF", score="2", *, completed=False,
          kickoff="2026-11-14T23:00:00Z", away="Banfield"):
    return {
        "id": "espn-42", "date": kickoff,
        "status": {"period": 2, "displayClock": "68'", "type": {
            "state": state, "name": name, "completed": completed,
        }},
        "competitions": [{"competitors": [
            {"homeAway": "home", "team": {"displayName": "Boca Juniors"}, "score": score},
            {"homeAway": "away", "team": {"displayName": away}, "score": "1"},
        ]}],
    }


def fixture(away="Banfield", offset_minutes=0):
    return {"home": "Boca Juniors", "away": away,
            "kickoff": datetime(2026, 11, 14, 23, tzinfo=timezone.utc)
                       + timedelta(minutes=offset_minutes)}


def test_important_league_mapping():
    assert LEAGUES[5] == "uefa.nations"
    assert LEAGUES[128] == "arg.1"
    assert LEAGUES[130] == "arg.copa"
    assert LEAGUES[13] == "conmebol.libertadores"
    assert LEAGUES[11] == "conmebol.sudamericana"


def test_espn_in_progress_match_and_verified_score():
    parsed = parsed_espn_event(event())
    assert parsed["status"] == "2H"
    assert parsed["elapsed"] == 68
    assert (parsed["home_goals"], parsed["away_goals"]) == (2, 1)
    assert find_unique_event(fixture(), [parsed]) == parsed


def test_no_wrong_team_same_city_or_other_kickoff():
    parsed = parsed_espn_event(event())
    assert find_unique_event(fixture("River Plate"), [parsed]) is None
    assert find_unique_event(fixture(offset_minutes=100), [parsed]) is None
    assert find_unique_event(fixture(), [parsed, parsed]) is None


def test_pregame_penalties_and_missing_score_not_fabricated():
    assert parsed_espn_event(event(state="pre", name="STATUS_SCHEDULED")) is None
    assert parsed_espn_event(event(name="STATUS_PENALTY_SHOOTOUT")) is None
    assert parsed_espn_event(event(score=None)) is None
    assert parsed_espn_event(event(state="post", name="STATUS_POSTPONED",
                                  completed=True)) is None


def test_completed_nations_league_fixtures_remain_eligible_for_verified_details():
    src = (Path(__file__).resolve().parents[1] / "app/espn_football_fallback.py").read_text()
    assert "Fixture.league_id == 5, Fixture.status.in_(tuple(FINISHED))" in src
    assert 'should_fetch_summary(db, fixture["id"], utcnow())' in src


def test_completed_game_and_normalized_names():
    parsed = parsed_espn_event(event(state="post", name="STATUS_FINAL",
                                      completed=True))
    assert parsed["status"] == "FT"
    assert normalized_team("París SG") == normalized_team("Paris Saint-Germain")
    assert normalized_team("Inter Miami CF") == normalized_team("Inter Miami")
    assert normalized_team("Barcelona SC") != normalized_team("Barcelona")
