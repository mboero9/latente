"""Country and sport isolation in the public news rail."""
from datetime import datetime, timezone
from pathlib import Path

from starlette.requests import Request
from app import activity_news as news


def request_with(**headers):
    return Request({"type": "http", "method": "GET", "path": "/api/news/activity/all",
                    "headers": [(key.lower().replace("_", "-").encode(), value.encode())
                                for key, value in headers.items()]})


def story(sport, title, source="BBC Sport", published="2026-11-19T12:00:00+00:00"):
    return {"sport": sport, "title": title, "summary": "Última hora deportiva",
            "source": source, "source_url": "https://www.bbc.com/sport/football/article/example",
            "published_at": published, "verified": True}


def test_cloudflare_country_overrides_browser_and_untrusted_fallback():
    assert news._country_code(request_with(cf_ipcountry="AR", accept_language="en-US"), "BR") == "AR"
    assert news._country_code(request_with(cf_ipcountry="XX", accept_language="en-US"), None) == "US"
    assert news._country_code(request_with(accept_language="es-AR,es;q=0.8"), None) == "AR"
    assert news._country_code(request_with(), "BR") == "BR"
    assert news._country_code(request_with(), "bad") == "ZZ"


def test_important_country_sports_are_prioritized():
    assert news._sport_order("AR")[:4] == ("futbol", "rugby", "hockey", "nba")
    assert news._sport_order("US")[:4] == ("nba", "nfl", "nhl", "mlb")
    assert news._sport_order("IN")[0] == "cricket"
    assert news._sport_order("BR")[0] == "futbol"


def test_local_topics_get_priority_inside_the_correct_sport():
    assert news._story_relevance(story("futbol", "Boca y River se preparan"), "AR") == 2
    assert news._story_relevance(story("rugby", "Los Pumas anuncian equipo"), "AR") == 2
    assert news._story_relevance(story("hockey", "Las Leonas ganaron"), "AR") == 2
    assert news._story_relevance(story("futbol", "Flamengo y Palmeiras disputan Brasileirão"), "BR") == 2
    assert news._story_relevance(story("cricket", "India wins IPL final"), "IN") == 2
    assert news._story_relevance(story("futbol", "Champions League final"), "IN") == 0


def test_all_news_selects_local_sports_not_a_fixed_worldwide_mix(monkeypatch):
    calls = []
    def fake_news(sport, limit, lookback_hours=36, country="ZZ"):
        calls.append((sport, country))
        return [story(sport, sport)]
    monkeypatch.setattr(news, "_sport_news", fake_news)
    news._activity_snapshot.cache_clear()
    argentina = news._activity_snapshot("all", 123456, "AR")
    news._activity_snapshot.cache_clear()
    india = news._activity_snapshot("all", 123457, "IN")
    assert argentina["country"] == "AR"
    assert [item["sport"] for item in argentina["items"]][:4] == ["futbol", "rugby", "hockey", "nba"]
    assert india["items"][0]["sport"] == "cricket"
    assert all(country in {"AR", "IN"} for _, country in calls)
    news._activity_snapshot.cache_clear()


def test_frontend_never_shows_unrelated_sport_news():
    source = (Path(__file__).resolve().parents[2] / "frontend/src/latente-news.tsx").read_text()
    assert "const cards=spread;" in source
    assert "categoryItems.filter(a=>matchSport(a,scope))" in source
    assert "const related=" not in source
    assert "/api/visitor/country" in source
    assert "visitorCountry" in source
