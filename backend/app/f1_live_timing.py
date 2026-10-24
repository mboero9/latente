"""Licensed F1 live timing: optional Sportmonks Motorsport adapter.

No scraping of F1 Telemetry, unofficial F1 timing sockets, or use of OpenF1
non-commercial data on Latente. This source is separate from API-Football.
No paid request is sent until both the Motorsport token and an explicit
commercial-rights flag are configured.
"""
from datetime import datetime, timezone
import os
import threading
import time
import httpx

SOURCE_URL = "https://api.sportmonks.com/v3/motorsport/livescores"
_LIVE_STATES = {27: "LIVE", 18: "INTERRUPTED"}
_TYPES = {
    9708: "TIME", 9709: "PITSTOPS", 9710: "LAPS", 9711: "POSITION",
    9713: "STATUS", 9716: "FASTEST_LAP", 9729: "TYRE",
    9732: "GAP_TO_LEADER", 9733: "INTERVAL", 9738: "IN_PIT",
}
_MISSING = object()
_lock = threading.Lock()
_cache = {"expires": 0.0, "snapshot": None}


def _number(value):
    try:
        if value is None or isinstance(value, bool):
            return None
        number = float(value)
        return int(number) if number.is_integer() else number
    except (TypeError, ValueError, OverflowError):
        return None


def _details(items):
    values = {}
    for detail in items if isinstance(items, list) else []:
        if not isinstance(detail, dict):
            continue
        kind = detail.get("type_id") or (detail.get("type") or {}).get("id")
        try:
            kind = _TYPES.get(int(kind)) if kind is not None else None
        except (ValueError, TypeError):
            kind = None
        kind = kind or str(detail.get("description") or
                           (detail.get("type") or {}).get("developer_name") or "").upper()
        if kind not in _TYPES.values():
            continue
        value = detail.get("result", _MISSING)
        if value is _MISSING:
            value = detail.get("data", _MISSING)
        if value is _MISSING:
            value = detail.get("value")
        values[kind] = value
    return values


def _extract_value(value, keys):
    if isinstance(value, dict):
        for key in keys:
            if key in value:
                return value[key]
        return None
    return value


def _label(value, keys):
    data = _extract_value(value, keys)
    return str(data)[:36] if isinstance(data, (str, int, float)) and not isinstance(data, bool) else None


