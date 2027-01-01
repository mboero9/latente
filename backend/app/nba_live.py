"""Reconcile NBA games across provider namespaces and midnight in Argentina."""
from datetime import datetime, timedelta, timezone
import re
import time

import httpx

from .public_sports import _get


def nba_status(status):
    state = str(status).strip().lower()
    match = re.fullmatch(r"(?:q(?:uarter)?\s*([1-4])|([1-4])(?:st|nd|rd|th) quarter)", state)
    if match:
        return "in", int(match[1] or match[2])
    if state in {"halftime", "half time", "half-time", "break time", "overtime",
                 "over time", "quarter break", "in play", "in", "playing"}:
        return "in", None
    return None, None


def instant(value):
    try:
        at = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return at.astimezone(timezone.utc) if at.tzinfo else None
    except ValueError:
        return None


def team(name):
    return " ".join(name.lower().split()).replace("la clippers", "los angeles clippers")


_NBA_BLOCKED_UNTIL = 0.0


def league_games(now):
    global _NBA_BLOCKED_UNTIL
    if time.monotonic() < _NBA_BLOCKED_UNTIL:
        return []
    # Independent fallback when ESPN blocks a region or omits a game.
    url = "https://cdn.nba.com/static/json/liveData/scoreboard/todaysScoreboard_00.json"
    try:
        raw = _get(url)
        generated = instant((raw.get("meta") or {}).get("time"))
        rows = raw["scoreboard"]["games"]
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code in (401, 403, 429):
            _NBA_BLOCKED_UNTIL = time.monotonic() + 3600
        return []
    except (httpx.HTTPError, KeyError, TypeError, ValueError):
        return []
    games = []
    for row in rows or []:
        try:
            start = instant(row["gameTimeUTC"])
            if not start or not now - timedelta(hours=36) <= start <= now + timedelta(minutes=5):
                continue
            final = row["gameStatus"] == 3
            if row["gameStatus"] not in (2, 3):
                continue
            game = dict(id="nba-" + str(row["gameId"]), date=start.isoformat(), league="NBA",
                        state="post" if final else "in", completed=final, provider="NBA",
                        status="Final" if final else str(row["gameStatusText"]).strip(),
                        period=int(row["period"]), updated_at=(generated or now).isoformat(), nba={})
            for side in ("home", "away"):
                info = row[side + "Team"]
                game[side] = (info["teamCity"] + " " + info["teamName"]).strip()
                game[side + "_score"] = int(info["score"])
                game["nba"][side] = {"periods": [
                    {"period": int(p["period"]), "points": int(p["score"])}
                    for p in info.get("periods") or [] if p["period"] <= game["period"]]}
            games.append(game)
        except (KeyError, TypeError, ValueError):
            continue
    return games


def reconcile(primary, backup, official, now):
    games = []
    def rank(game):
        if game.get("completed"):
            return 4
        if game.get("state") == "in":
            return 1 if game.get("delayed") else 3
        return 0

    for feed in (primary or {}, backup or {}, {"games": official}):
        for item in feed.get("games") or []:
            start = instant(item.get("date"))
            if not start or not item.get("home") or not item.get("away"):
                continue
            game = dict(item)
            game.setdefault("provider", feed.get("provider") or (
                "API-Sports" if feed is primary else "ESPN"))
            if game["provider"] == "ESPN":
                game.setdefault("source", "espn")
            game.setdefault("updated_at", feed.get("updated_at"))
            stamp = instant(game["updated_at"])
            if game.get("state") == "in" and not game.get("completed") and (
                    feed.get("stale") and (not stamp or game.get("provider") != "API-Sports") or
                    not stamp or now - stamp > timedelta(minutes=5) or
                    not -timedelta(minutes=5) <= now-start < timedelta(hours=6)):
                game["delayed"] = True
            teams = {team(game[k]) for k in ("home", "away")}
            for i, old in enumerate(games):
                if (teams != {team(old[k]) for k in ("home", "away")} or
                        abs(start - instant(old["date"])) > timedelta(hours=6)):
                    continue
                if rank(game) > rank(old) or (
                        rank(game) == rank(old) and rank(game) in (1, 3)
                        and stamp and instant(old["updated_at"])
                        and stamp - instant(old["updated_at"]) > timedelta(seconds=90)):
                    for side in ("home", "away"):
                        source = side if team(old[side]) == team(game[side]) else (
                            "away" if side == "home" else "home")
                        if not game.get(side + "_logo"):
                            game[side + "_logo"] = old.get(source + "_logo")
                    games[i] = game
                break
            else:
                games.append(game)
    for game in games:
        if game.get("delayed"):
            game.update(state="delayed", status="Actualización demorada", live=False)
    if not games:
        return primary or backup
    return {**(primary or backup), "available": True, "stale": all(g.get("delayed") for g in games),
            "provider": " + ".join(sorted({g["provider"] for g in games})),
            "games": sorted(games, key=lambda g: g["date"]),
            "updated_at": max((g["updated_at"] for g in games if g["updated_at"]), default=None),
            "message": None}
