import copy
import importlib.util
from datetime import datetime, timezone
from pathlib import Path
import unittest

SOURCE = Path(__file__).resolve().parents[2] / 'frontend/scripts/result_cards.py'
if not SOURCE.exists():
    SOURCE = Path(__file__).with_name('result_cards.py')
spec = importlib.util.spec_from_file_location('result_cards', SOURCE)
cards = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cards)


class ResultCardsTests(unittest.TestCase):
    def setUp(self):
        self.now = datetime(2026, 10, 31, 2, 20, tzinfo=timezone.utc)
        self.row = dict(id=1, status='FT', stale=False,
                        home_goals=2, away_goals=1,
                        kickoff='2026-10-31T00:15:00Z',
                        updated_at='2026-10-31T02:15:00Z',
                        home={'name': 'Home'}, away={'name': 'Away'},
                        league={'country': 'Argentina', 'name': 'Liga'})

    def selected(self, rows, mode='api'):
        return cards.select({'meta': {'mode': mode}, 'data': rows}, '2026-10-30', self.now)

    def test_previous_utc_day_remains_local_day_and_deduplicates(self):
        self.assertEqual(len(self.selected([self.row, copy.deepcopy(self.row)])), 1)

    def test_live_and_invalid_scores_never_become_finals(self):
        for changes in ({'status': '2H'}, {'home_goals': None}, {'home_goals': True},
                        {'away_goals': -1}, {'stale': True},
                        {'updated_at': '2026-10-30T20:00:00Z'},
                        {'updated_at': '2026-10-31T03:00:00Z'}):
            with self.subTest(changes=changes):
                self.assertEqual(self.selected([dict(self.row, **changes)]), [])

    def test_penalty_shootout_requires_decisive_verified_score(self):
        row = dict(self.row, status='PEN', home_goals=1, away_goals=1)
        self.assertEqual(self.selected([row]), [])
        row['score'] = {'penalty': {'home': 5, 'away': 4}}
        self.assertEqual(self.selected([row])[0]['home_goals'], 1)

    def test_demo_data_rejected(self):
        with self.assertRaises(ValueError):
            self.selected([self.row], 'demo')


if __name__ == '__main__':
    unittest.main()