def normalize_live_timing(fixtures, now=None):
    """Only actual F1 live/interrupted session records can produce positions."""
    now = now or datetime.now(timezone.utc)
    if not isinstance(fixtures, list):
        return {"active": False, "session": None, "drivers": []}
    for race in fixtures:
        if not isinstance(race, dict) or race.get("sport_id") != 2:
            continue
        if race.get("league_id") != 3468:
            continue
        state = _LIVE_STATES.get(race.get("state_id"))
        if not state:
            continue
        start = _number(race.get("starting_at_timestamp"))
        # A stale replay of a previously live event is never called LIVE.
        if start is None or not (-120 <= now.timestamp() - start <= 6 * 3600):
            continue
        rows = []
        # Only 2026: reuse the previously verified driver/team roster for
        # team labels when Sportmonks supplies just a team_id. Live provider
        # team names always override the archived roster.
        if now.year == 2026:
            from .f1_driver_media_2026 import saved_2026_media
            known_teams = {entry["driver_number"]: entry["team_name"]
                           for entry in saved_2026_media()}
        else:
            known_teams = {}
        all_results = {}
        for result in race.get("results") or []:
            if not isinstance(result, dict):
                continue
            player = result.get("participant_id")
            if player is not None:
                all_results.setdefault(player, []).append(result)
        for lineup in race.get("lineups") or []:
            if not isinstance(lineup, dict):
                continue
            ident = lineup.get("player_id")
            values = _details(all_results.get(ident, []))
            values.update(_details(lineup.get("details") or []))
            position = _number(_extract_value(values.get("POSITION"), ("position", "value")))
            if position is None or not 1 <= position <= 30 or int(position) != position:
                continue
            tyres = values.get("TYRE")
            compound = _label(tyres, ("compound", "tyre", "name"))
            age = _number(_extract_value(tyres, ("age", "laps", "tyre_age"))) if isinstance(tyres, dict) else None
            tyre = str(compound).upper() if compound and str(compound).upper() in {
                "SOFT", "MEDIUM", "HARD", "INTERMEDIATE", "WET",
            } else None
            name = lineup.get("driver_name") or (lineup.get("driver") or {}).get("name")
            if not isinstance(name, str) or not name.strip():
                continue
            rows.append({
                "rank": int(position),
                "number": lineup.get("driver_number"),
                "driver": name.strip()[:90],
                "team": ((lineup.get("team") or {}).get("name") if isinstance(lineup.get("team"), dict)
                         else lineup.get("team_name")) or known_teams.get(lineup.get("driver_number")),
                "tyre": tyre, "tyre_laps": age,
                "pits": _number(_extract_value(values.get("PITSTOPS"), ("pitstops", "number", "count", "value"))),
                "in_pit": _extract_value(values.get("IN_PIT"), ("in_pit", "value")) is True,
                "gap": _label(values.get("GAP_TO_LEADER"), ("gap", "value", "gap_to_leader")),
                "interval": _label(values.get("INTERVAL"), ("interval", "value")),
                "lap_time": _label(values.get("TIME"), ("time", "value")),
                "fastest_lap": _label(values.get("FASTEST_LAP"), ("time", "lap_time", "value")),
            })
        rows.sort(key=lambda x: (x["rank"], x["driver"]))
        # Reject a partially cached classification with no valid positions.
        if not rows:
            continue
        return {"active": True, "session": str(race.get("name") or "Race")[:80],
                "state": state, "drivers": rows[:22], "fixture_id": race.get("id"),
                "total_laps": race.get("length"), "updated_at": now.isoformat(),
                "provider": "Sportmonks Motorsport v3"}
    return {"active": False, "session": None, "drivers": [], "provider": "Sportmonks Motorsport v3"}


def f1_live_timing(fetch=None):
    """One server-side request per 15s live / 120s idle for all site visitors."""
    token = os.getenv("SPORTMONKS_MOTORSPORT_TOKEN", "").strip()
    approved = os.getenv("F1_LIVE_COMMERCIAL_APPROVED", "").lower() == "true"
    if not token or not approved:
        return {"active": False, "configured": False, "drivers": [],
                "reason": "Provider comercial de tiempos en vivo pendiente de habilitación"}
    with _lock:
        moment = time.monotonic()
        if _cache["snapshot"] is not None and moment < _cache["expires"]:
            return dict(_cache["snapshot"])
        try:
            if fetch is None:
                with httpx.Client(timeout=8, trust_env=False, follow_redirects=False) as client:
                    response = client.get(SOURCE_URL, params={
                        "api_token": token, "include": "lineups.details;results",
                    }, headers={"Accept": "application/json", "User-Agent": "Latente/1.0"})
                    response.raise_for_status()
                    body = response.json()
            else:
                body = fetch()
            if not isinstance(body, dict) or not isinstance(body.get("data"), list):
                raise ValueError("Unexpected provider response")
            snapshot = normalize_live_timing(body["data"])
            snapshot["configured"] = True
            if body.get("pagination", {}).get("has_more"):
                # Never claim complete classification from partial pages.
                snapshot = {"active": False, "configured": True, "drivers": [],
                            "reason": "Clasificación parcial; esperando datos completos"}
        except (httpx.HTTPError, ValueError, TypeError, KeyError, AttributeError):
            snapshot = {"active": False, "configured": True, "drivers": [],
                        "reason": "Datos en vivo temporalmente no disponibles"}
        _cache["snapshot"] = snapshot
        _cache["expires"] = moment + (15 if snapshot["active"] else 120)
        return dict(snapshot)
