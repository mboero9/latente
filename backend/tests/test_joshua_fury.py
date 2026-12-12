import json
from unittest import IsolatedAsyncioTestCase, TestCase
from unittest.mock import AsyncMock, patch

from app import joshua_fury as fight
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
        text = TITLE + "<p><strong>Round 1</strong></p><p>Guardian’s unofficial score: Wilder 9-10 Bakole</p>"
        self.assertEqual(guardian_report(text), [])
        self.assertEqual(guardian_report(text.replace("Wilder", "Fury").replace("Bakole", "Joshua")),
                         [{"number": 1, "score": [10, 9]}])

    def test_broadcast_does_not_confuse_preliminaries_and_result(self):
        text = TITLE + "<li>CURRENTLY LIVE ON NETFLIX: Deontay Wilder vs. Martin Bakole</li>"
        self.assertEqual(broadcast(text.replace("LIVE ON NETFLIX", "ONGOING")), {"stage": "co_main"})
        self.assertEqual(broadcast(TITLE + "<p>Tyson Fury and Anthony Joshua fought to a draw.</p>"),
                         {"stage": "final", "winner": "Empate"})
        self.assertEqual(broadcast(text + "<p>Moses Jolly defeated Igor Macedo by decision</p>"),
                         {"stage": "co_main"})
        self.assertEqual(broadcast(TITLE + "<li>CURRENTLY LIVE ON NETFLIX: Tyson Fury vs. Anthony Joshua</li>"),
                         {"stage": "main"})
        self.assertEqual(broadcast(TITLE + "<p>Anthony Joshua defeated Tyson Fury by unanimous decision.</p>"),
                         {"stage": "final", "winner": "Joshua", "method": "decisión unánime"})


class TestRoundUpdates(IsolatedAsyncioTestCase):
    async def test_outage_keeps_last_report_and_does_not_invent_a_round(self):
        async def fake(client, url):
            return (TITLE + "<h2>Round 1:</h2><p>Fury and Joshua in the ring.</p>"
                    if url == fight.REPORT else "")

        with (patch.object(fight.httpx, "AsyncClient"), patch.object(fight, "datetime") as clock, patch.object(fight, "_last", {}),
              patch.object(fight, "_expires", 0), patch.object(fight, "_download", AsyncMock(side_effect=fake)) as get):
            clock.now.return_value = fight.START
            first = await fight.scoreboard()
            self.assertEqual(first["rounds"], [{"number": 1}])
            self.assertEqual(first, await fight.scoreboard())
            self.assertEqual(get.await_count, 4)
            fight._expires = 0
            get.side_effect = None
            get.return_value = ""
            later = await fight.scoreboard()
            self.assertTrue(later["stale"])
            self.assertEqual(later["rounds"], first["rounds"])
            clock.now.return_value = fight.END
            self.assertEqual((await fight.scoreboard())["stage"], "closed")
            self.assertEqual(get.await_count, 8)

class TestScorecards(TestCase):
    def test_cbs_only_takes_full_pairs_and_never_uses_totals(self):
        def row(cells):
            return '<tr>' + ''.join(f'<td>{c}</td>' for c in cells) + '</tr>'
        table = '<table>' + row(["Round", *range(1, 13), "Total"]) + row(
            ["Fury", 10, 8, 11] + ["<br>"] * 9 + [18]) + row(
            ["Joshua", 9, 10, 9] + [""] * 9 + [19]) + '</table>'
        self.assertEqual(fight.cbs_report(table), [{"number": 1, "score": [9, 10]}, {"number": 2, "score": [10, 8]}])
        self.assertIsNone(fight.cbs_report(table.replace("Fury", "Wilder")))
        self.assertEqual(fight.cbs_report(table.replace("Joshua</td><td>9</td>", "Joshua</td><td></td>")), [])

    def test_cbs_ignores_undercard_and_bad_numbers(self):
        def page(*titles):
            return '<script type="application/ld+json">' + json.dumps(
                {"@type": "LiveBlogPosting", "headline": "Tyson Fury vs. Anthony Joshua",
                 "liveBlogUpdate": [{"headline": title} for title in titles]}) + "</script>"
        match = page("Martin Bakole vs. Deontay Wilder -- Round 1: 10-9 Wilder",
                     "Tyson Fury vs. Anthony Joshua -- Round 1: 10-9 Fury",
                     "Anthony Joshua vs. Tyson Fury -- Round 2: 10-8 Joshua (19-18)",
                     "Fury vs. Joshua -- Round 13: 10-9 Fury")
        self.assertEqual(fight.cbs_report(match), [{"number": 1, "score": [9, 10]}, {"number": 2, "score": [10, 8]}])
        self.assertIsNone(fight.cbs_report(page("Wilder vs. Bakole -- Round 1: 10-9 Wilder")))

    def test_best_card_does_not_mix_journalists_or_lose_published_scores(self):
        cbs = [{"number": 1, "score": [9, 10]}]
        alternative = [{"number": 1, "score": [10, 9]}, {"number": 2, "score": [10, 8]}]
        self.assertEqual(fight.best_card(cbs, [], alternative, {}), ("The Guardian", alternative, False))
        self.assertEqual(fight.best_card(cbs, alternative[:1], [], {}), ("CBS Sports", cbs, False))
        self.assertEqual(fight.best_card(None, [{"number": 1}], [],
            {"source": "CBS Sports", "rounds": cbs}), ("CBS Sports", cbs, True))
