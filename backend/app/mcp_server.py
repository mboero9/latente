"""Servidor MCP público de Latente (latente.ar/mcp).

Transporte Streamable HTTP sin estado y con respuestas JSON: cada POST lleva
un mensaje JSON-RPC y recibe su respuesta en el mismo cuerpo. GET responde 405,
como permite el protocolo, porque no hay flujo SSE.

Todas las herramientas son de solo lectura y reutilizan las mismas lecturas de
PostgreSQL que la web. Ninguna dispara consultas a API-Football por cada
llamada, así que conectar asistentes de IA no consume la cuota paga.
"""

from __future__ import annotations

import json
import logging
import time
import unicodedata
from datetime import date, datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse, Response
from sqlalchemy import func, select

log = logging.getLogger(__name__)
router = APIRouter()

SITE = "https://latente.ar"
SERVER_INFO = {
    "name": "latente",
    "title": "Latente",
    "version": "1.0.0",
    "websiteUrl": SITE,
}
SUPPORTED_VERSIONS = ("2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05")
DEFAULT_TZ = "America/Argentina/Buenos_Aires"
PAGE_SIZE = 40

INSTRUCTIONS = (
    "Latente (latente.ar) centralizes live sports data: football fixtures, live "
    "scores, match events and statistics, standings, top scorers and assists for "
    "the competitions Latente tracks (Argentina first, plus the main leagues and "
    "cups of Europe and the Americas), scores for NBA, WNBA, NFL, NHL, MLB, ATP "
    "tennis and other sports, Argentine relegation averages and sports headlines. "
    "Football data comes from API-Football; US sports from ESPN. Workflow: use "
    "search_competitions or search_teams to get IDs, then call the other tools. "
    "Times default to Buenos Aires (America/Argentina/Buenos_Aires). Labels may be "
    "in Spanish; answer in the user's language and include the latente.ar link "
    "of each match, team or competition you mention."
)

STATUS_LEGEND = (
    "Status codes: NS not started, TBD time to be defined, 1H first half, HT "
    "half time, 2H second half, ET extra time, BT break, P penalties, FT full "
    "time, AET after extra time, PEN after penalties, PST postponed, CANC "
    "cancelled, ABD abandoned, SUSP suspended."
)

ESPN_SPORTS = ("nba", "wnba", "nfl", "nhl", "mlb", "tennis")
SNAPSHOT_SPORTS = ("rugby", "volleyball", "handball", "basketball", "afl", "mma", "f1")
NEWS_SPORTS = ("all", "futbol", "nba", "rugby", "tenis", "nfl", "nhl", "f1", "mlb")

READ_ONLY = {
    "readOnlyHint": True,
    "destructiveHint": False,
    "idempotentHint": True,
    "openWorldHint": False,
}

