"""Bounded, cached reads of BWF's public fan-site feeds (no credentials).

Endpoints and parameters were verified against the official rankings, calendar
and Match Centre clients on 2026-10-24. These public website feeds have no
published SLA; a dated, verified snapshot remains available during outages.
World ranks are never reordered to put a country first. Editorial country
priority applies to the tournament list only.
"""
import html
import json
import logging
import math
import os
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

import httpx

BASE = "https://extranet-lv.bwfbadminton.com/api/"
DISCIPLINES = {"TEAM": (3, 11, False), "MS": (2, 6, False), "WS": (2, 7, False),
               "MD": (2, 8, True), "WD": (2, 9, True), "XD": (2, 10, True)}
_CACHE = {}
_FAILED_UNTIL = {}
_LOCKS = {}
_GUARD = threading.Lock()
_ERRORS = (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError)
_LOGGER = logging.getLogger(__name__)
COUNTRIES = {
    "China": "CN", "Korea": "KR", "South Korea": "KR", "Japan": "JP", "Indonesia": "ID",
    "Denmark": "DK", "Malaysia": "MY", "India": "IN", "Thailand": "TH", "Chinese Taipei": "TW",
    "Taiwan": "TW", "Hong Kong China": "HK", "Hong Kong": "HK", "Hong Kong, China": "HK",
    "France": "FR", "Spain": "ES", "England": "GB", "Scotland": "GB", "Germany": "DE",
    "United States": "US", "United States of America": "US", "Canada": "CA", "Australia": "AU",
    "Singapore": "SG", "Vietnam": "VN", "Finland": "FI", "Sweden": "SE", "Brazil": "BR",
    "Argentina": "AR", "Mexico": "MX", "New Zealand": "NZ", "Belgium": "BE", "Netherlands": "NL",
    "Switzerland": "CH", "Ukraine": "UA", "Bulgaria": "BG", "Israel": "IL", "Czech Republic": "CZ",
}


def _request(path, **params):
    with httpx.Client(timeout=8, follow_redirects=False, trust_env=False) as client:
        response = client.get(BASE + path, params=params)
        response.raise_for_status()
        data = response.json()
        if not isinstance(data, (dict, list)):
            raise ValueError("Invalid BWF response")
        return data


def _resource(path, ttl=21600, **params):
    key = (path, json.dumps(params, sort_keys=True))
    with _GUARD:
        lock = _LOCKS.setdefault(key, threading.Lock())
    with lock:
        cached = _CACHE.get(key)
        if cached and cached[0] > time.monotonic():
            return cached[1]
        if _FAILED_UNTIL.get(key, 0) > time.monotonic():
            raise ValueError("BWF resource retry cooldown")
        try:
            data = _request(path, **params)
        except _ERRORS as exc:
            _FAILED_UNTIL[key] = time.monotonic() + 300
            # No credentials, payloads or response bodies in operational logs.
            status = exc.response.status_code if isinstance(exc, httpx.HTTPStatusError) else None
            _LOGGER.warning("BWF public resource unavailable path=%s kind=%s status=%s", path, type(exc).__name__, status)
            raise
        _CACHE[key] = (time.monotonic() + ttl, data)
        _FAILED_UNTIL.pop(key, None)
        return data


def _number(value):
    try:
        number = float(value)
        return (int(number) if number.is_integer() else number) if math.isfinite(number) and number >= 0 else None
    except (TypeError, ValueError):
        return None


def _text(value):
    return html.unescape(re.sub(r"<[^>]*>", "", str(value or ""))).strip()


def _image(value):
    parsed = urlparse(value or "")
    return value if parsed.scheme == "https" and parsed.hostname == "img.bwfbadminton.com" else None


