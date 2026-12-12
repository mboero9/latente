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
            result = us_scoreboard("nba", day)
        self.assertEqual([g["id"] for g in result["games"]], ["api-1", "espn-2"])
        self.assertEqual(result["games"][0]["home_score"], 100)
        self.assertEqual(result["games"][1]["source"], "espn")

    def test_other_sports_keep_primary(self):
        primary = {"available": True, "stale": False, "partial": True, "games": []}
        with patch("app.sports_read_model.snapshot_scoreboard", return_value=primary), \
             patch("app.espn_scores._cached") as cached:
            self.assertEqual(us_scoreboard("nhl"), primary)
            cached.assert_not_called()
