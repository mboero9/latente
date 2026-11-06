"""2026 Nations Championship coverage from the World Rugby match feed."""
from datetime import datetime, timedelta, timezone

from .public_sports import _cached, _get

BASE_URL = "https://api.wr-rims-prod.pulselive.com/rugby/v3"
EVENT_ID = "46294cf5-dee3-4234-957a-dbe1f08049f2"
FEATURED_ID = "1e74b48e-25fe-4ebe-beea-abb6cea010a0"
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


def _players():
    payload = _get(f"{BASE_URL}/match/{FEATURED_ID}/stats")
    players = {}
    for side in payload.get("teamStats") or []:
        for entry in side.get("playerStats") or []:
            player = entry.get("player") or {}
            name = (player.get("name") or {}).get("display")
            if player.get("id") and name:
                players[str(player["id"])] = name
    return {"available": bool(players), "players": players}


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


def _featured():
    payload = _get(f"{BASE_URL}/match/{FEATURED_ID}/timeline")
    raw_match = payload["match"]
    match = _match(raw_match)
    if match["id"] != FEATURED_ID or match["home"]["code"] != "IRE" or match["away"]["code"] != "ARG":
        raise ValueError("Unexpected Nations Championship featured fixture")
    timeline = payload.get("timeline") or []
    players = (_cached(("nations_championship", "players"), 1800, _players).get("players", {})
               if timeline else {})
    incidents = _timeline(timeline, players)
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
        "incidents": incidents, "updated_at": now.isoformat(), "stale": stale_live,
    }


def _fixtures():
    payload = _get(f"{BASE_URL}/match", {"events": EVENT_ID, "pageSize": 50})
    matches = [
        _match(row) for row in payload["content"]
        if any(event.get("id") == EVENT_ID for event in row.get("events") or [])
    ]
    if not matches:
        raise ValueError("No Nations Championship fixtures")
    return {"available": True, "matches": sorted(matches, key=lambda row: row["kickoff"])}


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
    return {"available": True, "groups": groups}


def nations_championship(section):
    ttl, load = {
        "featured": (20, _featured),
        "fixtures": (180, _fixtures),
        "standings": (180, _standings),
    }[section]
    return _cached(("nations_championship", section), ttl, load)
