from unittest import TestCase
from app.joshua_fury import broadcast, guardian_report, report

TITLE = "<h1>Tyson Fury vs. Anthony Joshua live round-by-round</h1>"


class TestCardiff(TestCase):
    def test_pregenerated_headings_and_sidebar_do_not_start_a_fight(self):
        headings = "".join(f"<h2>Round {i}:</h2>" for i in range(1, 13))
        self.assertEqual(report(TITLE + headings + "<h2>More</h2><p>Fury and Joshua.</p>"), [])
        self.assertEqual(report(TITLE + headings + "<p>Tyson Fury vs Anthony Joshua</p>"), [])
        self.assertIsNone(report("<h1>Other fight</h1><h2>Round 1</h2><p>Tyson Fury scores</p>"))

    def test_order_joshua_fury_and_no_estimate(self):
        page = TITLE + """<h2>Round 1:</h2><p>Fury starts the round.</p>
            <p>MMA Fighting scores the round 10-9, Fury.</p>
            <h2>Round 2</h2><p>MMA Fighting scores the round 10–8 Joshua.</p>
            <h2>Round 3:</h2><p>Joshua and Fury in the ring</p>
            <h2>Round 4:</h2><h2>Round 5:</h2>"""
        self.assertEqual(report(page), [{"number": 1, "score": [9, 10]},
                                        {"number": 2, "score": [10, 8]}, {"number": 3}])

    def test_alternate_card_does_not_pick_up_an_undercard(self):
        text = TITLE + "<h2>Round 1</h2><p>Guardian’s unofficial score: Wilder 9-10 Bakole</p>"
        self.assertEqual(guardian_report(text), [])
        self.assertEqual(guardian_report(text.replace("Wilder", "Fury").replace("Bakole", "Joshua")),
                         [{"number": 1, "score": [10, 9]}])

    def test_broadcast_does_not_confuse_preliminaries_and_result(self):
        text = TITLE + "<li>CURRENTLY LIVE ON NETFLIX: Deontay Wilder vs. Martin Bakole</li>"
        self.assertEqual(broadcast(text + "<p>Moses Jolly defeated Igor Macedo by decision</p>"),
                         {"stage": "co_main"})
        self.assertEqual(broadcast(TITLE + "<li>CURRENTLY LIVE ON NETFLIX: Tyson Fury vs. Anthony Joshua</li>"),
                         {"stage": "main"})
        self.assertEqual(broadcast(TITLE + "<p>Anthony Joshua defeated Tyson Fury by unanimous decision.</p>"),
                         {"stage": "final", "winner": "Joshua", "method": "decisión unánime"})
