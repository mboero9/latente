"""Paid sponsor band on the hourly cards: dates, validation, disclosure and rendering."""
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path

from PIL import Image

from scripts import social_hourly as hourly
from scripts import sponsor_band as band

DEAL = {"active": True, "name": "Canchas del Barrio", "label": "Presentado por",
        "logo": None, "start": "2026-11-10", "end": "2026-11-16", "sports": []}
CARD = {"kind": "partidos", "sport": "futbol", "title": "Boca vs. River",
        "date": "2026-11-12", "competition": "Torneo Clausura",
        "detail": "Inicio: 19:00 (ARG)", "source": "Latente"}


def write(folder, config):
    path = Path(folder) / "sponsor.json"
    path.write_text(json.dumps(config), encoding="utf-8")
    return path


class SponsorBandTests(unittest.TestCase):
    def test_committed_config_is_valid(self):
        config = json.loads(band.CONFIG.read_text(encoding="utf-8"))
        band.parse(config)  # raises if the owner saved an invalid deal

    def test_only_inside_the_paid_dates(self):
        with tempfile.TemporaryDirectory() as folder:
            path = write(folder, DEAL)
            self.assertIsNone(band.load(date(2026, 11, 9), path))
            self.assertEqual(band.load(date(2026, 11, 10), path)["name"], "Canchas del Barrio")
            self.assertIsNotNone(band.load(date(2026, 11, 16), path))
            self.assertIsNone(band.load(date(2026, 11, 17), path))
            self.assertIsNone(band.load(date(2026, 11, 12), write(folder, {**DEAL, "active": False})))
            self.assertIsNone(band.load(date(2026, 11, 12), Path(folder) / "missing.json"))

    def test_invalid_deals_are_rejected_without_breaking_cards(self):
        for broken in ({"name": "X"}, {"name": None}, {"start": "16/11/2026"},
                       {"end": "2026-11-01"}, {"sports": ["padel"]},
                       {"logo": "../../etc/passwd"}, {"logo": "marketing/sponsors/no-existe.png"}):
            with self.subTest(broken=broken), self.assertRaises(ValueError):
                band.parse({**DEAL, **broken})
            with tempfile.TemporaryDirectory() as folder:
                self.assertIsNone(band.load(date(2026, 11, 12), write(folder, {**DEAL, **broken})))

    def test_sport_specific_deals_and_disclosure(self):
        sponsor = band.parse({**DEAL, "sports": ["rugby"]})
        self.assertTrue(band.applies(sponsor, "rugby"))
        self.assertFalse(band.applies(sponsor, "futbol"))
        self.assertFalse(band.applies(None, "rugby"))
        self.assertTrue(band.applies(band.parse(DEAL), "nba"))
        self.assertEqual(band.caption_prefix(sponsor),
                         "Publicidad · Presentado por Canchas del Barrio | ")
        self.assertNotEqual(sponsor["key"], band.parse(DEAL)["key"])

    def test_cards_render_with_name_or_logo(self):
        with tempfile.TemporaryDirectory() as folder:
            plain = Path(folder) / "plain.jpg"
            hourly.render(CARD, plain)
            named = Path(folder) / "named.jpg"
            hourly.render(CARD, named, band.parse({**DEAL, "name": "Nombre Largo de un Sponsor de Barrio"}))
            band.LOGO_DIRS += (Path(folder),)
            try:
                logo = Path(folder) / "logo.png"
                Image.new("RGBA", (600, 200), "#0a5c8f").save(logo)
                with_logo = Path(folder) / "logo.jpg"
                hourly.render(CARD, with_logo, band.parse({**DEAL, "logo": str(logo)}))
            finally:
                band.LOGO_DIRS = band.LOGO_DIRS[:-1]
            for path in (plain, named, with_logo):
                with Image.open(path) as image:
                    self.assertEqual((image.format, image.size), ("JPEG", (1080, 1350)))
            with Image.open(plain) as a, Image.open(named) as b:
                self.assertNotEqual(a.crop((50, 1210, 1030, 1308)).tobytes(),
                                    b.crop((50, 1210, 1030, 1308)).tobytes())


if __name__ == "__main__":
    unittest.main()
