"""UEFA Nations League ESPN summary events must be source-confirmed."""
from app.espn_nations_details import (
    parse_summary_events, parse_summary_lineups, parse_summary_statistics,
)


def scoreboard():
    return {"id": "900123", "competitions": [{"competitors": [
        {"homeAway": "home", "team": {"id": "10"}},
        {"homeAway": "away", "team": {"id": "20"}},
    ]}]}


def test_summary_goals_yellows_reds_substitutions_are_verified():
    payload = {"keyEvents": [
        {"type": {"text": "Goal"}, "scoringPlay": True,
         "clock": {"displayValue": "31'"}, "team": {"id": "10"},
         "participants": [{"athlete": {"displayName": "Autor"}}]},
        {"type": {"text": "Yellow Card"}, "clock": {"displayValue": "45+2'"},
         "team": {"id": "20"}, "participants": [{"athlete": {"displayName": "Amonestado"}}]},
        {"type": {"text": "Red Card"}, "clock": {"displayValue": "75'"},
         "team": {"id": "10"}},
        {"type": {"text": "Substitution"}, "clock": {"displayValue": "80'"},
         "team": {"id": "20"}},
        {"type": {"text": "Disallowed Goal"}, "scoringPlay": False,
         "clock": {"displayValue": "82'"}, "team": {"id": "10"}},
        {"type": {"text": "Goal"}, "clock": {"displayValue": "85'"},
         "team": {"id": "999"}},
    ]}
    rows = parse_summary_events(payload, scoreboard(), 111, 222)
    assert [(x["type"], x["team_id"]) for x in rows] == [
        ("Goal", 111), ("Card", 222), ("Card", 111), ("Subst", 222)
    ]
    assert rows[0]["player"] == "Autor"
    assert rows[1]["minute"] == 45 and rows[1]["extra"] == 2
    assert rows[1]["detail"] == "Yellow Card"
    assert rows[0]["source"] == "ESPN"
    assert parse_summary_events(payload, {}, 111, 222) == []


def test_rosters_only_confirmed_starters_and_teams():
    raw = {"rosters": [
        {"team": {"id": "10"}, "formation": "4-3-3", "roster": [
            {"athlete": {"id": "888", "displayName": "Titular", "jersey": "9"},
             "starter": True, "position": {"abbreviation": "FW"}},
            {"athlete": {"id": "889", "displayName": "Suplente"},
             "starter": False},
            {"athlete": {"id": "890", "displayName": "Indefinido"}},
        ]},
        {"team": {"id": "55"}, "roster": []},
    ]}
    rows = parse_summary_lineups(raw, scoreboard(), 111, 222)
    assert len(rows) == 1
    assert rows[0]["team_id"] == 111
    assert rows[0]["formation"] == "4-3-3"
    assert rows[0]["start"][0]["name"] == "Titular"
    assert rows[0]["bench"][0]["name"] == "Suplente"


def test_team_statistics_require_explicit_team_mapping():
    raw = {"boxscore": {"teams": [
        {"team": {"id": "20"}, "statistics": [
            {"name": "possessionPct", "label": "Posesión", "displayValue": "53%"},
        ]},
    ]}}
    result = parse_summary_statistics(raw, scoreboard(), 111, 222)
    assert result[0]["team"]["id"] == 222
    assert result[0]["statistics"][0]["value"] == "53%"
