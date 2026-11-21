"""Cached ESPN F1 running order, using the same public API as other sports.

Only a current session marked in progress by ESPN can be called live.
Missing tyre, pit or lap timing fields remain unavailable.
"""
from datetime import datetime, timezone
import re
import threading
import time

import httpx

from .f1_api_sports import _integer, _text
from .f1_espn_timing import attach_timing, queue_timing

SCOREBOARD = "https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard"
CORE = "https://sports.core.api.espn.com/v2/sports/racing/leagues/f1/events"
_lock = threading.Lock()
_cache = {"expires": 0.0, "snapshot": None, "day": None}
_KINDS = {"Qual": "Qualifying", "Race": "Race", "Sprint": "Sprint",
          "FP1": "1st Practice", "FP2": "2nd Practice", "FP3": "3rd Practice"}


def _id(value):
    return str(value) if re.fullmatch(r"[0-9]{1,14}", str(value)) else None


def select_session(body, now):
    candidates = []
    for event in body.get("events") or []:
        if not isinstance(event, dict) or not _id(event.get("id")):
            continue
        if (event.get("season") or {}).get("year") != now.year:
            continue
        for session in event.get("competitions") or []:
            if not isinstance(session, dict) or not _id(session.get("id")):
                continue
            kind = (session.get("type") or {}).get("abbreviation")
            state = ((session.get("status") or {}).get("type") or {})
            if kind not in _KINDS or state.get("state") not in {"in", "post"}:
                continue
            live = state.get("state") == "in" and state.get("completed") is False
            finished = state.get("state") == "post" and state.get("completed") is True
            if not live and not finished:
                continue
            # Only qualifying/race are shown after the session finishes.
            if finished and kind not in {"Qual", "Race", "Sprint"}:
                continue
            try:
                start = datetime.fromisoformat(str(session.get("date")).replace("Z", "+00:00"))
                age = (now - start).total_seconds() if start.tzinfo else -999
                if not -120 <= age <= (6 * 3600 if live else 24 * 3600):
                    continue
            except (ValueError, TypeError):
                continue
            candidates.append((live, start, event, session))
    if not candidates:
        return None
    return max(candidates, key=lambda candidate: (candidate[0], candidate[1]))[2:]


def normalize_order(event, session, core, now):
    core_rows = {}
    if (isinstance(core, dict) and str(core.get("id")) == str(session["id"])
            and core.get("date") == session.get("date")):
        core_rows = {str(c.get("id")): c for c in core.get("competitors") or []
                     if isinstance(c, dict)}
    rows, ranks = [], set()
    for pilot in session.get("competitors") or []:
        if not isinstance(pilot, dict) or not _id(pilot.get("id")):
            continue
        athlete = pilot.get("athlete") or {}
        if not isinstance(athlete, dict):
            continue
        detail = core_rows.get(str(pilot["id"]), {})
        rank = _integer(detail.get("order", pilot.get("order")), 1, 30)
        name = _text(athlete.get("displayName") or athlete.get("fullName"))
        if not name or rank is None or rank in ranks:
            continue
        ranks.add(rank)
        vehicle = detail.get("vehicle") or {}
        if not isinstance(vehicle, dict):
            vehicle = {}
        # The public scoreboard supplies an actual order but no telemetry.
        rows.append({"rank": rank, "driver": name, "driver_id": str(pilot["id"]),
                     "number": _integer(vehicle.get("number"), 0, 99),
                     "team": _text(vehicle.get("manufacturer")),
                     "tyre": None, "tyre_laps": None, "pits": None,
                     "in_pit": False, "gap": None, "interval": None,
                     "lap_time": None, "fastest_lap": None})
    rows.sort(key=lambda row: row["rank"])
    state = (session.get("status") or {}).get("type") or {}
    active = bool(rows) and state.get("state") == "in" and state.get("completed") is False
    finished = bool(rows) and state.get("state") == "post" and state.get("completed") is True
    kind = (session.get("type") or {}).get("abbreviation")
    url = f"https://www.espn.com/f1/results/_/id/{event['id']}"
    snapshot = {"active": active, "configured": True, "drivers": rows if active else [],
                "session": _KINDS[kind], "state": "LIVE" if active else "FINISHED",
                "provider": "ESPN F1", "source_url": url,
                "event": _text(event.get("name")), "positions_only": True,
                "updated_at": now.isoformat(), "event_id": event["id"], "fixture_id": session["id"],
                "refresh_seconds": 30 if active else 300}
    if finished:
        snapshot["completed"] = {"available": True, "authorized": True,
            "kind": "qualifying" if kind == "Qual" else "race",
            "rows": [{"rank": r["rank"], "driver": r["driver"], "driver_id": r["driver_id"],
                      "number": str(r["number"]) if r["number"] is not None else "",
                      "team": r["team"] or "", "q1": None, "q2": None, "q3": None,
                      "time": "—"} for r in rows],
            "provider": "ESPN F1", "official_url": url, "positions_only": True}
    return snapshot


def espn_f1_timing(fetch=None, now=None):
    now = now or datetime.now(timezone.utc)
    with _lock:
        moment = time.monotonic()
        if (_cache["snapshot"] is not None and _cache["day"] == now.date()
                and moment < _cache["expires"]):
            return attach_timing(_cache["snapshot"])

        def request(url, params=None):
            if fetch:
                return fetch(url, params or {})
            with httpx.Client(timeout=5, follow_redirects=False, trust_env=False) as client:
                response = client.get(url, params=params)
                response.raise_for_status()
                body = response.json()
            if not isinstance(body, dict):
                raise ValueError("Invalid ESPN response")
            return body

        snapshot = {"active": False, "configured": True, "drivers": [], "provider": "ESPN F1"}
        ttl = 120
        try:
            body = request(SCOREBOARD, {"dates": now.strftime("%Y%m%d")})
            chosen = select_session(body, now)
            if chosen:
                event, session = chosen
                # Construct from numeric IDs. Never follow arbitrary $ref URLs.
                url = f"{CORE}/{event['id']}/competitions/{session['id']}"
                try:
                    core = request(url, {"lang": "en", "region": "us"})
                except (httpx.HTTPError, ValueError, TypeError):
                    core = {}
                snapshot = normalize_order(event, session, core, now)
                queue_timing(event, session, core, request)
                ttl = snapshot["refresh_seconds"]
            else:
                ttl = 300
        except (httpx.HTTPError, ValueError, TypeError, KeyError, AttributeError):
            snapshot["reason_code"] = "provider_unavailable"
        _cache.update(day=now.date(), snapshot=snapshot, expires=moment + ttl)
        return attach_timing(snapshot)

