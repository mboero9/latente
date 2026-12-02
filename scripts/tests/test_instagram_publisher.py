"""Pruebas sin red ni credenciales para el publicador de Instagram."""
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from scripts.instagram_publisher import (
    PublisherError, caption_for, choose_fixture, publish, ZONE,
)

NOW = datetime(2026, 10, 29, 23, 0, tzinfo=timezone.utc)


def fixture(fid=123, league_id=128, status="FT", home_goals=2, away_goals=1, updated=None):
    kickoff = NOW.astimezone(ZONE).replace(hour=15, minute=0).astimezone(timezone.utc)
    return {
        "id": fid,
        "league_id": league_id,
        "status": status,
        "home_goals": home_goals,
        "away_goals": away_goals,
        "home": {"name": "Local"},
        "away": {"name": "Visitante"},
        "league": {"name": "Torneo"},
        "kickoff": kickoff.isoformat(),
        "updated_at": (updated or NOW - timedelta(minutes=20)).isoformat(),
    }


def response(*rows, mode="api"):
    return {"meta": {"mode": mode}, "data": list(rows)}


class FixtureSelectionTests(unittest.TestCase):
    def test_no_demo_or_unknown_result(self):
        self.assertIsNone(choose_fixture(response(fixture(), mode="demo"), NOW))
        self.assertIsNone(choose_fixture(response(fixture(home_goals=None)), NOW))
        self.assertIsNone(choose_fixture(response(fixture(status="NS")), NOW))
        self.assertIsNone(choose_fixture(response(fixture(status="PEN")), NOW))

    def test_prioritizes_relevant_leagues(self):
        chosen = choose_fixture(response(fixture(1, 128), fixture(2, 2)), NOW)
        self.assertEqual(chosen["id"], 2)

    def test_rejects_stale_result(self):
        row = fixture(updated=NOW - timedelta(hours=31))
        self.assertIsNone(choose_fixture(response(row), NOW))

    def test_rejects_unsupported_league(self):
        self.assertIsNone(choose_fixture(response(fixture(7, 999999)), NOW))

    def test_caption_contains_verified_score_and_dedup_marker(self):
        text = caption_for(fixture())
        self.assertIn("Local 2 - 1 Visitante", text)
        self.assertIn("#LatentePartido123", text)
        self.assertIn("https://latente.ar", text)
        self.assertNotIn("apuestas", text.lower())


class PublishingSafetyTests(unittest.TestCase):
    @patch("scripts.instagram_publisher.instagram_get")
    @patch("scripts.instagram_publisher.instagram_post")
    def test_account_mismatch_fails_closed(self, post, get):
        get.return_value = {"username": "otra-cuenta"}
        with self.assertRaisesRegex(PublisherError, "La cuenta vinculada no coincide"):
            publish(fixture(), "https://latente.ar/post.jpg", "secret", "1234")
        post.assert_not_called()

    @patch("scripts.instagram_publisher.public_jpeg")
    @patch("scripts.instagram_publisher.instagram_post")
    @patch("scripts.instagram_publisher.instagram_get")
    def test_deduplicates_before_creating_media(self, get, post, jpeg):
        get.side_effect = [
            {"username": "_latente.ar"},
            {"data": [{"id": "abc", "caption": "Final #LatentePartido123"}]},
        ]
        result = publish(fixture(), "https://latente.ar/post.jpg", "secret", "1234")
        self.assertIn("omitido", result)
        jpeg.assert_not_called()
        post.assert_not_called()

    @patch("scripts.instagram_publisher.public_jpeg", return_value=False)
    @patch("scripts.instagram_publisher.instagram_post")
    @patch("scripts.instagram_publisher.instagram_get")
    def test_rejects_unavailable_image(self, get, post, jpeg):
        get.side_effect = [{"username": "_latente.ar"}, {"data": []}]
        with self.assertRaisesRegex(PublisherError, "image/jpeg"):
            publish(fixture(), "https://latente.ar/post.png", "secret", "1234")
        jpeg.assert_called_once()
        post.assert_not_called()

    @patch("scripts.instagram_publisher.instagram_post")
    @patch("scripts.instagram_publisher.instagram_get")
    def test_fails_closed_when_history_unknown(self, get, post):
        get.side_effect = [{"username": "_latente.ar"}, {}]
        with self.assertRaisesRegex(PublisherError, "verificar el historial"):
            publish(fixture(), "https://latente.ar/post.jpg", "secret", "1234")
        post.assert_not_called()


if __name__ == "__main__":
    unittest.main()
