"""2026 Nations Championship coverage from the World Rugby match feed."""
from datetime import datetime, timedelta, timezone
from math import isfinite

from .public_sports import _cached, _get

BASE_URL = "https://api.wr-rims-prod.pulselive.com/rugby/v3"
OFFICIAL_FIXTURES_URL = "https://nationschampionshiprugby.com/api/match-centre/fixtures"
EVENT_ID = "46294cf5-dee3-4234-957a-dbe1f08049f2"
STATUS = {"U": "scheduled", "L1": "live", "HT": "half-time", "L2": "live", "C": "final"}
INCIDENTS = {
    "try": "try",
    "penalty try": "penalty-try",
    "conversion": "conversion",
    "penalty goal": "penalty",
    "drop goal": "drop",
    "yellow card": "yellow",
    "red card": "red",
}
HEMISPHERES = {"Northern Hemisphere": "north", "Southern Hemisphere": "south"}

TEAM_STATS = {
    "Possession": ("Posesión", "%"),
    "Territory": ("Territorio", "%"),
    "Carries": ("Acarreos", ""),
    "Metres": ("Metros ganados", " m"),
    "Tackles": ("Tackles", ""),
    "MissedTackles": ("Tackles errados", ""),
    "PenaltiesConceded": ("Penales concedidos", ""),
    "ScrumsWon": ("Scrums ganados", ""),
    "LineoutsWon": ("Lines ganados", ""),
}

def _integer(value):
    return value if type(value) is int else None


def _team(row):
    return {"code": row.get("abbreviation"), "name": row.get("name") or "Por definir"}


def _match(row):
    raw_status = row.get("status")
    status = STATUS.get(raw_status, "unknown")
    start = datetime.fromtimestamp(row["time"]["millis"] / 1000, timezone.utc)
    home, away = row["teams"]
    scores = row.get("scores") or []
    home_score, away_score = (
        map(_integer, scores) if len(scores) == 2 and status in {"live", "half-time", "final"} else (None, None)
    )
    venue = (row.get("venue") or {}).get("name")
    return {
        "id": row["matchId"],
        "kickoff": start.isoformat(),
        "venue": venue if venue != "TBC" else None,
        "home": _team(home or {}),
        "away": _team(away or {}),
        "status": status,
        "home_score": home_score,
        "away_score": away_score,
    }


def _stat_value(value, unit):
    if type(value) not in (int, float) or not isfinite(value):
        return None
    if unit == "%":
        return round(value * 100) if 0 <= value <= 1 else None
    return int(value) if value == int(value) else value


def _match_stats(match_id):
    payload = _get(f"{BASE_URL}/match/{match_id}/stats")
    if payload["match"]["matchId"] != match_id:
        raise ValueError("Unexpected Nations Championship statistics")
    sides = payload.get("teamStats") or []
    players = {}
    for side in sides:
        for entry in side.get("playerStats") or []:
            player = entry.get("player") or {}
            name = (player.get("name") or {}).get("display")
            if player.get("id") and name:
                players[str(player["id"])] = name

    stats = []
    if len(sides) == 2:
        home, away = ((side.get("stats") or {}) for side in sides)
        for key, (label, unit) in TEAM_STATS.items():
            left, right = (_stat_value(side.get(key), unit) for side in (home, away))
            if left is not None or right is not None:
                stats.append({"key": key, "label": label, "unit": unit, "home": left, "away": right})
    return {"available": bool(players or stats), "players": players, "stats": stats}


def _timeline(rows, players):
    incidents = []
    for row in rows:
        kind = INCIDENTS.get((row.get("typeLabel") or "").casefold())
        seconds = _integer((row.get("time") or {}).get("secs"))
        side = _integer(row.get("teamIndex"))
        if kind is None or seconds is None or side not in (0, 1):
            continue
        if kind not in {"yellow", "red"} and not row.get("points"):
            continue
        incidents.append({
            "kind": kind,
            "side": side,
            "seconds": seconds,
            "player": players.get(str(row.get("playerId"))),
        })
    return sorted(incidents, key=lambda incident: incident["seconds"])


def _is_tournament_match(row):
    return any(event.get("id") == EVENT_ID for event in row.get("events") or [])


