"""Premier-class MotoGP results from the same public API as motogp.com.

Fixed upstream, server cache and explicit RAC/FINISHED checks. A Sprint, test,
practice session or calendar date never becomes the last completed Grand Prix.
The checked championship archive is updated only after a season has finished.
"""
import json
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import httpx

BASE = "https://api.pulselive.motogp.com/motogp/v1/results/"
_CACHE = {}
_LOCKS = {}
_GUARD = threading.Lock()
_META = {}
_ERRORS = (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError)


def _request(path, **params):
    with httpx.Client(timeout=8, follow_redirects=False, trust_env=False) as client:
        response = client.get(BASE + path, params=params)
        response.raise_for_status()
        value = response.json()
        if not isinstance(value, (dict, list)):
            raise ValueError("Invalid MotoGP response")
        return value


def _metadata(path, **params):
    key = (path, tuple(sorted(params.items())))
    cached = _META.get(key)
    if cached and cached[0] > time.monotonic():
        return cached[1]
    value = _request(path, **params)
    _META[key] = (time.monotonic() + 86400, value)
    return value


def champion_archive():
    # Review after the final GP of 2026; never turn the live leader into champion.
    return json.loads((Path(__file__).parent / "data/motogp_champions.json").read_text())


def rider_rows(payload):
    if not isinstance(payload, dict):
        raise ValueError("Invalid MotoGP classification")
    rows = []
    for entry in payload.get("classification") or []:
        rider = entry.get("rider") or {}
        name, position = rider.get("full_name"), entry.get("position")
        # Non-finishers may have a null position; keep them below ranked riders.
        if not name or (position is not None and (not isinstance(position, int) or position < 1)):
            continue
        rows.append({
            "rank": position, "name": name, "number": rider.get("number"),
            "country": (rider.get("country") or {}).get("iso"),
            "country_name": (rider.get("country") or {}).get("name"),
            "team": (entry.get("team") or {}).get("name", ""),
            "constructor": (entry.get("constructor") or {}).get("name", ""),
            "points": entry.get("points"), "wins": entry.get("race_wins"),
            "sprint_wins": entry.get("sprint_wins"), "podiums": entry.get("podiums"),
            "time": entry.get("time"), "gap": (entry.get("gap") or {}).get("first"),
            "status": entry.get("status"),
        })
    return sorted(rows, key=lambda row: row["rank"] or 999)


def season_events(payload, year):
    """Validate dates and exclude tests/cancellations before calendar selection."""
    if not isinstance(payload, list):
        raise ValueError("Invalid MotoGP calendar")
    events = []
    for entry in payload:
        if entry.get("test") or entry.get("status") in {"CANCELLED", "CANCELED"}:
            continue
        start, end = entry.get("date_start", ""), entry.get("date_end", "")
        try:
            begin = datetime.strptime(start, "%Y-%m-%d").date()
            finish = datetime.strptime(end, "%Y-%m-%d").date()
        except (ValueError, TypeError):
            continue
        if begin.year != year or finish < begin or not entry.get("id"):
            continue
        events.append({
            "id": entry["id"], "name": entry.get("sponsored_name") or entry.get("name"),
            "start": start, "date": end, "code": entry.get("short_name", ""),
            "circuit": (entry.get("circuit") or {}).get("name", ""),
            "country": (entry.get("country") or {}).get("iso"),
            "country_name": (entry.get("country") or {}).get("name"),
            "status": entry.get("status", ""),
        })
    return sorted(events, key=lambda event: event["date"])


def _produce(year):
    seasons = _metadata("seasons")
    season = next((item for item in seasons if item.get("year") == year), None)
    if not season:
        raise ValueError("MotoGP season unavailable")
    categories = _metadata("categories", seasonUuid=season["id"])
    category = next((item for item in categories if item.get("legacy_id") == 3), None)
    if not category:
        raise ValueError("MotoGP premier class unavailable")
    with ThreadPoolExecutor(max_workers=2) as executor:
        events_future = executor.submit(_request, "events", seasonUuid=season["id"])
        standings_future = executor.submit(_request, "standings", seasonUuid=season["id"], categoryUuid=category["id"])
        events = season_events(events_future.result(), year)
        standings = standings_future.result()
    rows = rider_rows(standings)
    now = datetime.now(timezone.utc)
    today = now.date().isoformat()
    next_events = [item for item in events if item["date"] >= today and item["status"] != "FINISHED"]
    completed = [item for item in events if item["status"] == "FINISHED" and item["date"] <= today]
    last = None
    partial = False
    if completed:
        event = completed[-1]
        try:
            sessions = _request("sessions", eventUuid=event["id"], categoryUuid=category["id"])
            races = [s for s in sessions if s.get("type") == "RAC" and s.get("status") == "FINISHED"
                     and datetime.fromisoformat(s["date"]) <= now]
            if races:
                race = max(races, key=lambda row: row["date"])
                classification = _request("session/" + race["id"] + "/classification", test="false")
                results = rider_rows(classification)
                last = {**event, "date_time": race["date"], "results": results,
                        "podium": [row for row in results if row["rank"] in {1, 2, 3}]}
        except _ERRORS:
            partial = True
    return {
        "available": bool(rows or events), "season": year, "category": "MotoGP" if year >= 2002 else "500cc",
        "drivers": rows, "calendar": events, "upcoming": next_events[:6], "last_race": last,
        "standings_source": standings.get("file"), "partial": partial,
        "provider": "MotoGP official results API", "updated_at": now.isoformat(), "stale": False,
    }


def motogp(year=None):
    year = year or datetime.now(timezone.utc).year
    if year < 1949 or year > datetime.now(timezone.utc).year:
        raise ValueError("Invalid MotoGP season")
    with _GUARD:
        lock = _LOCKS.setdefault(year, threading.Lock())
    with lock:
        now = time.monotonic()
        cached = _CACHE.get(year)
        if not cached:
            snapshot_path = Path(__file__).parent / "data/motogp_snapshot.json"
            if snapshot_path.exists():
                snapshot = json.loads(snapshot_path.read_text())
                if snapshot.get("season") == year:
                    cached = (0, snapshot)
        if cached and cached[0] > now:
            return {**cached[1], "history": champion_archive()}
        try:
            data = _produce(year)
        except _ERRORS:
            data = {**cached[1], "stale": True} if cached and cached[1].get("available") else {
                "available": False, "season": year, "drivers": [], "calendar": [], "upcoming": [],
                "last_race": None, "message": "MotoGP: la fuente oficial no está disponible temporalmente.",
            }
        ttl = 300 if data.get("available") and not data.get("stale") else 60
        _CACHE[year] = (now + ttl, data)
        return {**data, "history": champion_archive()}