def ranking_rows(payload, discipline):
    if discipline not in DISCIPLINES or not isinstance(payload, dict):
        raise ValueError("Invalid BWF ranking")
    rows = []
    for row in (payload.get("results") or {}).get("data") or []:
        rank = row.get("rank")
        if not isinstance(rank, int) or rank < 1:
            continue
        players = []
        for number in (1, 2):
            player = row.get(f"player{number}_model") or {}
            if player:
                country = (row.get(f"p{number}_country_model") or {}).get("name", "")
                players.append({"id": str(player.get("id", "")), "name": _text(player.get("name_display_bold")),
                                "photo": _image((player.get("avatar") or {}).get("url_cloudinary")),
                                "country": country, "country_code": COUNTRIES.get(country)})
        team = row.get("team_model") or {}
        country = (team.get("country_model") or {}).get("name") if discipline == "TEAM" else (players[0]["country"] if players else "")
        name = team.get("name") if discipline == "TEAM" else " / ".join(player["name"] for player in players)
        if not name:
            continue
        rows.append({"rank": rank, "previous": row.get("rank_previous"), "name": name,
                     "country": country, "country_code": COUNTRIES.get(country), "players": players,
                     "points": _number(row.get("team_total_points") if discipline == "TEAM" else row.get("points")),
                     "tournaments": row.get("tournaments")})
    return sorted(rows, key=lambda row: row["rank"])


def calendar_rows(payload, year):
    if not isinstance(payload, dict):
        raise ValueError("Invalid BWF calendar")
    rows = []
    seen = set()
    for group in payload.get("results") or []:
        for event in group.get("tournaments") or []:
            start = str(event.get("start_date") or "")[:10]
            end = str(event.get("end_date") or "")[:10]
            try:
                begin = datetime.strptime(start, "%Y-%m-%d").date()
                finish = datetime.strptime(end, "%Y-%m-%d").date()
            except (TypeError, ValueError):
                continue
            if begin.year != year or finish < begin or event.get("id") in seen:
                continue
            if (event.get("status") or {}).get("code") in {"cancelled", "canceled"}:
                continue
            url = event.get("url") or ""
            if urlparse(url).hostname not in {"bwfworldtour.bwfbadminton.com", "bwfworldtourfinals.bwfbadminton.com", "bwfbadminton.com"}:
                continue
            seen.add(event.get("id"))
            country = event.get("country") or ""
            rows.append({"id": event["id"], "name": event.get("name"), "start": start, "end": end,
                         "country": country, "country_code": COUNTRIES.get(country),
                         "location": event.get("location"), "category": event.get("category"),
                         "logo": _image(event.get("logo")), "url": url,
                         "status": event.get("live_status")})
    return sorted(rows, key=lambda row: row["start"])


def _ranking(discipline):
    rank_id, category_id, doubles = DISCIPLINES[discipline]
    data = _resource("vue-rankingtable", rankId=rank_id, catId=category_id, publicationId=0,
                     doubles=str(doubles).lower(), pageKey=25, page=1, drawCount=1)
    meta = _resource("vue-rankingdata", rankId=rank_id)
    publication = meta[0] if isinstance(meta, list) and meta else {}
    return discipline, {"rows": ranking_rows(data, discipline), "date": str(publication.get("publication_date") or "")[:10],
                        "source": "https://bwfbadminton.com/rankings/"}


def history():
    # Explicit national-team competitions; not a sum of every individual title.
    return json.loads((Path(__file__).parent / "data/badminton_history.json").read_text())


def _snapshot():
    path = Path(__file__).parent / "data/badminton_snapshot.json"
    return json.loads(path.read_text()) if path.exists() else {}


_FIXTURE_LOCK = threading.Lock()
_FIXTURES = {"attempted": 0, "rows": [], "status": "not_connected"}