TOOLS = [
    {
        "name": "search_competitions",
        "title": "Search football competitions",
        "description": (
            "Find the football leagues and cups Latente tracks, with their IDs. "
            "Filter by name and/or country (accents and case are ignored), e.g. "
            "query='libertadores', country='Argentina' or query='premier'. "
            "Use the returned id as league_id in matches, standings and top_scorers."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "maxLength": 80,
                          "description": "Part of the competition name. Empty lists all."},
                "country": {"type": "string", "maxLength": 60,
                            "description": "Country or region, e.g. Argentina, England, World."},
            },
            "additionalProperties": False,
        },
        "annotations": {"title": "Search competitions", **READ_ONLY},
    },
    {
        "name": "matches",
        "title": "Football matches by date or live",
        "description": (
            "Football fixtures and results for one day, ordered by importance "
            "(Argentina and the main cups and leagues first), or every match in "
            "play right now with live_only=true. Optional league_id narrows to one "
            "competition. Results are paged (40 per page). " + STATUS_LEGEND
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "date": {"type": "string", "format": "date",
                         "description": "Day as YYYY-MM-DD in the chosen timezone. Defaults to today."},
                "league_id": {"type": "integer", "minimum": 1,
                              "description": "Competition id from search_competitions."},
                "live_only": {"type": "boolean", "default": False,
                              "description": "Only matches in play right now (ignores date)."},
                "timezone": {"type": "string", "default": DEFAULT_TZ,
                             "description": "IANA timezone for the day and kickoff times."},
                "page": {"type": "integer", "minimum": 1, "default": 1},
            },
            "additionalProperties": False,
        },
        "annotations": {"title": "Matches", **READ_ONLY},
    },
    {
        "name": "match_details",
        "title": "Football match details",
        "description": (
            "Everything Latente has stored for one football match: score, status, "
            "goals, cards and substitutions, team statistics (possession, shots, "
            "corners...), lineups and the best-rated player. Use a match id from "
            "matches or team_matches."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "match_id": {"type": "integer", "minimum": 1},
                "timezone": {"type": "string", "default": DEFAULT_TZ},
            },
            "required": ["match_id"],
            "additionalProperties": False,
        },
        "annotations": {"title": "Match details", **READ_ONLY},
    },
    {
        "name": "standings",
        "title": "League table",
        "description": (
            "Standings of a football competition (by group or zone when it has "
            "them): position, points, played, won, drawn, lost, goals and recent "
            "form. Defaults to the current season. When the provider has no table, "
            "a provisional table built from imported results is returned and marked."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "league_id": {"type": "integer", "minimum": 1},
                "season": {"type": "integer", "minimum": 1900, "maximum": 2200,
                           "description": "Season start year, e.g. 2026. Defaults to current."},
            },
            "required": ["league_id"],
            "additionalProperties": False,
        },
        "annotations": {"title": "Standings", **READ_ONLY},
    },
    {
        "name": "top_scorers",
        "title": "Top scorers or assists",
        "description": (
            "Top scorers (ranking='goals') or top assist providers "
            "(ranking='assists') of a football competition for a season."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "league_id": {"type": "integer", "minimum": 1},
                "season": {"type": "integer", "minimum": 1900, "maximum": 2200},
                "ranking": {"type": "string", "enum": ["goals", "assists"], "default": "goals"},
                "limit": {"type": "integer", "minimum": 1, "maximum": 50, "default": 20},
            },
            "required": ["league_id"],
            "additionalProperties": False,
        },
        "annotations": {"title": "Top scorers", **READ_ONLY},
    },
    {
        "name": "search_teams",
        "title": "Search football teams",
        "description": (
            "Find football clubs and national teams by name, e.g. 'Boca', "
            "'River Plate', 'Real Madrid', 'Argentina'. Returns team ids and the "
            "competitions each team plays. Use the id with team_matches."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "minLength": 2, "maxLength": 80},
            },
            "required": ["query"],
            "additionalProperties": False,
        },
        "annotations": {"title": "Search teams", **READ_ONLY},
    },
    {
        "name": "team_matches",
        "title": "A team's recent and upcoming matches",
        "description": (
            "The latest results and next fixtures of one football team across all "
            "the competitions Latente tracks. Use a team id from search_teams."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "team_id": {"type": "integer", "minimum": 1},
                "timezone": {"type": "string", "default": DEFAULT_TZ},
            },
            "required": ["team_id"],
            "additionalProperties": False,
        },
        "annotations": {"title": "Team matches", **READ_ONLY},
    },
    {
        "name": "other_sports_scores",
        "title": "Scores for NBA, NFL, NHL, MLB, tennis and more",
        "description": (
            "Games and scores outside football. nba, wnba, nfl, nhl, mlb and "
            "tennis (ATP) return that day's games (ESPN data) and, on a day "
            "without games, the closest previous and next game days. rugby, volleyball, handball, basketball (non-NBA), "
            "afl, mma and f1 return the games stored for that exact day."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "sport": {"type": "string", "enum": [*ESPN_SPORTS, *SNAPSHOT_SPORTS]},
                "date": {"type": "string", "format": "date",
                         "description": "YYYY-MM-DD. Defaults to today."},
                "timezone": {"type": "string", "default": DEFAULT_TZ},
            },
            "required": ["sport"],
            "additionalProperties": False,
        },
        "annotations": {"title": "Other sports scores", **READ_ONLY},
    },
    {
        "name": "relegation_averages",
        "title": "Argentine Liga Profesional relegation averages",
        "description": (
            "Points-per-game averages of the Argentine Liga Profesional over the "
            "2024-2026 seasons, as Latente calculates them from imported results. "
            "Provisional: it does not decide relegations or replace the official "
            "LPF table."
        ),
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "annotations": {"title": "Relegation averages", **READ_ONLY},
    },
    {
        "name": "sports_news",
        "title": "Latest sports headlines",
        "description": (
            "Latest headlines Latente collects from sports media (Olé, ESPN, BBC "
            "Sport, Sky Sports, The Guardian...), each with its source and link. "
            "sport='all' mixes the main sports."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "sport": {"type": "string", "enum": list(NEWS_SPORTS), "default": "all"},
                "country": {"type": "string", "pattern": "^[A-Za-z]{2}$", "default": "AR",
                            "description": "Two-letter country code to localize the mix."},
            },
            "additionalProperties": False,
        },
        "annotations": {"title": "Sports news", **{**READ_ONLY, "openWorldHint": True}},
    },
]
TOOL_NAMES = {tool["name"] for tool in TOOLS}


