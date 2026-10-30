import copy
import importlib.util
import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("social_cards", ROOT / "frontend/scripts/social_cards.py")
cards = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cards)
NOW = datetime(2026, 10, 30, 21, 0, tzinfo=timezone.utc)


def news():
    return {
        "id": "test-confirmed-news", "kind": "news", "status": "ready",
        "event_key": "test:official-announcement", "date": "2026-10-30",
        "category": "TEST", "headline": "Contenido de prueba",
        "summary": "Esta prueba no representa una noticia real y no se publica.",
        "caption": "Prueba local sin publicación.",
        "verification": {"status": "confirmed", "verified_at": NOW.isoformat()},
        "expires_at": (NOW + timedelta(hours=3)).isoformat(),
        "visual_rights": {"type": "original_graphic", "owner": "Latente"},
        "sources": [{"name": "Fuente de prueba", "url": "https://example.org/evidence", "primary": True}],
    }


class SocialCardsTests(unittest.TestCase):
    def test_unconfirmed_or_unlicensed_material_is_rejected(self):
        for key, value in [("visual_rights", {"type": "unknown"}),
                           ("verification", {"status": "rumor", "verified_at": NOW.isoformat()})]:
            item = news()
            item[key] = value
            with self.assertRaises(ValueError):
                cards.validate_item(item, NOW)

    def test_stale_evidence_future_dates_and_traversal_are_rejected(self):
        items = []
        for delta in [timedelta(hours=-31), timedelta(minutes=1)]:
            item = news()
            item["verification"]["verified_at"] = (NOW + delta).isoformat()
            items.append(item)
        item = news()
        item["id"] = "../../escape"
        items.append(item)
        for item in items:
            with self.assertRaises(ValueError):
                cards.validate_item(item, NOW)

    def test_expired_or_draft_item_does_not_enter_public_index(self):
        item = news()
        item["expires_at"] = NOW.isoformat()
        self.assertFalse(cards.validate_item(item, NOW))
        item = news()
        item["status"] = "draft"
        self.assertFalse(cards.validate_item(item, NOW))

    def test_syndicated_news_needs_distinct_sources(self):
        item = news()
        item["sources"] = [
            {"name": "Medio", "url": "https://example.org/a"},
            {"name": "Mismo medio", "url": "https://example.org/b"},
        ]
        with self.assertRaises(ValueError):
            cards.validate_item(item, NOW)

    def test_bad_item_does_not_block_valid_item_and_duplicates_are_omitted(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)
            logo = path / "logo.png"
            Image.new("RGBA", (60, 30), (0, 170, 220, 255)).save(logo)
            good = news()
            bad = copy.deepcopy(good)
            bad["id"] = "bad"
            bad["visual_rights"] = {"type": "unknown"}
            manifest = path / "queue.json"
            manifest.write_text(json.dumps({"schema_version": 1, "items": [bad, good, good]}))
            report = cards.build(manifest, logo, path / "out", NOW)
            self.assertEqual(report["rendered"], 1)
            self.assertEqual(len(report["skipped"]), 2)
            entry = report["index"]["items"][0]
            file = path / "out" / Path(entry["image_path"]).name
            with Image.open(file) as image:
                self.assertEqual(image.size, (1080, 1350))
                self.assertEqual(image.format, "JPEG")
            self.assertEqual(len(entry["image_sha256"]), 64)
            self.assertEqual(json.loads((path / "out/index.json").read_text()), report["index"])

    def test_meme_cannot_reuse_unverified_authorship(self):
        item = news()
        item["kind"] = "meme"
        with self.assertRaises(ValueError):
            cards.validate_item(item, NOW)
        item["original_joke"] = True
        self.assertTrue(cards.validate_item(item, NOW))


if __name__ == "__main__":
    unittest.main()
