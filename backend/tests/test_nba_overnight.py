from datetime import datetime, timezone
from app.nba_live import nba_status, reconcile

NOW = datetime(2026, 12, 17, 4, 35, tzinfo=timezone.utc)
GAME = dict(id="apisports-basketball-1", home="Minnesota Timberwolves",
            away="Los Angeles Lakers", date="2026-12-17T02:30:00Z",
            updated_at="2026-12-17T03:08:57Z", home_score=24, away_score=40,
            state="in", status="Quarter 1", completed=False, provider="API-Sports")


def test_quarters_and_delay():
    for q in range(1, 5):
        assert nba_status(f"Quarter {q}") == ("in", q)
    assert nba_status("Not Started") == (None, None)
    result = reconcile({"games": [GAME]}, {}, [], NOW)
    assert result["games"][0]["state"] == "delayed"


def test_live_then_final_across_providers():
    live = dict(GAME, id="2", provider="ESPN", home_score=89, away_score=90,
                updated_at=NOW.isoformat(), status="In Progress")
    result = reconcile({"games": [GAME]}, {"games": [live]}, [], NOW)
    assert len(result["games"]) == 1 and result["games"][0]["id"] == "2"
    final = dict(live, id="3", provider="NBA", completed=True, state="post")
    result = reconcile({"games": [GAME]}, {"games": [live]}, [final], NOW)
    assert len(result["games"]) == 1 and result["games"][0]["completed"]
    assert reconcile(result, {"games": [live]}, [], NOW)["games"][0]["id"] == "3"