def _detail(match_id):
    payload = _get(f"{BASE_URL}/match/{match_id}/timeline")
    raw_match = payload["match"]
    match = _match(raw_match)
    if match["id"] != match_id or not _is_tournament_match(raw_match):
        raise ValueError("Unexpected Nations Championship fixture")
    timeline = payload.get("timeline") or []
    stats = {}
    if match["status"] in {"live", "half-time", "final"}:
        stats = _cached(("nations_championship", "stats", match_id, match["status"]),
                        90 if match["status"] == "final" else 25,
                        lambda: _match_stats(match_id))
    incidents = _timeline(timeline, stats.get("players", {}))
    minute = None
    now = datetime.now(timezone.utc)
    kickoff = datetime.fromisoformat(match["kickoff"])
    stale_live = match["status"] in {"live", "half-time"} and now >= kickoff + timedelta(hours=4)
    if match["status"] == "live":
        clock = _integer((raw_match.get("clock") or {}).get("secs"))
        # The score clock can lag the latest recorded event at a period change.
        seconds = max(clock or 0, incidents[-1]["seconds"] if incidents else 0,
                      2400 if raw_match["status"] == "L2" else 0)
        minute = seconds // 60
    return {
        "available": True, "match": match, "minute": minute,
        "incidents": incidents, "stats": stats.get("stats", []),
        "updated_at": now.isoformat(), "stale": stale_live,
    }


def _fixtures():
    payload = _get(f"{BASE_URL}/match", {"events": EVENT_ID, "pageSize": 50})
    matches = [
        _match(row) for row in payload["content"]
        if _is_tournament_match(row)
    ]
    if not matches:
        raise ValueError("No Nations Championship fixtures")
    return {"available": True, "matches": sorted(matches, key=lambda row: row["kickoff"])}


def _official_standings():
    tables = _get(OFFICIAL_FIXTURES_URL)["liveTable"]
    groups = []
    for hemisphere in ("north", "south"):
        rows = tables[hemisphere]
        if len(rows) != 6 or len({row["team"] for row in rows}) != 6:
            raise ValueError("Incomplete Nations Championship standings")
        groups.append({
            "hemisphere": hemisphere,
            "rows": [{
                "rank": row["rank"],
                "team": {"code": row["team"], "name": row["team"]},
                "played": row["played"],
                "won": row["won"],
                "drawn": row["drawn"],
                "lost": row["lost"],
                "difference": row["pointsDiff"],
                "bonus": row["bonusPoints"],
                "points": row["points"],
            } for row in rows],
        })
    return {"available": True, "groups": groups, "source": "Nations Championship"}


def _standings():
    payload = _get(f"{BASE_URL}/event/{EVENT_ID}/standings")
    groups = []
    for table in payload["tables"]:
        hemisphere = HEMISPHERES.get(table["shortLabel"])
        if hemisphere is None:
            continue
        groups.append({
            "hemisphere": hemisphere,
            "rows": [{
                "rank": int(row["positionLabel"]),
                "team": _team(row["team"]),
                "played": row["played"],
                "won": row["won"],
                "drawn": row["drawn"],
                "lost": row["lost"],
                "difference": row["pointsFor"] - row["pointsAgainst"],
                "bonus": row["bonusPoints"],
                "points": row["points"],
            } for row in table["entries"]],
        })
    if not groups:
        raise ValueError("No Nations Championship standings")
    return {"available": True, "groups": groups, "source": "World Rugby"}


def _featured(fixtures):
    matches = fixtures.get("matches", [])
    now = datetime.now(timezone.utc)
    for match in reversed(matches):
        if "ARG" in (match["home"]["code"], match["away"]["code"]) and (
            match["status"] in {"live", "half-time"}
            and datetime.fromisoformat(match["kickoff"]) <= now
            < datetime.fromisoformat(match["kickoff"]) + timedelta(hours=4)
        ):
            return match
    return next((match for match in reversed(matches) if match["status"] == "final"), None)


def nations_championship(section, match_id=None):
    if section == "standings":
        official = _cached(("nations_championship", "official_standings"), 45, _official_standings)
        if official.get("available") and not official.get("stale"):
            return official
        fallback = _cached(("nations_championship", section), 60, _standings)
        if not fallback.get("available"):
            return official if official.get("available") else fallback
        if official.get("available"):
            played = lambda table: sum(row["played"] for group in table["groups"] for row in group["rows"])
            if played(official) >= played(fallback):
                return official
        return fallback
    fixtures = _cached(("nations_championship", "fixtures"), 25, _fixtures)
    if section == "fixtures":
        return fixtures

    if section == "featured":
        match = _featured(fixtures)
    else:
        match = next((row for row in fixtures.get("matches", []) if row["id"] == match_id), None)
    if match is None:
        return {"available": False}

    # Resolve a new cache entry immediately when World Rugby marks the game final.
    detail = _cached(("nations_championship", "detail", match["id"], match["status"]),
                     25, lambda: _detail(match["id"]))
    if not detail.get("available"):
        return {"available": True, "match": match, "stale": bool(fixtures.get("stale"))}
    if match["status"] == "final" and detail["match"]["status"] != "final":
        return {**detail, "match": match, "minute": None, "stale": False}
    return detail
