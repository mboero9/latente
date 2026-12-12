from datetime import datetime, timezone
import json

import pytest
from app import joshua_fury as fight

NOW = datetime(2026, 12, 12, 1, 32, tzinfo=timezone.utc)


@pytest.fixture(autouse=True)
def clear():
    fight._cache.update(until=0, data=None)


def article(**props):
    return '<script type="application/ld+json">' + json.dumps(
        {"headline": "Tyson Fury vs. Anthony Joshua", **props}) + '</script>'


def blog(*titles):
    return article(**{"@type": "LiveBlogPosting", "liveBlogUpdate": [{"headline": t} for t in titles]})


def test_expires_and_never_polls_outside_event():
    for now in [datetime(2026, 12, 11, 19, tzinfo=timezone.utc), fight.END]:
        assert fight.coverage(now, lambda url: pytest.fail(url))["state"] == "expired"


def test_no_false_live_from_undercard_prediction_and_empty_rounds():
    pages = {fight.CBS: blog("Wilder vs. Bakole -- Round 6: 10-9 Wilder",
                             "Result: Moses Jolly def. Igor Adiel via unanimous decision"),
             fight.MMA: article(url=fight.MMA, articleBody="Round 1:\nRound 2:\nRound 12:"),
             fight.NETFLIX: "Fury vs. Joshua<br>CURRENTLY LIVE ON NETFLIX: Deontay Wilder vs. Martin Bakole"}
    data = fight.coverage(NOW, pages.get)
    assert data["state"] == "waiting" and not data["rounds"] and not data["result"]


def test_scores_require_matching_pair_and_never_take_totals_or_undercard():
    def row(cells):
        return '<tr>' + ''.join(f'<td>{c}</td>' for c in cells) + '</tr>'
    table = '<table>' + row(["Round", *range(1, 13), "Total"]) + row(
        ["Fury", 10, 8, 11] + ["<br>"] * 9 + [18]) + row(
        ["Joshua", 9, 10, 9] + [""] * 9 + [19]) + '</table>'
    assert fight.scorecard(table) == {1: (9, 10), 2: (10, 8)}
    assert not fight.scorecard(table.replace('Fury', 'Wilder'))
    assert fight.parse_cbs(blog("Anthony Joshua vs. Tyson Fury -- Round 2: 10-8 Joshua (19-18)",
                               "Fury vs. Joshua -- Round 13: 10-9 Fury"))[0] == {2: (10, 8)}


def test_secondary_coverage_never_invents_points():
    mma = article(url=fight.MMA, articleBody="Round 1: Joshua opens up with a jab. Fury steps back.\nRound 2:")
    data = fight.coverage(NOW, lambda url: mma if url == fight.MMA else "")
    assert data["rounds"] == [{"number": 1, "joshua": None, "fury": None, "source": "mma"}]
    assert not data["scorecard_available"]
    assert fight.parse_netflix("CURRENTLY LIVE ON NETFLIX: <i>Tyson Fury</i> vs. Anthony Joshua")[0]


def test_shared_cache_outage_final_and_no_assumed_winner():
    calls = []
    def fetch(url):
        calls.append(url)
        return blog("Tyson Fury vs. Anthony Joshua -- Round 1: 10-9 Fury") if url == fight.CBS else ""
    first = fight.coverage(NOW, fetch)
    assert first["state"] == "reported" and first["rounds"][0]["joshua"] == 9
    assert fight.coverage(NOW, fetch) == first and len(calls) == 3
    fight._cache["until"] = 0
    data = fight.coverage(NOW, lambda url: "")
    assert data["state"] == "unavailable" and data["rounds"] == first["rounds"]
    assert not data["result"]
    fight._cache["until"] = 0
    final = fight.coverage(NOW, lambda url: "Anthony Joshua defeated Tyson Fury by TKO" if url == fight.NETFLIX else "")
    assert final["result"] == {"winner": "Joshua", "method": "tko"}
    assert final["result_source"] == "netflix"
    fight._cache["until"] = 0
    assert fight.coverage(NOW, lambda url: "")["state"] == "final"
