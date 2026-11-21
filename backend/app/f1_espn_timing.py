"""Shared, bounded ESPN timing enrichment; never delay the running-order API."""
from concurrent.futures import ThreadPoolExecutor, as_completed
import math
import re
import threading
import time
from urllib.parse import urlparse

import httpx

CORE = "https://sports.core.api.espn.com/v2/sports/racing/leagues/f1/events"
_lock = threading.Lock()
_cache = {}


def needs_timing_fallback(snapshot):
    return not (snapshot.get("active") and snapshot.get("drivers") and
                any(row.get("lap_time") or row.get("fastest_lap") or row.get("gap")
                    for row in snapshot["drivers"]))


def choose_timing_feed(primary, fallback):
    """Select a complete classification; never mix orders from different feeds."""
    primary_live = bool(primary.get("active") and primary.get("drivers"))
    if primary_live and not needs_timing_fallback(primary):
        return primary
    def kind(data):
        name = str(data.get("session") or "").lower()
        return next((value for token, value in [("practice", "practice"), ("quali", "qualifying"),
                    ("sprint", "sprint"), ("race", "race")] if token in name), None)
    if fallback.get("active") and fallback.get("drivers"):
        if not primary_live or (kind(primary) is not None and kind(primary) == kind(fallback)):
            return fallback
    if not primary_live and (fallback.get("completed") or {}).get("available"):
        return fallback
    return primary


def _duration(stat):
    if not isinstance(stat, dict):
        return None
    display = stat.get("displayValue")
    if isinstance(display, str) and re.fullmatch(r"(?:\d+:)?\d{1,2}\.\d{3}", display):
        if any(character in "123456789" for character in display):
            return display
    value = stat.get("value")
    if isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value > 0:
        millis = round(value)
        minutes, remainder = divmod(millis, 60000)
        seconds, fraction = divmod(remainder, 1000)
        return f"{minutes}:{seconds:02d}.{fraction:03d}"
    return None


def parse_timing(body, kind):
    """Only publish observed values; zero qualifying placeholders are unavailable."""
    splits = body.get("splits") or {}
    stats = {}
    for category in splits.get("categories") or []:
        for stat in category.get("stats") or []:
            if isinstance(stat, dict) and isinstance(stat.get("name"), str):
                stats[stat["name"]] = stat
    qualifying = {f"q{i}": _duration(stats.get(f"qual{i}TimeMS")) for i in (1, 2, 3)}
    race = kind in {"Race", "Sprint"}
    # ESPN totalTime is the best lap in practice/qualifying, but cumulative
    # race time in a race. Never label cumulative race time as a lap.
    best = None if race else (qualifying["q3"] or qualifying["q2"] or qualifying["q1"] or
                              _duration(stats.get("totalTime")))
    gap_stat = stats.get("gapToLeader") or {}
    gap = gap_stat.get("displayValue")
    if not (isinstance(gap, str) and re.fullmatch(r"\+?\d+(?:\.\d{1,3})?(?:\s+[Ll]aps?)?", gap)):
        gap = None
    elif not gap.startswith("+"):
        gap = "+" + gap
    return {"lap_time": _duration(stats.get("lastLapTime")) if race else best,
            "fastest_lap": _duration(stats.get("fastestLapTime")),
            "gap": gap, **qualifying}


def queue_timing(event, session, core, request):
    """At most four requests at once, one cached batch per session every 45s."""
    if (not isinstance(core, dict) or str(core.get("id")) != str(session["id"])
            or core.get("date") != session.get("date")):
        return
    identifiers = [str(row["id"]) for row in core.get("competitors") or []
                   if isinstance(row, dict) and re.fullmatch(r"\d{1,14}", str(row.get("id", "")))
                   and isinstance(row.get("statistics"), dict)][:22]
    if not identifiers:
        return
    key = (str(event["id"]), str(session["id"]))
    with _lock:
        entry = _cache.setdefault(key, {"values": {}, "updated": {}, "expires": 0, "loading": False})
        if entry["loading"] or time.monotonic() < entry["expires"]:
            return
        entry["loading"] = True
        while len(_cache) > 3:
            oldest = next(iter(_cache))
            if oldest == key:
                break
            _cache.pop(oldest)

    def load(identifier):
        path = f"/v2/sports/racing/leagues/f1/events/{key[0]}/competitions/{key[1]}"
        url = f"{CORE}/{key[0]}/competitions/{key[1]}/competitors/{identifier}/statistics"
        try:
            body = request(url, {"lang": "en", "region": "us"})
            ref = urlparse((body.get("competition") or {}).get("$ref", ""))
            if ref.hostname != "sports.core.api.espn.com" or ref.path != path:
                return identifier, None
            return identifier, parse_timing(body, (session.get("type") or {}).get("abbreviation"))
        except (httpx.HTTPError, ValueError, TypeError, KeyError, AttributeError):
            return identifier, None

    def refresh():
        try:
            with ThreadPoolExecutor(max_workers=4) as workers:
                for future in as_completed([workers.submit(load, ident) for ident in identifiers]):
                    identifier, values = future.result()
                    if values is not None:
                        with _lock:
                            entry["values"][identifier] = values
                            entry["updated"][identifier] = time.monotonic()
        finally:
            with _lock:
                entry["loading"] = False
                entry["expires"] = time.monotonic() + 45

    threading.Thread(target=refresh, daemon=True, name="f1-espn-timing").start()


def attach_timing(snapshot):
    key = (str(snapshot.get("event_id")), str(snapshot.get("fixture_id")))
    with _lock:
        entry = _cache.get(key, {})
        now = time.monotonic()
        max_age = 360 if snapshot.get("completed") else 90
        values = {ident: fields for ident, fields in entry.get("values", {}).items()
                  if now - entry.get("updated", {}).get(ident, float("-inf")) < max_age}
    if not values:
        return dict(snapshot)
    result = dict(snapshot)
    rows = [{**row, **values.get(str(row.get("driver_id")), {})} for row in snapshot.get("drivers") or []]
    result["drivers"] = rows
    result["positions_only"] = not any(row.get("lap_time") or row.get("fastest_lap") or row.get("gap") for row in rows)
    completed = snapshot.get("completed")
    if completed:
        final_rows = []
        for row in completed.get("rows") or []:
            timing = values.get(str(row.get("driver_id")), {})
            final_rows.append({**row, **{k: timing.get(k) or row.get(k) for k in ("q1", "q2", "q3")},
                               "time": timing.get("lap_time") or timing.get("gap") or row.get("time", "—")})
        result["completed"] = {**completed, "rows": final_rows,
                               "positions_only": not any(row.get("time") != "—" for row in final_rows)}
    return result