def fixture_rows(payload, now=None):
    """Documented BadmintonAPI schema: preserve supplied pairings and times."""
    now = now or datetime.now(timezone.utc)
    rows = []
    if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
        raise ValueError("Invalid badminton fixtures")
    for entry in payload["data"]:
        if entry.get("status") not in {"scheduled", "upcoming"}:
            continue
        start = entry.get("start") or ""
        try:
            day = datetime.fromisoformat(start[:10]).date()
            if day < now.date():
                continue
            if len(start) > 10 and datetime.fromisoformat(start.replace("Z", "+00:00")) < now:
                continue
        except (ValueError, TypeError):
            continue
        sides = []
        for field in ("side1", "side2"):
            side = entry.get(field) or {}
            players = side.get("players") if isinstance(side, dict) else None
            names = [_text(player.get("name")) for player in players or [] if isinstance(player, dict) and player.get("name")]
            sides.append(" / ".join(names))
        if not all(sides) or not entry.get("id"):
            continue
        tournament = entry.get("tournament") or {}
        rows.append({"id": str(entry["id"]), "start": start, "home": sides[0], "away": sides[1],
                     "discipline": entry.get("discipline"), "tournament": tournament.get("name", ""),
                     "time_confirmed": len(start) > 10})
    return sorted(rows, key=lambda row: row["start"])


def scheduled_matches():
    """Optional free-plan connector, at most one attempt per hour (24/day).

    No account is created and no subscription is purchased. An owner-provided
    key must be stored in Railway, never in the browser or committed source.
    """
    key = os.getenv("BADMINTON_API_KEY", "").strip()
    if not key:
        return [], "not_connected"
    with _FIXTURE_LOCK:
        if time.monotonic() - _FIXTURES["attempted"] < 3600 and _FIXTURES["attempted"]:
            return _future_cached_fixtures(), _FIXTURES["status"]
        _FIXTURES["attempted"] = time.monotonic()
        try:
            with httpx.Client(timeout=8, follow_redirects=False, trust_env=False) as client:
                response = client.get("https://api.badmintonapi.com/v1/fixtures", params={"per_page": 100},
                                      headers={"Authorization": "Bearer " + key})
                response.raise_for_status()
                rows = fixture_rows(response.json())
            _FIXTURES.update(rows=rows, status="connected")
        except _ERRORS:
            _FIXTURES["status"] = "temporarily_unavailable"
        return _future_cached_fixtures(), _FIXTURES["status"]


def _future_cached_fixtures():
    # A cached schedule can age while the provider is unavailable. Never show
    # an already-started match as an upcoming fixture.
    now = datetime.now(timezone.utc)
    return [row for row in _FIXTURES["rows"] if
            (datetime.fromisoformat(row["start"].replace("Z", "+00:00")) >= now
             if row["time_confirmed"] else row["start"] >= now.date().isoformat())]


def badminton():
    year = datetime.now(timezone.utc).year
    rankings = {}
    failures = []
    snapshot = _snapshot()
    with ThreadPoolExecutor(max_workers=3) as executor:
        futures = {discipline: executor.submit(_ranking, discipline) for discipline in DISCIPLINES}
        for discipline, future in futures.items():
            try:
                _, ranking = future.result()
                rankings[discipline] = ranking
            except _ERRORS:
                failures.append(discipline)
                rankings[discipline] = {**snapshot.get("rankings", {}).get(discipline, {"rows": [], "date": ""}), "stale": True}
    try:
        calendar = calendar_rows(_resource("vue-grouped-year-tournaments", year=year,
                                 **{"category[]": [22, 23, 24, 25, 26], "state": "all"}), year)
    except _ERRORS:
        failures.append("calendar")
        calendar = [row for row in snapshot.get("calendar", []) if row["start"].startswith(str(year))]
    fixtures, fixtures_status = scheduled_matches()
    return {"available": bool(calendar or any(value["rows"] for value in rankings.values())),
            "season": year, "rankings": rankings, "calendar": calendar,
            "upcoming_matches": fixtures, "fixtures_status": fixtures_status,
            "history": history(), "stale": bool(failures),
            "source": "BWF public fan-site feeds", "retrieved_at": datetime.now(timezone.utc).isoformat(),
            "snapshot_at": snapshot.get("retrieved_at") if failures else None}
