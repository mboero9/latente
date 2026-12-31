import asyncio
from datetime import datetime, timezone
from unittest.mock import patch

import httpx

from app import live_sports as live

NOW = datetime(2026, 12, 19, 14, tzinfo=timezone.utc)


def page(sport, league, phase="2nd Quarter", score="0-1", state="live"):
    return f"""<h2>{live.SPORTS[sport][1]} » Today » LIVE</h2>
    <div id="score-data"><h4>{league} <a href="/standings/">Standings</a></h4>
    <span class="{state}">{phase}</span>Team A - Team B
    <a href="/match/a1B2c3D4/?s=2" class="{state}">{score}</a><br /></div>"""


def test_field_hockey_and_boxing_have_separate_sources_and_score_rules():
    assert live.SPORTS["hockey"][0] == "field-hockey"
    hockey = page("hockey", "WORLD: FIH Pro League")
    row, = live.parse_live("hockey", hockey, NOW)
    assert (row["home_score"], row["away_score"], row["status_detail"]) == (0, 1, "Cuarto 2")
    assert row["observed_at"] == NOW.isoformat() and "date" not in row
    boxing = page("boxing", "HEAVYWEIGHT", "Round 5", "5-5")
    bout, = live.parse_live("boxing", boxing, NOW)
    assert bout["status_detail"] == "Round 5"
    assert bout["home_score"] is None and bout["away_score"] is None


def test_only_the_requested_sport_and_active_games():
    for sport, league in (("nfl", "USA: NCAA - Bowl"), ("mlb", "CUBA: Serie Nacional")):
        assert not live.parse_live(sport, page(sport, league), NOW)
        assert live.parse_live(sport, page(sport, "USA: " + sport.upper()), NOW)
    for state in ("fin", "sched"):
        assert not live.parse_live("boxing", page("boxing", "World", state=state), NOW)
    assert not live.parse_live("tennis", page("tennis", "ATP", "Suspended"), NOW)
    assert not live.parse_live("rugby", page("rugby", "FRANCE: Top 14", "FT"), NOW)
    rugby, = live.parse_live("rugby", page("rugby", "FRANCE: Top 14", "62'", "21-10"), NOW)
    assert rugby["status_detail"] == "62'" and rugby["home_score"] == 21
    for bad in (page("boxing", "World"), page("hockey", "World").replace("LIVE", "Finished")):
        try:
            live.parse_live("hockey", bad, NOW)
        except ValueError:
            continue
        raise AssertionError("Wrong feed accepted")


def test_concurrent_visitors_share_cache_and_a_failed_source_is_isolated():
    calls = []

    async def get(self, url):
        calls.append(url)
        sport = next(k for k, (path, _) in live.SPORTS.items() if f"/{path}/" in url)
        return httpx.Response(429 if sport == "boxing" else 200,
                              headers={"Age": "900" if sport == "rugby" else "0"},
                              text=page(sport, "World"), request=httpx.Request("GET", url))

    async def visit():
        with patch.object(live, "_CACHE", {}), patch.object(live, "_LOCK", asyncio.Lock()), \
                patch.object(httpx.AsyncClient, "get", get):
            a, b = await asyncio.gather(live.live_sports(), live.live_sports())
            assert a == b and len(calls) == len(live.SPORTS)
            assert not a["boxing"]["available"] and not a["rugby"]["available"]
            assert a["hockey"]["games"] and a["tennis"]["games"]

    asyncio.run(visit())


def test_nba_backup_requires_live_score_and_exact_competition():
    def games(league="USA: NBA", **kw):
        return live.parse_live("nba", page("nba", league, **kw), NOW)

    game, = games(score="72-65")
    assert game["home_score"] == 72 and game["away_score"] == 65
    assert game["status_detail"] == "Cuarto 2"
    assert game["observed_at"] == NOW.isoformat() and "date" not in game
    assert games(phase="Half Time")[0]["status_detail"] == "Descanso"
    assert games(phase="Overtime")[0]["status_detail"] == "Prórroga"
    for league in ("USA: NBA G League", "USA: WNBA", "USA: NBA - Summer League", "USA: NCAA"):
        assert not games(league)
    assert not games(phase="Final")
    assert not games(phase="19:00")
    assert not games(score="-")
    assert not games(state="finished")
