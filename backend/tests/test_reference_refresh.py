"""Regression checks for standings cache expiry; no network or database."""
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

import httpx
from app import public_sports, f1_history


class ReferenceRefreshTests(unittest.TestCase):
    def setUp(self):
        public_sports._CACHE.clear()
        self.clock = 1000.0
        self.points = 10
        self.calls = 0
        self.year = datetime.now(timezone.utc).year
        self.timer = patch.object(public_sports.time, "monotonic", lambda: self.clock)
        self.fetch = patch.object(public_sports, "_get", self.source)
        self.media = patch.object(f1_history, "current_driver_media", lambda year: [])
        for mocked in (self.timer, self.fetch, self.media):
            mocked.start()
            self.addCleanup(mocked.stop)
        self.addCleanup(public_sports._CACHE.clear)

    def source(self, url, params=None):
        self.calls += 1
        if "driverstandings" in url:
            return {"MRData": {"StandingsTable": {"StandingsLists": [{
                "round": "21", "DriverStandings": [{
                    "position": "1", "points": str(self.points), "wins": "1",
                    "Driver": {"givenName": "Test", "familyName": "Driver"},
                    "Constructors": [{"name": "Team"}]}]}]}}}
        if "constructorstandings" in url:
            return {"MRData": {"StandingsTable": {"StandingsLists": [{
                "round": "20", "ConstructorStandings": [{
                    "position": "1", "points": str(self.points), "wins": "1",
                    "Constructor": {"name": "Team"}}]}]}}}
        if "jolpi.ca" in url:
            return {"MRData": {"RaceTable": {"Races": []}}}
        return {"standings": {"entries": [{
            "team": {"id": "1", "displayName": "Team"},
            "stats": [{"name": "wins", "value": self.points}]}]}}

    def test_current_f1_updates_both_tables_after_five_minutes(self):
        first = public_sports.formula_one(self.year)
        self.assertEqual(first["round"], "21")
        self.assertEqual(first["constructors_round"], "20")
        self.assertEqual(first["refresh_seconds"], 300)
        calls = self.calls
        self.points = 20
        self.clock += 299
        self.assertEqual(public_sports.formula_one(self.year)["drivers"][0]["points"], 10)
        self.assertEqual(self.calls, calls)
        self.clock += 2
        fresh = public_sports.formula_one(self.year)
        self.assertEqual(fresh["drivers"][0]["points"], 20)
        self.assertEqual(fresh["constructors"][0]["points"], 20)

    def test_nba_and_us_tables_update_after_fifteen_minutes(self):
        feeds = [lambda: public_sports.nba(self.year)]
        feeds += [lambda sport=sport: public_sports.us_league(sport, self.year)
                  for sport in public_sports.ESPN_US]
        for feed in feeds:
            self.assertEqual(feed()["rows"][0]["wins"], 10)
        self.points = 20
        self.clock += 899
        for feed in feeds:
            self.assertEqual(feed()["rows"][0]["wins"], 10)
        self.clock += 2
        for feed in feeds:
            self.assertEqual(feed()["rows"][0]["wins"], 20)

    def test_expired_f1_keeps_verified_points_during_provider_outage(self):
        public_sports.formula_one(self.year)
        self.clock += 301
        with patch.object(public_sports, "_get", side_effect=httpx.ConnectError("offline")):
            saved = public_sports.formula_one(self.year)
        self.assertTrue(saved["stale"])
        self.assertEqual(saved["drivers"][0]["points"], 10)
        self.assertEqual(saved["constructors"][0]["points"], 10)

    def test_historical_f1_keeps_hourly_cache(self):
        public_sports.formula_one(self.year - 1)
        calls = self.calls
        self.clock += 301
        public_sports.formula_one(self.year - 1)
        self.assertEqual(self.calls, calls)


if __name__ == "__main__":
    unittest.main()
