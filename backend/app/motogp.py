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


def _upcoming(events, now):
    today = now.date().isoformat()
    return [item for item in events if item.get("date", "") >= today
            and item.get("status") not in {"FINISHED", "CANCELLED", "CANCELED"}][:6]


def _failure_code(error):
    if isinstance(error, httpx.HTTPStatusError):
        return "http_" + str(error.response.status_code)
    return "transport_error" if isinstance(error, httpx.HTTPError) else "invalid_response"


def _produce(year, previous=None):
    previous = previous if previous and previous.get("season") == year else {}
    seasons = _metadata("seasons")
    season = next((item for item in seasons if item.get("year") == year), None)
    if not season:
        raise ValueError("MotoGP season unavailable")
    categories = _metadata("categories", seasonUuid=season["id"])
    category = next((item for item in categories if item.get("legacy_id") == 3), None)
    if not category:
        raise ValueError("MotoGP premier class unavailable")
    now = datetime.now(timezone.utc)
    checked_at = now.isoformat()
    failures = {}
    events = previous.get("calendar") or []
    rows = previous.get("drivers") or []
    calendar_at = previous.get("calendar_updated_at") or previous.get("updated_at")
    standings_at = previous.get("standings_updated_at") or previous.get("updated_at")
    standings_file = previous.get("standings_source")
    with ThreadPoolExecutor(max_workers=2) as executor:
        events_future = executor.submit(_request, "events", seasonUuid=season["id"])
        standings_future = executor.submit(_request, "standings", seasonUuid=season["id"], categoryUuid=category["id"])
        try:
            fresh_events = season_events(events_future.result(), year)
            if not fresh_events:
                raise ValueError("Empty MotoGP calendar")
            events, calendar_at = fresh_events, checked_at
        except _ERRORS as error:
            failures["calendar"] = _failure_code(error)
        try:
            standings = standings_future.result()
            fresh_rows = rider_rows(standings)
            if not fresh_rows:
                raise ValueError("Empty MotoGP standings")
            rows, standings_at = fresh_rows, checked_at
            standings_file = standings.get("file")
        except _ERRORS as error:
            failures["standings"] = _failure_code(error)
    today = now.date().isoformat()
    completed = [item for item in events if item["status"] == "FINISHED" and item["date"] <= today]
    last = None
    race_at = None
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
                if not results:
                    raise ValueError("Empty MotoGP race classification")
                last = {**event, "date_time": race["date"], "results": results,
                        "podium": [row for row in results if row["rank"] in {1, 2, 3}]}
                race_at = checked_at
            else:
                raise ValueError("Completed MotoGP race unavailable")
        except _ERRORS as error:
            failures["last_race"] = _failure_code(error)
            old_race = previous.get("last_race") or {}
            # A result from an earlier GP must never be labelled the latest.
            if old_race.get("id") == event["id"]:
                last = old_race
                race_at = previous.get("last_race_updated_at") or previous.get("updated_at")
    timestamps = [stamp for stamp, present in ((calendar_at, bool(events)),
                  (standings_at, bool(rows)), (race_at, bool(last))) if stamp and present]
    return {
        "available": bool(rows or events), "season": year, "category": "MotoGP" if year >= 2002 else "500cc",
        "drivers": rows, "calendar": events, "upcoming": _upcoming(events, now), "last_race": last,
        "standings_source": standings_file, "partial": bool(failures),
        "provider": "MotoGP official results API", "checked_at": checked_at,
        "updated_at": min(timestamps) if timestamps else None,
        "calendar_updated_at": calendar_at if events else None,
        "standings_updated_at": standings_at if rows else None,
        "last_race_updated_at": race_at, "resource_errors": failures,
        "stale": bool(failures),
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
            return {**cached[1], "upcoming": _upcoming(cached[1].get("calendar") or [], datetime.now(timezone.utc)),
                    "history": champion_archive()}
        try:
            data = _produce(year, previous=cached[1] if cached else None)
        except _ERRORS:
            data = {**cached[1], "stale": True} if cached and cached[1].get("available") else {
                "available": False, "season": year, "drivers": [], "calendar": [], "upcoming": [],
                "last_race": None, "message": "MotoGP: la fuente oficial no está disponible temporalmente.",
            }
        ttl = 300 if data.get("available") and not data.get("stale") else 60
        _CACHE[year] = (now + ttl, data)
        return {**data, "upcoming": _upcoming(data.get("calendar") or [], datetime.now(timezone.utc)),
                "history": champion_archive()}
