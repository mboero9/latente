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


def test_signed_unsubscribe_link_and_one_click_headers(monkeypatch):
    from app.subscriptions import unsubscribe_url, verify_unsubscribe_token
    monkeypatch.setenv("SUBSCRIPTION_UNSUB_SECRET", "A" * 64)
    sub = subscriber(id=123)
    link = unsubscribe_url(sub.id, sub.email)
    assert link and link.startswith("https://latente.ar/api/subscriptions/unsubscribe?token=123.")
    token = link.split("token=", 1)[1]
    assert verify_unsubscribe_token(token, sub)
    assert not verify_unsubscribe_token(token.replace("123.", "124.", 1), sub)

    news = {"futbol": [{
        "title": "Actualidad del torneo",
        "source_url": "https://example.org/news/1",
        "source": "Fuente",
    }]}
    payload = compose_digest(sub, "daily:test", local(2026, 11, 18, 8),
                             due_slot("daily", local(2026, 11, 18, 8))[2], news, {})
    assert payload["headers"]["List-Unsubscribe"] == "<" + link + ">"
    assert payload["headers"]["List-Unsubscribe-Post"] == "List-Unsubscribe=One-Click"
    assert "Dar de baja" in payload["html"]
    assert link in payload["text"]


def test_all_sports_news_budget_never_queries_21_simultaneous_feeds(monkeypatch):
    from app import activity_news
    from app.newsletter_digest import news_by_sport
    from app.subscriptions import SPORTS

    visited = []
    def snapshot(sport, bucket):
        visited.append(sport)
        return {"items": [{"verified": True, "title": "Deporte verificado",
                           "source_url": "https://example.org/news",
                           "published_at": "2026-11-18T12:00:00+00:00"}]}

    monkeypatch.setattr(activity_news, "_activity_snapshot", snapshot)
    sports = sorted(SPORTS - {"all"})
    output = news_by_sport(sports)
    assert 0 < len(visited) <= 6
    assert len(output) == len(visited)
    assert set(visited).issubset(set(sports) | {"tenis"})
    assert "futbol" in visited
    assert "nba" in visited


def test_email_news_carries_summary_source_and_date_but_never_a_publisher_photo():
    now = local(2026, 11, 18, 16)
    sub = subscriber(sports=["futbol"], frequency="daily")
    item = {
        "title": "La selección argentina juega el próximo encuentro",
        "summary": "El entrenador confirmó la convocatoria para el próximo partido oficial.",
        "source": "Olé", "verified": True, "photo_verified": True,
        "source_image": "https://www.ole.com.ar/images/2026/11/18/foto.jpg",
        "source_url": "https://www.ole.com.ar/futbol-internacional/seleccion-argentina-convocatoria.html",
        "published_at": "2026-11-18T14:20:00+00:00",
    }
    payload = compose_digest(sub, "daily:test", now, due_slot("daily", now)[2],
                             {"futbol": [item]}, {"futbol": []})
    assert payload is not None
    html = payload["html"]
    assert "La selección argentina" in html
    assert "El entrenador confirmó la convocatoria" in html
    assert "Olé" in html
    assert "Leer noticia" in html
    assert "Resumen diario" in html
    assert "16:00" in html and "16:00" in payload["text"]
    # The only image is Latente's own logo.
    assert html.count("<img ") == html.count('<img src="https://latente.ar/latente-logo-3d.png"') >= 1
    assert "/api/news/thumb" not in html and "images/2026" not in html


def test_the_api_no_longer_serves_publisher_photos():
    from fastapi.testclient import TestClient
    from app.main import app
    client = TestClient(app)
    query = {"url": "https://www.ole.com.ar/futbol-internacional/seleccion-argentina.html", "title": "La selección juega"}
    for path in ("/api/news/thumb", "/api/news/photo"):
        assert client.get(path, params=query).status_code == 404


def test_daily_12hour_and_weekly_select_only_correct_news_windows():
    now = local(2026, 11, 18, 20)
    stories = [
        {"title": "Esta tarde", "source_url": "https://example.org/news/a",
         "source": "Fuente", "published_at": "2026-11-18T19:00:00+00:00"},
        {"title": "Ayer", "source_url": "https://example.org/news/b",
         "source": "Fuente", "published_at": "2026-11-17T14:00:00+00:00"},
        {"title": "Hace cinco días", "source_url": "https://example.org/news/c",
         "source": "Fuente", "published_at": "2026-11-13T15:00:00+00:00"},
        {"title": "Hace diez días", "source_url": "https://example.org/news/d",
         "source": "Fuente", "published_at": "2026-11-08T15:00:00+00:00"},
    ]
    cases = [
        ("twice_daily", 1, ("Esta tarde",), ("Ayer", "Hace cinco días", "Hace diez días")),
        ("daily", 1, ("Esta tarde",), ("Ayer", "Hace cinco días", "Hace diez días")),
        ("weekly", 3, ("Esta tarde", "Ayer", "Hace cinco días"), ("Hace diez días",)),
    ]
    for frequency, count, include, exclude in cases:
        sub = subscriber(frequency=frequency)
        payload = compose_digest(sub, "test:" + frequency, now,
                                 due_slot(frequency, now)[2],
                                 {"futbol": stories}, {})
        assert payload is not None
        assert "Resumen " in payload["subject"]
        for item in include:
            assert item in payload["text"]
        for item in exclude:
            assert item not in payload["text"]


def test_weekly_news_discovery_uses_168h_without_loosening_live_site(monkeypatch):
    from app import activity_news
    from app.newsletter_digest import news_by_sport
    calls = []
    def weekly(sport, limit, lookback_hours=36):
        calls.append((sport, limit, lookback_hours))
        return [{
            "title": "Reporte semanal",
            "source_url": "https://www.ole.com.ar/deporte/articulo-semanal.html",
            "published_at": "2026-11-17T12:00:00+00:00",
            "verified": True, "photo_verified": True,
        }]
    monkeypatch.setattr(activity_news, "_sport_news", weekly)
    out = news_by_sport(["futbol"], window=__import__("datetime").timedelta(days=7))
    assert out["futbol"][0]["title"] == "Reporte semanal"
    assert calls == [("futbol", 5, 168)]


def test_multisport_completed_events_are_timestamp_filtered():
    from datetime import timedelta
    from app.newsletter_digest import _event_in_period
    now = local(2026, 11, 18, 20)
    assert _event_in_period("2026-11-18T10:00:00-03:00", now, timedelta(hours=12))
    assert not _event_in_period("2026-11-18T06:00:00-03:00", now, timedelta(hours=12))
    assert _event_in_period("2026-11-15T09:00:00-03:00", now, timedelta(days=7))
    assert not _event_in_period("2026-11-09T09:00:00-03:00", now, timedelta(days=7))
    assert not _event_in_period("2026-11-18", now, timedelta(hours=12))
