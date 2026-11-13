"""Game-scoped NBA statistics, using the same provider as the scoreboard."""
from functools import lru_cache
import re
import time

import httpx

from .espn_scores import normalize_games
from .nba import ESPN, _get, _now
from .us_features import verified_espn_image


EVENT_ID = re.compile(r"[0-9]{5,20}")
PLAYER_STATS = {
    "MIN": "minutes", "PTS": "points", "REB": "rebounds", "AST": "assists",
    "FG": "field_goals", "3PT": "threes", "FT": "free_throws", "STL": "steals",
    "BLK": "blocks", "TO": "turnovers", "PF": "fouls", "+/-": "plus_minus",
}
TEAM_STATS = {
    "fieldGoalsMade-fieldGoalsAttempted": "field_goals",
    "threePointFieldGoalsMade-threePointFieldGoalsAttempted": "threes",
    "freeThrowsMade-freeThrowsAttempted": "free_throws",
    "totalRebounds": "rebounds", "assists": "assists", "steals": "steals",
    "blocks": "blocks", "totalTurnovers": "turnovers", "fouls": "fouls",
}


def _shooting_pair(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{1,3}-[0-9]{1,3}", value):
        return None
    made, attempts = map(int, value.split("-"))
    return (made, attempts) if made <= attempts else None


def _with_twos(stats):
    field_goals = _shooting_pair(stats.get("field_goals"))
    threes = _shooting_pair(stats.get("threes"))
    if field_goals and threes:
        made = field_goals[0] - threes[0]
        attempts = field_goals[1] - threes[1]
        if 0 <= made <= attempts:
            stats["twos"] = f"{made}-{attempts}"
    return stats


def _players(team):
    players = {}
    for block in team.get("statistics") or []:
        for row in block.get("athletes") or []:
            if row.get("didNotPlay") is True:
                continue
            athlete = row.get("athlete") or {}
            player_id = str(athlete.get("id") or "")
            name = athlete.get("displayName") or athlete.get("fullName")
            if not player_id.isdigit() or not name:
                continue
            stats = {PLAYER_STATS[label]: value
                     for label, value in zip(block.get("labels") or [], row.get("stats") or [])
                     if label in PLAYER_STATS and value not in ("", "-", "--", None)}
            if stats:
                players[player_id] = {
                    "id": player_id, "name": name,
                    "photo": verified_espn_image((athlete.get("headshot") or {}).get("href")),
                    "stats": _with_twos(stats),
                }
    return list(players.values())


def parse_boxscore(data, event_id):
    header = data.get("header") or {}
    if str(header.get("id")) != event_id:
        return None
    games = normalize_games({"events": [header]}, "NBA")
    if not games:
        return None
    game = games[0]
    contest = header["competitions"][0]
    boxscore = data.get("boxscore") or {}
    players_by_id = {str((team.get("team") or {}).get("id")): team
                     for team in boxscore.get("players") or []}
    totals_by_id = {str((team.get("team") or {}).get("id")): team
                    for team in boxscore.get("teams") or []}
    teams = []
    for competitor in contest.get("competitors") or []:
        team = competitor.get("team") or {}
        side = competitor.get("homeAway")
        if side not in ("home", "away"):
            continue
        team_id = str(team.get("id"))
        totals = totals_by_id.get(team_id, {}).get("statistics") or []
        stats = {TEAM_STATS[row["name"]]: row["displayValue"] for row in totals
                 if row.get("name") in TEAM_STATS and row.get("displayValue") is not None}
        teams.append({
            "id": team_id, "side": side, "name": game[side], "logo": game[f"{side}_logo"],
            "abbreviation": team.get("abbreviation"), "stats": _with_twos(stats),
            "players": _players(players_by_id.get(team_id, {})),
        })
    return {
        "game": game, "teams": sorted(teams, key=lambda team: team["side"] != "home"),
        "available": any(team["players"] or team["stats"] for team in teams),
        "updated_at": _now(),
    }


@lru_cache(maxsize=256)
def _cached_boxscore(event_id, time_window):
    try:
        return parse_boxscore(_get(f"{ESPN}/summary", {"event": event_id}), event_id)
    except httpx.HTTPStatusError as error:
        if error.response.status_code == 404:
            return None
        return {"available": False, "message": "La fuente de estadísticas está temporalmente inaccesible."}
    except (httpx.HTTPError, ValueError, TypeError, KeyError, AttributeError, IndexError):
        return {"available": False, "message": "La fuente de estadísticas está temporalmente inaccesible."}


def game_boxscore(event_id):
    # Bound memory even when visitors request arbitrary IDs. Refresh live box scores
    # within the next 30-second window, regardless of when they were first opened.
    return _cached_boxscore(event_id, int(time.monotonic() // 30))
