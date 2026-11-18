"""Deterministic newsletter scheduling and preference regressions."""
from datetime import datetime, timezone
from types import SimpleNamespace
from zoneinfo import ZoneInfo

from app.newsletter_digest import chosen_sports, compose_digest, due_slot

AR = ZoneInfo("America/Argentina/Buenos_Aires")


def local(year, month, day, hour, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=AR).astimezone(timezone.utc)


def subscriber(**kwargs):
    values = dict(
        first_name="María", email="example@example.invalid",
        sports=["futbol"], send_news=True, send_results=True,
        favorite_team=None, country=None, frequency="daily",
    )
    values.update(kwargs)
    return SimpleNamespace(**values)


def test_daily_once_at_8_buenos_aires():
    before = due_slot("daily", local(2026, 11, 18, 7, 59))
    after = due_slot("daily", local(2026, 11, 18, 8, 0))
    assert before[0] == "daily:20261117T08"
    assert after[0] == "daily:20261118T08"
    assert after[2].total_seconds() == 86400


def test_twice_daily_at_8_and_20_no_duplicate_no_overnight_gap():
    assert due_slot("twice_daily", local(2026, 11, 18, 7))[0] == "twice_daily:20261117T20"
    assert due_slot("twice_daily", local(2026, 11, 18, 8))[0] == "twice_daily:20261118T08"
    assert due_slot("twice_daily", local(2026, 11, 18, 19, 59))[0] == "twice_daily:20261118T08"
    assert due_slot("twice_daily", local(2026, 11, 18, 20))[0] == "twice_daily:20261118T20"


def test_weekly_only_monday_8():
    assert due_slot("weekly", local(2026, 11, 18, 14))[0] == "weekly:20261116T08"
    assert due_slot("weekly", local(2026, 11, 23, 7, 59))[0] == "weekly:20261116T08"
    assert due_slot("weekly", local(2026, 11, 23, 8))[0] == "weekly:20261123T08"


def test_explicit_sports_never_leak_other_sports():
    sub = subscriber(sports=["futbol"])
    headlines = {
        "futbol": [{"title": "Resultados y fichajes oficiales", "source_url": "https://example.org/football/1", "source": "Ejemplo"}],
        "nba": [{"title": "NO NBA", "source_url": "https://example.org/nba/1", "source": "Ejemplo"}],
    }
    payload = compose_digest(sub, "daily:20261118T08", local(2026, 11, 18, 8),
                             due_slot("daily", local(2026, 11, 18, 8))[2],
                             headlines, {"futbol": []})
    assert payload and "Resultados y fichajes oficiales" in payload["text"]
    assert "NO NBA" not in payload["text"]


def test_news_only_and_scores_only_respect_checkbox():
    now = local(2026, 11, 18, 8)
    news = {"futbol": [{"title": "Artículo verificado", "source_url": "https://example.org/futbol/1", "source": "Fuente"}]}
    scores = {"futbol": [{"title": "Boca 1 – 0 River", "url": "https://latente.ar/#/match/123"}]}
    only_news = compose_digest(subscriber(send_results=False), "daily:test", now,
                                due_slot("daily", now)[2], news, scores)
    only_scores = compose_digest(subscriber(send_news=False), "daily:test", now,
                                  due_slot("daily", now)[2], news, scores)
    assert "Boca 1" not in only_news["text"]
    assert "Artículo verificado" not in only_scores["text"]


def test_no_verified_content_never_sends_made_up_news():
    assert compose_digest(subscriber(), "daily:test", local(2026, 11, 18, 8),
                          due_slot("daily", local(2026, 11, 18, 8))[2], {}, {}) is None


def test_all_sports_expands_and_tennis_maps_only_to_tennis_news():
    assert "futbol" in chosen_sports(subscriber(sports=["all"]))
    assert "tennis" in chosen_sports(subscriber(sports=["all"]))
    assert chosen_sports(subscriber(sports=["nba", "f1", "nba"])) == ["nba", "f1"]
