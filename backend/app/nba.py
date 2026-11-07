"""NBA history and current team profiles from NBA Stats and ESPN.

Career points are regular-season NBA totals, never a regular/playoff sum.
Starting fives only come from starter flags in an in-progress/completed box score.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
from pathlib import Path
import threading
import time

import httpx

from .us_features import verified_espn_image

ESPN = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba"
NBA_STATS = "https://stats.nba.com/stats/alltimeleadersgrids"
RECORDS = json.loads((Path(__file__).parent / "data/nba_records.json").read_text())
TEAM_IDS = {str(row["id"]) for row in RECORDS["titles"]["rows"]}
_CACHE = {}
_LOCKS = {}
ERRORS = (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError)


def _now():
    return datetime.now(timezone.utc).isoformat()


def _get(url, params=None):
    # Only fixed provider hosts/paths are accepted by the public endpoints.
    with httpx.Client(timeout=7, follow_redirects=False) as client:
        response = client.get(url, params=params, headers={
            "User-Agent": "Mozilla/5.0", "Referer": "https://www.nba.com/"})
        response.raise_for_status()
        data = response.json()
        if not isinstance(data, dict):
            raise ValueError("Invalid NBA response")
        return data


def _cached(key, ttl, producer):
    # Per-key locks keep a cold historical request from blocking all team pages.
    with _LOCKS.setdefault(key, threading.Lock()):
        found = _CACHE.get(key)
        if found and found[0] > time.monotonic():
            return found[1]
        try:
            value = producer()
        except ERRORS:
            value = {"available": False, "message": "Fuente temporalmente no disponible."}
        failed = not value.get("available")
        if failed and found and found[1].get("available"):
            value = {**found[1], "stale": True}
        _CACHE[key] = (time.monotonic() + (60 if failed else ttl), value)
        return value


def _rank(rows, field):
    rows = sorted(rows, key=lambda row: (-row[field], row["name"]))
    previous, rank = None, 0
    for index, row in enumerate(rows, 1):
        if row[field] != previous:
            rank = index
        previous = row[field]
        row["rank"] = rank
    return rows


def history():
    titles = [{**row, "titles": len(row["years"])} for row in RECORDS["titles"]["rows"]]
    rings = [dict(row) for row in RECORDS["rings"]["rows"]]
    return {"available": True,
            "titles": {**RECORDS["titles"], "rows": _rank(titles, "titles")},
            "rings": {**RECORDS["rings"], "rows": _rank(rings, "rings")}}


def parse_scorers(data):
    block = next((row for row in data.get("resultSets", [])
                  if isinstance(row, dict) and row.get("name") == "PTSLeaders"), {})
    headers = block.get("headers") or []
    rows, seen = [], set()
    for values in block.get("rowSet") or []:
        row = dict(zip(headers, values))
        ident, points = row.get("PLAYER_ID"), row.get("PTS")
        if (not str(ident).isdigit() or not row.get("PLAYER_NAME") or
                not isinstance(points, (int, float)) or points <= 0 or ident in seen):
            continue
        seen.add(ident)
        rows.append({"id": str(ident), "name": row["PLAYER_NAME"],
                     "points": int(points), "active": row.get("IS_ACTIVE_FLAG") == "Y"})
    # Reject truncated/malformed provider results instead of publishing a false top 25.
    return _rank(rows, "points")[:25] if len(rows) >= 25 else []


def scorers():
    def produce():
        rows = parse_scorers(_get(NBA_STATS, {
            "LeagueID": "00", "PerMode": "Totals",
            "SeasonType": "Regular Season", "TopX": 25}))
        if not rows:
            raise ValueError("Incomplete NBA career leaderboard")
        return {"available": True, "rows": rows, "updated_at": _now(),
                "source": RECORDS["points"]["source"], "provider": "NBA Stats",
                "scope": "Temporada regular NBA · no incluye playoffs ni ABA",
                "snapshot": False}
    data = _cached("scorers", 21600, produce)
    if data.get("available"):
        return data
    return {**RECORDS["points"], "available": True, "snapshot": True, "stale": True,
            "scope": "Temporada regular NBA · no incluye playoffs ni ABA"}


def _team(row):
    return {"id": str(row.get("id") or ""),
            "name": row.get("displayName") or row.get("name") or "",
            "abbreviation": row.get("abbreviation") or "",
            "logo": verified_espn_image(row.get("logo")) or next((
                verified_espn_image(item.get("href")) for item in row.get("logos") or []
                if isinstance(item, dict) and verified_espn_image(item.get("href"))), None)}


def teams():
    def produce():
        raw = _get(f"{ESPN}/teams", {"limit": 40})
        league = raw["sports"][0]["leagues"][0]
        rows = {_team(item["team"])["id"]: _team(item["team"])
                for item in league.get("teams") or []
                if isinstance(item, dict) and isinstance(item.get("team"), dict)
                and str(item["team"].get("id")) in TEAM_IDS}
        if len(rows) != 30:
            raise ValueError("Incomplete NBA team catalogue")
        return {"available": True, "rows": sorted(rows.values(), key=lambda row: row["name"]),
                "season": (league.get("season") or {}).get("displayName"),
                "updated_at": _now(), "provider": "ESPN"}
    data = _cached("teams", 21600, produce)
    if data.get("available"):
        return data
    return {"available": True, "rows": sorted((
        {"id": str(row["id"]), "name": row["name"]} for row in RECORDS["titles"]["rows"]),
        key=lambda row: row["name"]), "snapshot": True, "provider": "NBA / ESPN"}


def validate_team(team_id):
    if str(team_id) not in TEAM_IDS:
        raise ValueError("Unknown NBA team")
    return str(team_id)


def parse_roster(data):
    result, seen = [], set()
    for row in data.get("athletes") or []:
        if not isinstance(row, dict):
            continue
        ident = str(row.get("id") or "")
        name = row.get("displayName") or row.get("fullName")
        if not ident.isdigit() or not name or ident in seen:
            continue
        seen.add(ident)
        injuries = [item.get("status") for item in row.get("injuries") or []
                    if isinstance(item, dict) and item.get("status")]
        result.append({"id": ident, "name": name,
                       "photo": verified_espn_image((row.get("headshot") or {}).get("href")),
                       "position": (row.get("position") or {}).get("abbreviation") or "",
                       "jersey": row.get("jersey") or "", "age": row.get("age"),
                       "height": row.get("displayHeight"), "weight": row.get("displayWeight"),
                       "experience": (row.get("experience") or {}).get("years"),
                       "status": ", ".join(injuries) or (row.get("status") or {}).get("name") or ""})
    return result


def team_profile(team_id):
    team_id = validate_team(team_id)
    def produce():
        urls = [f"{ESPN}/teams/{team_id}", f"{ESPN}/teams/{team_id}/roster"]
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(_get, url) for url in urls]
            payloads, failures = [], []
            for task in futures:
                try:
                    payloads.append(task.result())
                    failures.append(False)
                except ERRORS:
                    payloads.append({})
                    failures.append(True)
        detail, roster = payloads
        raw_team = detail.get("team") or roster.get("team") or {}
        if str(raw_team.get("id")) != team_id:
            raise ValueError("Mismatched ESPN team")
        roster_team = (roster.get("team") or {}).get("id")
        if roster_team is not None and str(roster_team) != team_id:
            roster, failures[1] = {}, True
        venue = raw_team.get("venue") or (raw_team.get("franchise") or {}).get("venue") or {}
        coaches = roster.get("coach") or []
        if isinstance(coaches, dict):
            coaches = [coaches]
        coach_names = [row.get("displayName") or
                       " ".join(filter(None, [row.get("firstName"), row.get("lastName")]))
                       for row in coaches if isinstance(row, dict)]
        record = next((item for item in (raw_team.get("record") or {}).get("items") or []
                       if item.get("type") == "total"), {})
        stats = {item["name"]: item.get("value") for item in record.get("stats") or []
                 if isinstance(item, dict) and item.get("name")}
        title = next(row for row in RECORDS["titles"]["rows"] if str(row["id"]) == team_id)
        athletes = parse_roster(roster)
        return {"available": True, "team": {**_team(raw_team),
                "city": raw_team.get("location"), "venue": venue.get("fullName"),
                "coach": ", ".join(filter(None, coach_names)),
                "record": record.get("summary") or raw_team.get("recordSummary"),
                "standing": raw_team.get("standingSummary"),
                "points_for": stats.get("avgPointsFor"),
                "points_against": stats.get("avgPointsAgainst"),
                "titles": len(title["years"]), "title_years": title["years"]},
                "athletes": athletes, "roster_available": bool(athletes),
                "season": (roster.get("season") or {}).get("displayName") or raw_team.get("seasonSummary"),
                "partial": any(failures) or not athletes, "updated_at": _now(), "provider": "ESPN",
                "source": f"https://www.espn.com/nba/team/_/id/{team_id}"}
    return _cached(("team", team_id), 3600, produce)


def parse_starters(data, team_id, event_id):
    header = data.get("header") or {}
    if str(header.get("id")) != str(event_id):
        return []
    comp = (header.get("competitions") or [{}])[0]
    status = (comp.get("status") or {}).get("type") or {}
    if status.get("state") not in ("in", "post"):
        return []
    result = {}
    for team in (data.get("boxscore") or {}).get("players") or []:
        if str((team.get("team") or {}).get("id")) != str(team_id):
            continue
        for block in team.get("statistics") or []:
            for row in block.get("athletes") or []:
                if row.get("starter") is not True or row.get("didNotPlay") is True:
                    continue
                athlete = row.get("athlete") or {}
                ident = str(athlete.get("id") or "")
                name = athlete.get("displayName") or athlete.get("fullName")
                if not ident.isdigit() or not name:
                    continue
                stats = dict(zip(block.get("labels") or [], row.get("stats") or []))
                result[ident] = {"id": ident, "name": name,
                    "position": (athlete.get("position") or {}).get("abbreviation") or "",
                    "photo": verified_espn_image((athlete.get("headshot") or {}).get("href")),
                    "points": stats.get("PTS"), "minutes": stats.get("MIN")}
    return list(result.values()) if len(result) == 5 else []


def team_lineup(team_id):
    team_id = validate_team(team_id)
    def produce():
        raw = _get(f"{ESPN}/teams/{team_id}/schedule")
        now = datetime.now(timezone.utc)
        played, upcoming = [], []
        for event in raw.get("events") or []:
            if not str(event.get("id", "")).isdigit():
                continue
            comp = (event.get("competitions") or [{}])[0]
            competitors = comp.get("competitors") or []
            if not any(str((row.get("team") or {}).get("id")) == team_id for row in competitors):
                continue
            try:
                at = datetime.fromisoformat(event["date"].replace("Z", "+00:00"))
                if at.tzinfo is None:
                    continue
            except (ValueError, KeyError, AttributeError):
                continue
            status = (comp.get("status") or {}).get("type") or {}
            game = {"id": str(event["id"]), "name": event.get("name"),
                    "date": event["date"], "state": status.get("state")}
            if at <= now and status.get("state") in ("in", "post"):
                played.append(game)
            elif at > now and status.get("state") == "pre":
                upcoming.append(game)
        upcoming.sort(key=lambda game: game["date"])
        played.sort(key=lambda game: game["date"], reverse=True)
        # Never derive today's starting five from roster order or a depth chart.
        game = played[0] if played else None
        starters = []
        if game:
            summary = _get(f"{ESPN}/summary", {"event": game["id"]})
            starters = parse_starters(summary, team_id, game["id"])
        return {"available": bool(starters), "starters": starters, "game": game,
                "next_game": upcoming[0] if upcoming else None,
                "message": None if starters else "Quinteto titular pendiente de confirmación de ESPN.",
                "updated_at": _now(), "provider": "ESPN",
                "source": f"https://www.espn.com/nba/boxscore/_/gameId/{game['id']}" if game else None}
    return _cached(("lineup", team_id), 300, produce)
