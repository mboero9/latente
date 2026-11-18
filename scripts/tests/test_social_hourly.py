"""Reglas de seguridad de la publicación web horaria."""
import tempfile
import unittest
from pathlib import Path
from datetime import datetime, timezone
from scripts import social_hourly as s


class HourlyEditorialTests(unittest.TestCase):
    def test_priority(self):
        self.assertEqual(s.ORDER, ("futbol", "nba", "rugby", "tenis", "nfl", "nhl"))

    def test_new_editorial_feeds_do_not_add_paid_sports_api_calls(self):
        self.assertEqual(s.ORDER, ("futbol", "nba", "rugby", "tenis", "nfl", "nhl"))
        for sport in ("f1", "golf", "cricket", "boxing", "mma", "mlb"):
            self.assertIn(sport, s.NEWS_ORDER)
            self.assertNotIn(sport, s.ORDER)
            self.assertTrue(s.SOURCE_FEEDS[sport])

    def test_news_cover_each_activity_without_new_paid_api_requests(self):
        for sport in ("f1", "hockey", "handball", "volleyball", "badminton",
                      "poker", "afl", "mma", "motogp"):
            self.assertIn(sport, s.NEWS_ORDER)
            self.assertIn(sport, s.GOOGLE_NEWS_QUERIES)
            self.assertNotIn(sport, s.ORDER)
            self.assertTrue(s.google_news_feed(sport).startswith("https://news.google.com/rss/"))
        self.assertEqual(s.NEWS_LOOKBACK_HOURS, 36)
        self.assertLessEqual(s.NEWS_ARCHIVE_DAYS, 1)

    def test_football_date_in_argentina(self):
        self.assertEqual(s.local_day("2026-11-03T01:00:00Z"), "2026-11-02")
        self.assertEqual(s.time_arg("2026-11-03T01:00:00Z"), "22:00")

    def test_no_game_without_event_id_or_verified_start(self):
        data={"home":"Boca","away":"River","date":"2026-11-02T19:00:00Z"}
        self.assertIsNone(s.accept_game("futbol", data, "2026-11-02","Liga Profesional","API"))
        data["id"]="123"
        self.assertIsNotNone(s.accept_game("futbol",data,"2026-11-02","Liga Profesional","API"))
        self.assertIsNone(s.accept_game("futbol",data,"2026-11-03","Liga Profesional","API"))

    def test_do_not_publish_partial_scores_as_final(self):
        data={"id":"22","home":"A","away":"B","date":"2026-11-02T19:00:00Z",
              "home_score":3,"away_score":1,"completed":False,"status":"2H"}
        result=s.accept_game("nba",data,"2026-11-02","NBA","ESPN")
        self.assertEqual(result["score"],"")
        self.assertNotIn("3",result["detail"])

    def test_same_facts_same_hash(self):
        a={"id":"game:nba:23","title":"A vs. B","detail":"Inicio 19:00","competition":"NBA",
           "time_arg":"19:00","score":"","status":"PROGRAMADO / EN JUEGO","source_url":"https://latente.ar"}
        b=dict(a)
        b["unrelated_last_check"]=datetime.now(timezone.utc).isoformat()
        self.assertEqual(s.fingerprint(a),s.fingerprint(b))
        b["score"]="105 – 90"
        self.assertNotEqual(s.fingerprint(a),s.fingerprint(b))

    def test_jpeg_branding(self):
        demo={"kind":"partidos","sport":"futbol","title":"Boca vs. River",
              "date":"2026-11-02","competition":"Torneo Clausura",
              "detail":"Inicio: 19:00 (ARG)","source":"Latente"}
        with tempfile.TemporaryDirectory() as d:
            dest=Path(d)/"demo.jpg"
            s.render(demo,dest)
            self.assertTrue(dest.is_file())
            self.assertLess(dest.stat().st_size,8_000_000)


if __name__ == "__main__":
    unittest.main()
