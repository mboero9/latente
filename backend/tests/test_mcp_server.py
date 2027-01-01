"""Public MCP server: stateless JSON-RPC over POST /mcp, read-only tools."""
import json
from datetime import date, datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import mcp_server
from app.main import app

ROOT = Path(__file__).resolve().parents[2]
HEADERS = {"accept": "application/json, text/event-stream"}


@pytest.fixture
def client():
    with TestClient(app) as c:  # lifespan seeds the demo data
        yield c


def rpc(client, method, params=None, msg_id=1):
    body = {"jsonrpc": "2.0", "id": msg_id, "method": method, "params": params or {}}
    response = client.post("/mcp", json=body, headers=HEADERS)
    assert response.status_code == 200
    return response.json()


def call(client, name, arguments=None):
    result = rpc(client, "tools/call", {"name": name, "arguments": arguments or {}})["result"]
    payload = json.loads(result["content"][0]["text"]) if not result["isError"] else None
    return result, payload


def test_initialize_negotiates_protocol_and_describes_server(client):
    reply = rpc(client, "initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                                        "clientInfo": {"name": "test", "version": "1"}})
    result = reply["result"]
    assert result["protocolVersion"] == "2025-06-18"
    assert result["capabilities"] == {"tools": {"listChanged": False}}
    assert result["serverInfo"]["name"] == "latente"
    assert "latente.ar" in result["instructions"]
    unknown = rpc(client, "initialize", {"protocolVersion": "1999-01-01"})["result"]
    assert unknown["protocolVersion"] == mcp_server.SUPPORTED_VERSIONS[0]


def test_transport_rules(client):
    note = client.post("/mcp", json={"jsonrpc": "2.0", "method": "notifications/initialized"})
    assert note.status_code == 202 and note.content == b""
    assert client.get("/mcp").status_code == 405
    assert client.delete("/mcp").status_code == 405
    bad = client.post("/mcp", content=b"{not json", headers={"content-type": "application/json"})
    assert bad.status_code == 400 and bad.json()["error"]["code"] == -32700
    assert rpc(client, "ping")["result"] == {}
    assert rpc(client, "nope")["error"]["code"] == -32601
    assert rpc(client, "tools/call", {"name": "drop_tables"})["error"]["code"] == -32602
    batch = client.post("/mcp", json=[
        {"jsonrpc": "2.0", "id": 1, "method": "ping"},
        {"jsonrpc": "2.0", "method": "notifications/initialized"},
    ])
    assert batch.json() == [{"jsonrpc": "2.0", "id": 1, "result": {}}]
    assert client.post("/mcp", json={"jsonrpc": "2.0", "id": 3, "method": "ping"}).headers[
        "cache-control"] == "no-store"


def test_every_tool_is_listed_read_only(client):
    tools = rpc(client, "tools/list")["result"]["tools"]
    assert [t["name"] for t in tools] == list(mcp_server.HANDLERS)
    for tool in tools:
        assert tool["description"] and tool["inputSchema"]["type"] == "object"
        assert tool["annotations"]["readOnlyHint"] is True
        assert tool["annotations"]["destructiveHint"] is False


def test_matches_standings_scorers_and_details(client):
    _, comps = call(client, "search_competitions", {"query": "liga profesional"})
    assert comps["competitions"][0]["id"] == 128
    _, day = call(client, "matches", {"league_id": 128})
    assert day["matches"] and day["timezone"] == "America/Argentina/Buenos_Aires"
    first = day["matches"][0]
    assert first["url"] == f"https://latente.ar/match/{first['id']}"
    assert first["kickoff"].endswith("-03:00")
    assert first["competition"]["id"] == 128

    _, live = call(client, "matches", {"live_only": True})
    assert live["date"] is None and all(m["status"] in ("1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT")
                                        for m in live["matches"])

    _, table = call(client, "standings", {"league_id": 128})
    rows = table["groups"][0]["table"]
    assert rows[0]["rank"] == 1 and {"team", "points", "played", "goals"} <= rows[0].keys()

    _, scorers = call(client, "top_scorers", {"league_id": 128, "limit": 3})
    # seed_demo uses the calendar year of the match day in Buenos Aires.
    assert len(scorers["players"]) == 3
    assert scorers["season"] == date.fromisoformat(day["date"]).year
    assert scorers["season"] == comps["competitions"][0]["season"]
    assert scorers["players"][0]["goals"] >= scorers["players"][1]["goals"]

    _, details = call(client, "match_details", {"match_id": first["id"]})
    assert details["match"]["id"] == first["id"]
    assert {"events", "statistics", "lineups"} <= details.keys()


def test_teams_and_their_matches(client):
    _, found = call(client, "search_teams", {"query": "boca"})
    boca = found["teams"][0]
    assert boca["name"] == "Boca Juniors" and boca["competitions"][0]["id"] == 128
    _, games = call(client, "team_matches", {"team_id": boca["id"]})
    assert games["team"]["url"].endswith(f"/team/{boca['id']}")
    for match in games["recent"] + games["upcoming"]:
        assert boca["id"] in (match["home"]["id"], match["away"]["id"])


def test_errors_are_tool_results_not_crashes(client):
    for name, args in (("standings", {"league_id": 999999}),
                       ("matches", {"date": "13/12/2026"}),
                       ("matches", {"timezone": "Mars/Base"}),
                       ("search_teams", {"query": "b"}),
                       ("match_details", {}),
                       ("other_sports_scores", {"sport": "curling"})):
        result, _ = call(client, name, args)
        assert result["isError"] is True
        assert result["content"][0]["text"].startswith("Error:")


def test_us_sports_return_the_requested_day_or_nearest(client, monkeypatch):
    from app import espn_scores
    games = [
        {"id": "1", "date": "2026-12-12T00:30Z", "home": "Lakers", "away": "Celtics",
         "home_score": 101, "away_score": 99, "status": "Final", "completed": True},
        {"id": "2", "date": "2026-12-15T00:30Z", "home": "Knicks", "away": "Bulls",
         "status": "Scheduled", "completed": False},
    ]
    monkeypatch.setattr(espn_scores, "us_scoreboard", lambda sport, day=None: {
        "available": True, "games": games, "sport": sport, "provider": "ESPN"})
    _, exact = call(client, "other_sports_scores", {"sport": "nba", "date": "2026-12-11"})
    assert [g["home"] for g in exact["games"]] == ["Lakers"]  # 21:30 in Buenos Aires
    _, off = call(client, "other_sports_scores", {"sport": "nba", "date": "2026-12-13"})
    assert off["games"] == []
    assert off["previous_game_day"]["date"] == "2026-12-11"
    assert off["next_game_day"]["games"][0]["home"] == "Knicks"


def test_snapshot_sports_read_postgres_only(client):
    from app.db import session_scope
    from app.models import SportSnapshot
    with session_scope() as s:
        s.add(SportSnapshot(sport="rugby", dataset="games", ref="2026-12-13",
                            data=[{"id": 7, "home": "Pumas", "away": "All Blacks",
                                   "home_score": 28, "away_score": 25, "status": "Finished"}],
                            source_count=1, note=None, updated_at=datetime.now(timezone.utc)))
    _, rugby = call(client, "other_sports_scores", {"sport": "rugby", "date": "2026-12-13"})
    assert rugby["games"][0]["home"] == "Pumas" and rugby["total"] == 1


def test_news_headlines_keep_source_links(client, monkeypatch):
    from app import activity_news
    monkeypatch.setattr(activity_news, "_activity_snapshot", lambda sport, bucket, country: {
        "items": [{"title": "Final en Madrid", "source": "Olé", "sport": "futbol",
                   "source_url": "https://www.ole.com.ar/nota", "published_at": "2026-12-13T12:00:00+00:00"}]})
    _, news = call(client, "sports_news", {"sport": "futbol"})
    assert news["headlines"][0]["url"] == "https://www.ole.com.ar/nota"


def test_nginx_routes_mcp_with_its_own_limits():
    railway = (ROOT / "deploy/railway/nginx.conf.template").read_text(encoding="utf-8")
    assert '"POST:/mcp" 0;' in railway
    for name in ("deploy/railway/nginx.conf.template", "deploy/nginx/nginx.conf"):
        conf = (ROOT / name).read_text(encoding="utf-8")
        block = conf.split("location = /mcp {", 1)[1].split("\n    }", 1)[0]
        assert "limit_except GET POST { deny all; }" in block
        assert "proxy_cache" not in block  # JSON-RPC answers are never shared
        assert "limit_req zone=latente_mcp_ratelimit" in block
        assert "client_max_body_size" in block
        assert "/.well-known/oauth" in conf
