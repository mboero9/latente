"""Regression/integration coverage for the P1 legacy JSON and recovery path."""
import hashlib
import json
import tempfile
import unittest
from contextlib import ExitStack
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from scripts import social_hourly as s
from scripts.social_hourly_watchdog import consecutive_failures, scheduled_recovery


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.stack = ExitStack()
        self.addCleanup(self.stack.close)
        self.public = Path(self.tmp.name) / "public"
        self.dest = self.public / "social/hora"
        for name, value in {"PUBLIC": self.public, "DEST": self.dest,
                            "IMAGES": self.dest / "img", "DATA": self.dest / "data.json",
                            "STATE": Path(self.tmp.name) / "state.json"}.items():
            self.stack.enter_context(patch.object(s, name, value))
        self.now = datetime.now(timezone.utc)
        self.news = {"id": "news:verified-test", "kind": "noticias", "sport": "futbol",
                     "title": "Titular de prueba de integración", "detail": "Texto atribuido",
                     "date": self.now.astimezone(s.TZ).date().isoformat(),
                     "published_at": (self.now - timedelta(minutes=20)).isoformat(),
                     "competition": "Fútbol", "source": "BBC Sport",
                     "source_url": "https://www.bbc.com/sport/test", "verified": True}

    def sources(self, *, empty=False):
        self.stack.enter_context(patch.object(s, "rss_items", side_effect=lambda sport, now:
            [] if empty or sport != "futbol" else [dict(self.news)]))
        for name in ("football_today", "rugby_today", "espn_today"):
            self.stack.enter_context(patch.object(s, name, return_value=[]))

    def test_legacy_json_and_list_state_migrate_and_missing_jpeg_recovers(self):
        prior = {**self.news, "id": "news:retained", "image": "/social/hora/old.svg"}
        s.atomic_json(s.DATA, {"items": [prior, None, {"title": "bad"}]})
        s.atomic_json(s.STATE, {"cards": [prior, None], "fingerprints": []})
        self.sources()
        s.main()
        payload = s.load_json(s.DATA, {})
        self.assertEqual(payload["schema_version"], 2)
        self.assertEqual({c["id"] for c in payload["items"]}, {self.news["id"], prior["id"]})
        s.validate_edition(payload)
        self.assertTrue(all(c["image"].endswith(".jpg") for c in payload["items"]))
        self.assertTrue(all(len(c["image_sha256"]) == 64 for c in payload["items"]))

    def test_corrupt_existing_jpeg_is_rebuilt_and_decodes(self):
        card = s.image_card(self.news)
        path = self.public / card["image"].lstrip("/")
        path.write_bytes(b"\xff\xd8\xfftruncated")
        recovered = s.image_card(self.news)
        s.validate_jpeg(path)
        self.assertEqual(recovered["image_sha256"], hashlib.sha256(path.read_bytes()).hexdigest())

    def test_same_sources_do_not_render_duplicate_images_or_change_content_date(self):
        self.sources()
        s.main()
        before = s.load_json(s.DATA, {})
        files = list(s.IMAGES.glob("*.jpg"))
        with patch.object(s, "render", side_effect=AssertionError("duplicate render")):
            s.main()
        after = s.load_json(s.DATA, {})
        self.assertEqual(before["generated_at"], after["generated_at"])
        self.assertEqual(files, list(s.IMAGES.glob("*.jpg")))
        self.assertEqual(len(after["items"]), 1)

    def test_empty_sources_preserve_the_previous_public_edition_and_state(self):
        s.atomic_json(s.DATA, {"items": [self.news], "source_checked_at": "old"})
        s.atomic_json(s.STATE, {"cards": {self.news["id"]: self.news}})
        before = (s.DATA.read_bytes(), s.STATE.read_bytes())
        self.sources(empty=True)
        with self.assertRaisesRegex(RuntimeError, "Sin información reciente"):
            s.main()
        self.assertEqual(before, (s.DATA.read_bytes(), s.STATE.read_bytes()))

    def test_fingerprint_includes_rendered_date_and_discipline(self):
        self.assertNotEqual(s.fingerprint(self.news), s.fingerprint({**self.news, "date": "2000-01-01"}))
        self.assertNotEqual(s.fingerprint(self.news), s.fingerprint({**self.news, "sport": "nba"}))

    def test_stale_envelope_cannot_make_expired_news_fresh(self):
        card = s.image_card({**self.news, "published_at": (self.now - timedelta(days=3)).isoformat()})
        payload = {"items": [card], "date_arg": self.news["date"], "source_checked_at": self.now.isoformat()}
        with self.assertRaisesRegex(ValueError, "Noticia desactualizada"):
            s.validate_edition(payload)
        payload["items"] = [s.image_card(self.news)]
        payload["source_checked_at"] = (self.now - timedelta(hours=4)).isoformat()
        with self.assertRaisesRegex(ValueError, "Edición desactualizada"):
            s.validate_edition(payload)

    def test_duplicate_ids_fail_validation(self):
        card = s.image_card(self.news)
        with self.assertRaisesRegex(ValueError, "duplicada"):
            s.validate_edition({"items": [card, card], "date_arg": self.news["date"],
                                "source_checked_at": self.now.isoformat()})

    def test_legacy_material_tolerates_absent_keys_and_invalid_containers(self):
        for data in ({}, {"items": None}, {"items": "bad"}, {"items": [None, {}, self.news]}):
            s.material(data)

    def test_alert_counts_and_requires_two_automatic_successes_to_close(self):
        failed = {"id": 2, "status": "completed", "conclusion": "failure", "event": "schedule"}
        ok = {"id": 1, "status": "completed", "conclusion": "success", "event": "schedule"}
        self.assertEqual(consecutive_failures([failed, ok], 3, True), 2)
        self.assertEqual(consecutive_failures([ok, failed], 3, True), 1)
        self.assertFalse(scheduled_recovery([ok], 3, "workflow_dispatch", False))
        self.assertFalse(scheduled_recovery([failed, ok], 3, "schedule", False))
        self.assertTrue(scheduled_recovery([ok], 3, "schedule", False))

    def test_hourly_cards_accept_verified_api_sports_scoreboard(self):
        day = self.now.astimezone(s.TZ).date().isoformat()
        payload = {"data": {"available": True, "provider": "API-Sports", "games": [
            {"id": "apisports-nba-42", "date": day + "T20:00:00Z", "league": "NBA",
             "home": "Verified Home", "away": "Verified Away", "completed": True,
             "home_score": 111, "away_score": 105}]}}
        with patch.object(s, "api", return_value=payload):
            rows = s.espn_today("nba", day)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["source"], "API-Sports / Latente")
        self.assertEqual(rows[0]["score"], "111 – 105")


if __name__ == "__main__":
    unittest.main()
