"""Validate the single-publisher sport scheduler contract for Latente."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONFIG = ROOT / "marketing" / "social-cron.json"


class TestSocialCron(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.config = json.loads(CONFIG.read_text(encoding="utf-8"))

    def test_single_publisher_and_branding(self):
        data = self.config
        self.assertTrue(data["dispatcher"]["single_publisher"])
        self.assertEqual(data["dispatcher"]["minute"], 30)
        self.assertEqual(data["dispatcher"]["publisher"], "windsor_ai_instagram")
        self.assertEqual(data["dispatcher"]["account_id"], "17841416083596666")
        self.assertEqual(data["cta_url"], "https://latente.cfd")
        self.assertIn("latente.cfd", data["cta_image"])
        self.assertEqual(data["timezone"], "America/Argentina/Buenos_Aires")
        self.assertEqual((data["visual"]["width"], data["visual"]["height"]), (1080, 1350))
        self.assertTrue(data["visual"]["required_cta"])

    def test_seven_unique_half_hour_dispatches(self):
        jobs = self.config["dispatch"]
        self.assertEqual(len(jobs), 7)
        times = [job["local_time"] for job in jobs]
        self.assertEqual(len(times), len(set(times)))
        self.assertTrue(all(t.endswith(":30") for t in times))
        self.assertEqual(sorted(times), ["07:30", "08:30", "09:30", "10:30", "11:30", "12:30", "13:30"])
        self.assertEqual(len({job["id"] for job in jobs}), 7)
        self.assertTrue(all(job["sports"] and job["competitions"] for job in jobs))

    def test_sports_do_not_collapse_to_football(self):
        sports = {sport for group in self.config["dispatch"] for sport in group["sports"]}
        for sport in ("football", "basketball", "american_football", "rugby", "formula_1", "motogp", "hockey", "baseball", "tennis", "mma", "boxing", "cricket"):
            self.assertIn(sport, sports)

    def test_rate_limits_and_history(self):
        limits = self.config["limits"]
        self.assertEqual(limits["agenda_posts_per_cycle"], 1)
        self.assertGreaterEqual(limits["agenda_posts_per_day"], 3)
        self.assertTrue(limits["do_not_publish_without_events"])
        self.assertTrue(self.config["antiduplicate"]["read_instagram_history"])
        self.assertTrue(self.config["antiduplicate"]["never_retry_uncertain"])


if __name__ == "__main__":
    unittest.main()