class ToolError(Exception):
    """Error shown to the model as a tool result, not as a protocol error."""


# ---------------------------------------------------------------- helpers

def _fold(text: str | None) -> str:
    text = unicodedata.normalize("NFKD", text or "")
    return "".join(c for c in text if not unicodedata.combining(c)).casefold().strip()


def _zone(name: str | None) -> ZoneInfo:
    try:
        return ZoneInfo(name or DEFAULT_TZ)
    except (ZoneInfoNotFoundError, ValueError):
        raise ToolError(f"Unknown timezone: {name}") from None


def _day(value: str | None, zone: ZoneInfo) -> date:
    if not value:
        return datetime.now(zone).date()
    try:
        return date.fromisoformat(value)
    except ValueError:
        raise ToolError("date must be YYYY-MM-DD") from None


def _local(value, zone: ZoneInfo):
    from .provider import aware
    if isinstance(value, str):
        try:
            value = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return value
    if not isinstance(value, datetime):
        return value
    return aware(value).astimezone(zone).isoformat(timespec="minutes")


def _int(args: dict, key: str, default=None, low=None, high=None):
    value = args.get(key, default)
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        raise ToolError(f"{key} must be an integer")
    try:
        number = int(value)
    except ValueError:
        raise ToolError(f"{key} must be an integer") from None
    if (low is not None and number < low) or (high is not None and number > high):
        raise ToolError(f"{key} is out of range")
    return number


def _team(team: dict | None) -> dict | None:
    if not team:
        return None
    return {"id": team.get("id"), "name": team.get("name"),
            "url": f"{SITE}/team/{team['id']}" if team.get("id") else None}


def _competition(league: dict | None) -> dict | None:
    if not league:
        return None
    return {"id": league.get("id"), "name": league.get("name"),
            "country": league.get("country"),
            "url": f"{SITE}/league/{league['id']}" if league.get("id") else None}


def _match(m: dict, zone: ZoneInfo) -> dict:
    home, away = m.get("home_goals"), m.get("away_goals")
    row = {
        "id": m.get("id"),
        "kickoff": _local(m.get("kickoff"), zone),
        "status": m.get("status"),
        "minute": m.get("elapsed"),
        "competition": _competition(m.get("league")),
        "round": m.get("round"),
        "home": _team(m.get("home")),
        "away": _team(m.get("away")),
        "score": f"{home}-{away}" if home is not None and away is not None else None,
        "venue": m.get("venue"),
        "url": f"{SITE}/match/{m.get('id')}",
    }
    penalties = (m.get("score") or {}).get("penalty") if isinstance(m.get("score"), dict) else None
    if isinstance(penalties, dict) and penalties.get("home") is not None:
        row["penalties"] = f"{penalties.get('home')}-{penalties.get('away')}"
    aggregate = m.get("aggregate")
    if aggregate:
        row["aggregate"] = aggregate
    if m.get("stale"):
        row["stale"] = True
    return {k: v for k, v in row.items() if v is not None}


def _meta(meta: dict | None) -> dict:
    meta = meta or {}
    keep = ("provider", "updated_at", "provisional", "coverage", "note",
            "recent_results_pending", "quality_issue")
    return {k: meta[k] for k in keep if meta.get(k) not in (None, "")}


