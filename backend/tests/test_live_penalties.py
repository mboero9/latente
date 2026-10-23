from app.live_incidents import compact_live_incidents


def test_live_penalties_scored_missed_and_cards():
    rows = [
        {"type": "Goal", "detail": "Penalty", "team_id": 1, "minute": 20, "player": "A"},
        {"type": "Goal", "detail": "Missed Penalty", "team_id": 2, "minute": 45, "player": "B"},
        {"type": "Goal", "detail": "Normal Goal", "team_id": 2, "minute": 46, "player": "C"},
        {"type": "Card", "detail": "Yellow Card", "team_id": 1, "minute": 50, "player": "D"},
        {"type": "Goal", "detail": "Disallowed Goal", "team_id": 1, "minute": 51, "player": "E"},
    ]
    events = compact_live_incidents(rows)
    assert [(e["kind"],e["minute"]) for e in events] == [
        ("goal",20), ("penalty_missed",45), ("goal",46), ("yellow",50)
    ]
    assert events[0]["penalty"] is True
    assert events[1]["penalty"] is True
    assert events[1]["own_goal"] is False
    assert events[2]["penalty"] is False


def test_missed_non_penalty_goal_not_reclassified():
    rows = [{"type": "Goal", "detail": "Missed Chance", "team_id": 1, "minute": 4},
            {"type": "Goal", "detail": "Cancelled Goal", "team_id": 1, "minute": 7},
            {"type": "Goal", "detail": "Saved Penalty", "team_id": 1, "minute": 9}]
    result = compact_live_incidents(rows)
    assert len(result) == 1 and result[0]["kind"] == "penalty_missed"
