from datetime import datetime, timedelta, timezone

from app import nations_championship as nations


MATCH_ID = "52060a17-7403-444e-b18a-2fad9dcb64e8"
WALES_ID = "3ab0535c-b2bf-47a3-8b83-19bb29af7f2c"


def fixture(status, hours_ago):
    start = datetime.now(timezone.utc) - timedelta(hours=hours_ago)
    return {
        "matchId": MATCH_ID,
        "status": status,
        "time": {"millis": int(start.timestamp() * 1000)},
        "teams": [{"name": "Italy", "abbreviation": "ITA"},
                  {"name": "Argentina", "abbreviation": "ARG"}],
        "scores": [0, 0],
        "clock": {"secs": 2226},
        "events": [{"id": nations.EVENT_ID}],
    }


def test_featured_clock_and_incidents_follow_the_feed(monkeypatch):
    match = fixture("L2", 1)
    match["scores"] = [28, 12]
    payload = {
        "match": match,
        "timeline": [
            {"typeLabel": "Yellow Card", "teamIndex": 1, "time": {"secs": 2078}, "points": 0},
            {"typeLabel": "Try", "teamIndex": 1, "time": {"secs": 2706}, "points": 5, "playerId": "64279"},
            {"typeLabel": "Conversion", "teamIndex": 1, "time": {"secs": 2754}, "points": 0},
        ],
    }
    monkeypatch.setattr(nations, "_get", lambda url: payload)
    monkeypatch.setattr(nations, "_cached", lambda *args: {"players": {"64279": "Mateo Carreras"}})

    data = nations._detail(MATCH_ID)
    assert data["match"]["status"] == "live"
    assert data["match"]["away_score"] == 12
    assert data["minute"] == 45
    assert [(event["kind"], event["player"]) for event in data["incidents"]] == [
        ("yellow", None), ("try", "Mateo Carreras"),
    ]

    match["time"] = fixture("L2", 5)["time"]
    assert nations._detail(MATCH_ID)["stale"] is True

    match["status"] = "C"
    data = nations._detail(MATCH_ID)
    assert data["match"]["status"] == "final"
    assert data["minute"] is None
    assert data["stale"] is False


def test_fixture_list_excludes_other_tournaments_and_scheduled_zeroes(monkeypatch):
    scheduled = fixture("U", -1)
    other = {**fixture("C", 1), "events": [{"id": "another-competition"}]}
    monkeypatch.setattr(nations, "_get", lambda url, params: {"content": [scheduled, other]})

    assert len(matches := nations._fixtures()["matches"]) == 1
    assert matches[0]["status"] == "scheduled"
    assert matches[0]["home_score"] is None and matches[0]["away_score"] is None


def test_featured_rolls_over_only_when_the_next_match_finishes():
    pumas = fixture("C", 3)
    wales = {**fixture("L2", 1), "matchId": WALES_ID,
             "teams": [{"abbreviation": "WAL"}, {"abbreviation": "NZL"}]}
    fixtures = {"matches": [nations._match(pumas), nations._match(wales)]}
    assert nations._featured(fixtures)["id"] == MATCH_ID
    wales["status"] = "C"
    fixtures["matches"][1] = nations._match(wales)
    assert nations._featured(fixtures)["id"] == WALES_ID


def test_official_team_stats_keep_reported_zeroes_and_missing_values(monkeypatch):
    monkeypatch.setattr(nations, "_get", lambda url: {
        "match": {"matchId": MATCH_ID},
        "teamStats": [{"stats": {"Possession": .41, "PenaltiesConceded": 0}},
                      {"stats": {"Possession": .59, "Tackles": 87.0}}],
    })
    stats = {row["key"]: (row["home"], row["away"]) for row in nations._match_stats(MATCH_ID)["stats"]}
    assert stats == {"Possession": (41, 59), "PenaltiesConceded": (0, None), "Tackles": (None, 87)}
