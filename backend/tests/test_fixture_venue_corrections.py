from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
import unittest

from app.fixture_venue_corrections import verified_venue_fields


def fixture(**overrides):
    return SimpleNamespace(**({
        "id": 1654481, "source": "api", "league_id": 129, "season": 2026,
        "home_id": 448, "away_id": 1929, "round": "Final",
        "kickoff": datetime(2026, 12, 13, 23, tzinfo=timezone.utc),
        "venue": "Estadio Abel Sastre", "home_goals": None, "away_goals": None,
    } | overrides))


class VerifiedFixtureVenueTests(unittest.TestCase):
    def test_first_leg_changes_only_venue_and_provenance(self):
        item = fixture()
        original = vars(item).copy()
        result = original | verified_venue_fields(item)
        self.assertEqual(result["venue"], "Estadio Brigadier General Estanislao López")
        self.assertTrue(result["venue_source"].startswith("https://deportv.gob.ar/"))
        self.assertEqual(
            {k: v for k, v in result.items() if k not in {"venue", "venue_source"}},
            {k: v for k, v in original.items() if k != "venue"},
        )
        self.assertEqual(vars(item), original)

    def test_return_leg_retains_abel_sastre(self):
        item = fixture(
            id=1654482, home_id=1929, away_id=448,
            kickoff=datetime(2026, 12, 19, 21, tzinfo=timezone.utc),
        )
        self.assertEqual(verified_venue_fields(item), {})
        self.assertEqual(item.venue, "Estadio Abel Sastre")

    def test_only_exact_sourced_error_is_replaced(self):
        for change in (
            {"source": "demo"}, {"league_id": 131}, {"season": 2027},
            {"away_id": 999}, {"home_id": 999}, {"round": "Semi-finals"},
            {"venue": None}, {"venue": "Estadio Brigadier General Estanislao López"},
            {"venue": "Otra sede"}, {"kickoff": None},
            {"kickoff": datetime(2026, 12, 14, 23, tzinfo=timezone.utc)},
        ):
            with self.subTest(change=change):
                self.assertEqual(verified_venue_fields(fixture(**change)), {})

    def test_local_and_sqlite_utc_timestamps_match(self):
        arg = timezone(timedelta(hours=-3))
        for dt in (datetime(2026, 12, 13, 20, tzinfo=arg), datetime(2026, 12, 13, 23)):
            self.assertEqual(
                verified_venue_fields(fixture(kickoff=dt))["venue"],
                "Estadio Brigadier General Estanislao López",
            )