def _call(fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except HTTPException as exc:
        raise ToolError(str(exc.detail)) from None


# ------------------------------------------------------------------ tools

def search_competitions(args: dict) -> dict:
    from . import main as api
    query, country = _fold(args.get("query")), _fold(args.get("country"))
    rows = _call(api.leagues)["data"]
    found = [r for r in rows
             if (not query or query in _fold(r.get("name")))
             and (not country or country in _fold(r.get("country")))]
    return {
        "total": len(found),
        "competitions": [{
            "id": r["id"], "name": r.get("name"), "country": r.get("country"),
            "type": r.get("kind"), "season": r.get("season"),
            "url": f"{SITE}/league/{r['id']}",
        } for r in found[:60]],
        **({"note": "Showing the first 60; narrow the search."} if len(found) > 60 else {}),
    }


def matches(args: dict) -> dict:
    from . import main as api
    zone = _zone(args.get("timezone"))
    day = _day(args.get("date"), zone)
    live = bool(args.get("live_only", False))
    page = _int(args, "page", 1, 1, 50)
    league_id = _int(args, "league_id", None, 1)
    result = _call(api.fixtures, day=day, tz=zone.key, league_id=league_id, live=live,
                   limit=PAGE_SIZE, offset=(page - 1) * PAGE_SIZE)
    total = result["meta"].get("total") or 0
    return {
        "date": None if live else day.isoformat(),
        "timezone": zone.key,
        "live_only": live,
        "total": total,
        "page": page,
        "has_more": page * PAGE_SIZE < total,
        "matches": [_match(m, zone) for m in result["data"]],
        "source": _meta(result["meta"]),
        "url": f"{SITE}/partidos-hoy/",
    }


def _events(events: list) -> list:
    out = []
    for e in events or []:
        if not isinstance(e, dict):
            continue
        t = e.get("time") or {}
        minute = t.get("elapsed")
        if t.get("extra"):
            minute = f"{minute}+{t['extra']}"
        out.append({k: v for k, v in {
            "minute": minute,
            "team": (e.get("team") or {}).get("name"),
            "type": e.get("type"),
            "detail": e.get("detail"),
            "player": (e.get("player") or {}).get("name"),
            "assist": (e.get("assist") or {}).get("name"),
        }.items() if v not in (None, "")})
    return out


def _lineups(lineups: list) -> list:
    out = []
    for side in lineups or []:
        if not isinstance(side, dict):
            continue
        def names(key):
            return [((p.get("player") or p) or {}).get("name") for p in side.get(key) or []
                    if isinstance(p, dict)]
        out.append({k: v for k, v in {
            "team": (side.get("team") or {}).get("name"),
            "formation": side.get("formation"),
            "coach": (side.get("coach") or {}).get("name"),
            "starting_xi": names("startXI"),
            "substitutes": names("substitutes"),
        }.items() if v})
    return out


def match_details(args: dict) -> dict:
    from . import main as api
    zone = _zone(args.get("timezone"))
    match_id = _int(args, "match_id", None, 1)
    if match_id is None:
        raise ToolError("match_id is required")
    fixture = _call(api.fixture, match_id)
    details = _call(api.fixture_details, match_id)["data"]
    stats = _call(api.fixture_statistics, match_id)["data"]
    best = details.get("best_rated_player")
    return {
        "match": _match(fixture["data"], zone),
        "events": _events(details.get("events")),
        "statistics": [{
            "team": (row.get("team") or {}).get("name"),
            "stats": {s.get("type"): s.get("value") for s in row.get("statistics") or []
                      if isinstance(s, dict) and s.get("type")},
        } for row in stats],
        "lineups": _lineups(details.get("lineups")),
        **({"best_rated_player": best} if best else {}),
        "source": _meta(fixture["meta"]),
    }


def standings(args: dict) -> dict:
    from . import main as api
    league_id = _int(args, "league_id", None, 1)
    if league_id is None:
        raise ToolError("league_id is required")
    season = _int(args, "season", None, 1900, 2200)
    result = _call(api.standings, league_id, season)
    groups: dict[str, list] = {}
    for r in result["data"]:
        team = r.get("team") or {}
        groups.setdefault(r.get("group") or "", []).append({k: v for k, v in {
            "rank": r.get("rank"),
            "team": team.get("name"),
            "team_id": team.get("id") or r.get("team_id"),
            "points": r.get("points"),
            "played": r.get("played"),
            "won": r.get("won"),
            "drawn": r.get("drawn"),
            "lost": r.get("lost"),
            "goals": f"{r.get('goals_for')}:{r.get('goals_against')}"
                     if r.get("goals_for") is not None else None,
            "goal_difference": r.get("difference"),
            "form": r.get("form"),
            "zone": r.get("description"),
        }.items() if v not in (None, "")})
    return {
        "league_id": league_id,
        "season": season or (result["data"][0].get("season") if result["data"] else None),
        "groups": [{"group": name or None, "table": rows} for name, rows in groups.items()],
        "source": _meta(result["meta"]),
        "url": f"{SITE}/league/{league_id}",
    }


def top_scorers(args: dict) -> dict:
    from . import main as api
    league_id = _int(args, "league_id", None, 1)
    if league_id is None:
        raise ToolError("league_id is required")
    season = _int(args, "season", None, 1900, 2200)
    limit = _int(args, "limit", 20, 1, 50)
    ranking = args.get("ranking") or "goals"
    if ranking not in ("goals", "assists"):
        raise ToolError("ranking must be goals or assists")
    if ranking == "assists":
        result = _call(api.top_assists, league_id, season)
        players = []
        for i, r in enumerate(result["data"][:limit], 1):
            if not isinstance(r, dict):
                continue
            team = r.get("team")
            players.append({k: v for k, v in {
                "rank": r.get("rank") or i,
                "player": r.get("name") or (r.get("player") or {}).get("name"),
                "team": team.get("name") if isinstance(team, dict) else team,
                "assists": r.get("assists"),
                "goals": r.get("goals"),
                "appearances": r.get("appearances"),
            }.items() if v is not None})
    else:
        result = _call(api.scorers, league_id, season)
        players = [{k: v for k, v in {
            "rank": r.get("rank"),
            "player": r.get("name"),
            "team": (r.get("team") or {}).get("name"),
            "goals": r.get("goals"),
            "assists": r.get("assists"),
            "penalties": r.get("penalties"),
            "appearances": r.get("appearances"),
        }.items() if v is not None} for r in result["data"][:limit]]
    rows = result["data"]
    if season is None and rows and isinstance(rows[0], dict):
        season = rows[0].get("season")
    return {"league_id": league_id, "season": season, "ranking": ranking,
            "players": players, "source": _meta(result["meta"]),
            "url": f"{SITE}/league/{league_id}"}


def search_teams(args: dict) -> dict:
    from .config import settings
    from .db import session_scope
    from .models import League, Membership, Team
    query = (args.get("query") or "").strip()
    if len(query) < 2:
        raise ToolError("query needs at least 2 characters")
    with session_scope() as s:
        name = func.lower(Team.name)
        if s.bind.dialect.name == "postgresql":
            name = func.translate(name, "áàäâãéèëêíìïîóòöôõúùüûñç", "aaaaaeeeeiiiiooooouuuunc")
        needle = _fold(query)
        rows = list(s.scalars(
            select(Team).where(Team.source == settings.mode,
                               name.contains(needle, autoescape=True))
            .order_by(func.length(Team.name), Team.name).limit(15)
        ))
        if not rows and needle != query.casefold():
            rows = list(s.scalars(
                select(Team).where(Team.source == settings.mode,
                                   Team.name.icontains(query, autoescape=True))
                .order_by(func.length(Team.name), Team.name).limit(15)
            ))
        ids = [t.id for t in rows]
        comps: dict[int, list] = {}
        if ids:
            pairs = s.execute(
                select(Membership.team_id, League.id, League.name, func.max(Membership.season))
                .join(League, (League.source == Membership.source) & (League.id == Membership.league_id))
                .where(Membership.source == settings.mode, Membership.team_id.in_(ids))
                .group_by(Membership.team_id, League.id, League.name)
            ).all()
            for team_id, league_id, league_name, season in pairs:
                if settings.mode == "api" and not settings.accepts_league(league_id):
                    continue
                comps.setdefault(team_id, []).append(
                    {"id": league_id, "name": league_name, "last_season": season})
        return {"teams": [{k: v for k, v in {
            "id": t.id, "name": t.name, "country": t.country,
            "stadium": t.venue, "city": t.city,
            "competitions": sorted(comps.get(t.id, []), key=lambda c: -(c["last_season"] or 0)),
            "url": f"{SITE}/team/{t.id}",
        }.items() if v not in (None, [])} for t in rows]}


def team_matches(args: dict) -> dict:
    from . import main as api
    zone = _zone(args.get("timezone"))
    team_id = _int(args, "team_id", None, 1)
    if team_id is None:
        raise ToolError("team_id is required")
    data = _call(api.team_detail, team_id)["data"]
    return {
        "team": _team(data),
        "country": data.get("country"),
        "recent": [_match(m, zone) for m in data.get("recent", [])],
        "upcoming": [_match(m, zone) for m in data.get("upcoming", [])],
    }


def _espn_game(g: dict, zone: ZoneInfo) -> dict:
    row = {
        "id": g.get("id"),
        "start": _local(g.get("date"), zone),
        "home": g.get("home"),
        "away": g.get("away"),
        "home_score": g.get("home_score"),
        "away_score": g.get("away_score"),
        "status": g.get("status"),
        "detail": g.get("status_detail"),
        "completed": g.get("completed"),
        "tournament": g.get("tournament"),
        "score_unit": g.get("score_unit"),
    }
    return {k: v for k, v in row.items() if v not in (None, "")}


def _snapshot_game(g: dict) -> dict:
    keep = ("id", "date", "league", "country", "home", "away", "home_score",
            "away_score", "status", "round", "venue", "circuit", "winner")
    return {k: g[k] for k in keep if g.get(k) not in (None, "")}


def _game_day(value, zone: ZoneInfo):
    from .provider import aware
    try:
        moment = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return aware(moment).astimezone(zone).date()


def other_sports_scores(args: dict) -> dict:
    sport = (args.get("sport") or "").lower()
    zone = _zone(args.get("timezone"))
    day = _day(args.get("date"), zone)
    if sport in ESPN_SPORTS:
        from . import main as api
        data = _call(api.reference_scoreboard, sport, day)["data"]
        by_day: dict[date, list] = {}
        for game in data.get("games") or []:
            game_day = _game_day(game.get("date"), zone)
            if game_day:
                by_day.setdefault(game_day, []).append(game)
        out = {"sport": sport, "provider": data.get("provider") or "ESPN",
               "date": day.isoformat(), "timezone": zone.key,
               "games": [_espn_game(g, zone) for g in by_day.get(day, [])[:80]]}
        if not out["games"]:
            # Off-day: point to the closest game days instead of an empty answer.
            before = [d for d in by_day if d < day]
            after = [d for d in by_day if d > day]
            if before:
                d = max(before)
                out["previous_game_day"] = {"date": d.isoformat(),
                    "games": [_espn_game(g, zone) for g in by_day[d][:40]]}
            if after:
                d = min(after)
                out["next_game_day"] = {"date": d.isoformat(),
                    "games": [_espn_game(g, zone) for g in by_day[d][:40]]}
            if data.get("message"):
                out["note"] = data["message"]
        return out
    if sport in SNAPSHOT_SPORTS:
        from .db import session_scope
        from .models import SportSnapshot
        with session_scope() as s:
            row = s.get(SportSnapshot, (sport, "games", day.isoformat()))
            games = [g for g in (row.data if row else []) or [] if isinstance(g, dict)]
            return {"sport": sport, "date": day.isoformat(), "provider": "API-SPORTS",
                    "total": len(games), "games": [_snapshot_game(g) for g in games[:80]],
                    "updated_at": row.updated_at if row else None,
                    **({} if row else {"note": "Latente has no stored games for that day."})}
    raise ToolError(f"Unsupported sport. Use one of: {', '.join((*ESPN_SPORTS, *SNAPSHOT_SPORTS))}")


def relegation_averages(args: dict) -> dict:
    from . import main as api
    result = _call(api.argentina_promedios_2026, 2026)
    data = result["data"]
    return {
        "competition": _competition({"id": 128, "name": "Liga Profesional", "country": "Argentina"}),
        "seasons": "2024-2026",
        "table": [{
            "rank": r.get("rank"),
            "team": (r.get("team") or {}).get("name"),
            "average": r.get("average"),
            "points": r.get("points"),
            "played": r.get("played"),
            "by_season": {y: v.get("points") for y, v in (r.get("seasons") or {}).items()},
        } for r in data.get("rows", [])],
        "provisional": True,
        "note": data.get("note"),
        "url": f"{SITE}/analisis/promedios-descenso.html",
    }


def sports_news(args: dict) -> dict:
    from .activity_news import _activity_snapshot
    sport = args.get("sport") or "all"
    if sport not in NEWS_SPORTS:
        raise ToolError(f"sport must be one of: {', '.join(NEWS_SPORTS)}")
    country = (args.get("country") or "AR").upper()[:2]
    data = _activity_snapshot(sport, int(time.time() // 1800), country)
    return {"sport": sport, "headlines": [{k: v for k, v in {
        "title": i.get("title"),
        "summary": i.get("summary"),
        "source": i.get("source"),
        "url": i.get("source_url"),
        "published_at": i.get("published_at"),
        "sport": i.get("sport"),
    }.items() if v} for i in data.get("items", [])]}


HANDLERS = {
    "search_competitions": search_competitions,
    "matches": matches,
    "match_details": match_details,
    "standings": standings,
    "top_scorers": top_scorers,
    "search_teams": search_teams,
    "team_matches": team_matches,
    "other_sports_scores": other_sports_scores,
    "relegation_averages": relegation_averages,
    "sports_news": sports_news,
}
assert set(HANDLERS) == TOOL_NAMES


# --------------------------------------------------------------- JSON-RPC

def _error(msg_id, code: int, message: str) -> dict:
    return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": code, "message": message}}


def _result(msg_id, result: dict) -> dict:
    return {"jsonrpc": "2.0", "id": msg_id, "result": result}


def _json_default(value):
    if isinstance(value, datetime):
        from .provider import aware
        return aware(value).isoformat(timespec="seconds")
    if isinstance(value, date):
        return value.isoformat()
    return str(value)


def call_tool(name: str, arguments: dict) -> dict:
    if not isinstance(arguments, dict):
        arguments = {}
    try:
        data = HANDLERS[name](arguments)
    except ToolError as exc:
        return {"content": [{"type": "text", "text": f"Error: {exc}"}], "isError": True}
    except Exception:  # noqa: BLE001 - never leak internals to clients
        log.exception("MCP tool %s failed", name)
        return {"content": [{"type": "text", "text": "Error: Latente could not read that data right now."}],
                "isError": True}
    text = json.dumps(data, ensure_ascii=False, default=_json_default, separators=(",", ":"))
    return {"content": [{"type": "text", "text": text}],
            "structuredContent": json.loads(text), "isError": False}


def handle_message(msg) -> dict | None:
    """Returns the JSON-RPC response, or None for notifications/responses."""
    if not isinstance(msg, dict) or msg.get("jsonrpc") != "2.0":
        return _error(None, -32600, "Invalid Request")
    method, msg_id = msg.get("method"), msg.get("id")
    if method is None:
        return None  # A client response to a server request: nothing to do.
    if "id" not in msg:
        return None  # Notification (initialized, cancelled...).
    params = msg.get("params") if isinstance(msg.get("params"), dict) else {}
    if method == "initialize":
        asked = params.get("protocolVersion")
        version = asked if asked in SUPPORTED_VERSIONS else SUPPORTED_VERSIONS[0]
        return _result(msg_id, {
            "protocolVersion": version,
            "capabilities": {"tools": {"listChanged": False}},
            "serverInfo": SERVER_INFO,
            "instructions": INSTRUCTIONS,
        })
    if method == "ping":
        return _result(msg_id, {})
    if method == "tools/list":
        return _result(msg_id, {"tools": TOOLS})
    if method == "tools/call":
        name = params.get("name")
        if name not in HANDLERS:
            return _error(msg_id, -32602, f"Unknown tool: {name}")
        return _result(msg_id, call_tool(name, params.get("arguments") or {}))
    if method in ("resources/list", "resources/templates/list", "prompts/list"):
        key = {"resources/list": "resources", "resources/templates/list": "resourceTemplates",
               "prompts/list": "prompts"}[method]
        return _result(msg_id, {key: []})
    return _error(msg_id, -32601, f"Method not found: {method}")


@router.post("/mcp")
async def mcp_endpoint(request: Request):
    from starlette.concurrency import run_in_threadpool
    try:
        payload = json.loads(await request.body())
    except (ValueError, UnicodeDecodeError):
        return JSONResponse(_error(None, -32700, "Parse error"), status_code=400)
    if isinstance(payload, list):
        if not payload:
            return JSONResponse(_error(None, -32600, "Invalid Request"), status_code=400)
        replies = [r for r in [await run_in_threadpool(handle_message, m) for m in payload[:10]] if r]
        return JSONResponse(replies) if replies else Response(status_code=202)
    reply = await run_in_threadpool(handle_message, payload)
    if reply is None:
        return Response(status_code=202)
    return JSONResponse(reply)


@router.get("/mcp")
@router.delete("/mcp")
def mcp_no_stream():
    return Response(status_code=405, headers={"Allow": "POST"})
