"""Archived odds normalization stays compatible with retained historical rows."""
from app import odds


def test_odds_probability_and_provider_bookmakers_only():
    values = [{"value": "Home", "odd": "2.50"},
              {"value": "Draw", "odd": "3.00"},
              {"value": "Away", "odd": "3.20"}]
    answer = odds.outcomes(values)
    assert answer is not None
    assert answer["implied"]["home"] == 40.0
    assert answer["implied"]["draw"] == 33.3
    assert answer["implied"]["away"] == 31.2
    assert abs(sum(answer["normalized"].values())-100) < 0.2
    assert odds.outcomes([{"value":"Home","odd":0}]) is None

    pre = odds.prematch([{"update": "2026-10-14T17:00:00Z",
        "bookmakers": [
            {"name": "Bet365", "bets": [{"name": "Match Winner", "values": values}]},
            {"name": "Book without prices", "bets": [{"name": "Other bet", "values": values}]},
        ]}])
    assert len(pre) == 1
    assert pre[0]["bookmaker"] == "Bet365"
    assert not any(x["bookmaker"] == "Betano" for x in pre)


def test_live_odds_cannot_be_attributed_to_specific_bookmaker():
    values = [{"value": "Home", "odd": "1.80"},
              {"value": "Draw", "odd": "3.50"},
              {"value": "Away", "odd": "4.75"}]
    raw = {"status": {"blocked": False, "stopped": False, "finished": False},
           "update": "2026-10-14T17:00:00Z",
           "odds": [{"name": "Match Winner", "values": values}]}
    live = odds.inplay([raw])
    assert live[0]["bookmaker"] is None
    assert live[0]["implied"]["home"] == 55.6
    assert odds.inplay([{**raw, "status": {"blocked": True}}]) == []
