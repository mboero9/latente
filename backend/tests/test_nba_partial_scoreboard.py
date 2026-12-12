from datetime import datetime, timezone
from unittest import TestCase
from unittest.mock import patch

from app.espn_scores import us_scoreboard


class TestNBAPartialScoreboard(TestCase):
    def test_missing_game_added_and_primary_preserved(self):
        day = datetime.now(timezone.utc).date().isoformat()
        primary_game = {"id": "api-1", "home": "Boston Celtics", "away": "Chicago Bulls",
                        "date": day + "T02:00:00+00:00", "home_score": 100}
        duplicate = {**primary_game, "id": "espn-1", "date": day + "T02:00Z", "home_score": 90}
        missing = {"id": "espn-2", "home": "San Antonio Spurs", "away": "New York Knicks",
                   "date": day + "T03:00Z", "state": "in", "home_score": 50}
        primary = {"available": True, "stale": False, "partial": True, "games": [primary_game]}
        fallback = {"available": True, "games": [duplicate, missing]}
        with patch("app.sports_read_model.snapshot_scoreboard", return_value=primary), \
             patch("app.espn_scores._cached", return_value=fallback):
            result = us_scoreboard("nba")
        self.assertEqual([g["id"] for g in result["games"]], ["api-1", "espn-2"])
        self.assertEqual(result["games"][0]["home_score"], 100)
        self.assertEqual(result["games"][1]["source"], "espn")

    def test_other_sports_keep_primary(self):
        primary = {"available": True, "stale": False, "partial": True, "games": []}
        with patch("app.sports_read_model.snapshot_scoreboard", return_value=primary), \
             patch("app.espn_scores._cached") as cached:
            self.assertEqual(us_scoreboard("nhl"), primary)
            cached.assert_not_called()

    def test_official_nba_feed_keeps_scores_and_provider(self):
        day = datetime.now(timezone.utc).date().isoformat()
        primary = {"available": True, "stale": False, "partial": True, "games": []}
        official = {"scoreboard": {"games": [{
            "gameId": "0062600001", "gameTimeUTC": day + "T01:00:00Z",
            "gameStatus": 2, "gameStatusText": "3rd Qtr", "period": 3,
            "gameClock": "PT06M36.00S",
            "homeTeam": {"teamId": 1610612738, "teamCity": "Boston",
                         "teamName": "Celtics", "score": 59, "periods": [{"period": 1, "score": 28}, {"period": 2, "score": 25}, {"period": 3, "score": 6}, {"period": 4, "score": 0}]},
            "awayTeam": {"teamId": 1610612759, "teamCity": "San Antonio",
                         "teamName": "Spurs", "score": 48, "periods": [{"period": 1, "score": 21}, {"period": 2, "score": 19}, {"period": 3, "score": 8}, {"period": 4, "score": 0}]}}]}}
        with patch("app.sports_read_model.snapshot_scoreboard", return_value=primary), \
             patch("app.espn_scores._cached", side_effect=lambda key, ttl, fn: fn()), \
             patch("app.espn_scores._get", return_value=official) as get:
            result = us_scoreboard("nba")
        get.assert_called_once()
        self.assertEqual(result["provider"], "API-Sports + NBA")
        game = result["games"][0]
        self.assertEqual((game["home_score"], game["away_score"], game["clock"]), (59, 48, "6:36"))
        self.assertEqual((game["state"], game["provider"]), ("in", "NBA"))
        self.assertEqual(game["nba"]["home"]["periods"], [{"period": 1, "points": 28}, {"period": 2, "points": 25}, {"period": 3, "points": 6}])
        self.assertEqual(game["nba"]["away"]["periods"], [{"period": 1, "points": 21}, {"period": 2, "points": 19}, {"period": 3, "points": 8}])
