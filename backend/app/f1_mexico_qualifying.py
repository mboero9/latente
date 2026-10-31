"""Mexico City 2026 F1 qualifying, sourced only from the licensed API-Sports provider.

Assemble Q1/Q2/Q3 without inventing a starting order. Qualifying order is not
the official race grid: penalties may move drivers after scrutineering.
All network calls are server-side and share the existing persistent F1 quota.
"""
from datetime import datetime, timezone
import os
import threading
import time

import httpx

from .f1_api_sports import BASE, PROVIDER, ProviderUnavailable, _integer, _response

SOURCE = "https://www.formula1.com/en/results/2026/races/1298/mexico/qualifying"
START = datetime.fromisoformat("2026-10-31T20:30:00+00:00")
END = datetime.fromisoformat("2026-11-02T03:00:00+00:00")
STAGES = {"1st Qualifying": "q1", "2nd Qualifying": "q2", "3rd Qualifying": "q3"}
_lock = threading.Lock()
_cache = {"until": 0.0, "data": None}


def _empty(reason="awaiting_provider"):
    return {
        "event": "Gran Premio de Ciudad de México 2026",
        "available": False, "stage": None, "final": False,
        "grid_confirmed": False, "rows": [], "provider": PROVIDER,
        "updated_at": None, "reason_code": reason, "official_url": SOURCE,
    }


def _date(value):
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return parsed if parsed.tzinfo is not None else None
    except (ValueError, TypeError):
        return None


def _finished(status):
    return str(status).strip().lower() in {"finished", "completed", "ended"}


def _normalize(rows, race_id):
    """Return distinct driver records, with only provider-reported positions and times."""
    result, seen = {}, set()
    for item in rows if isinstance(rows, list) else []:
        if not isinstance(item, dict):
            continue
        race = item.get("race")
        if isinstance(race, dict) and _integer(race.get("id"), 1) != race_id:
            continue
        pilot = item.get("driver") or {}
        team = item.get("team") or {}
        if not isinstance(pilot, dict) or not isinstance(team, dict):
            continue
        name = pilot.get("name")
        pos = _integer(item.get("position"), 1, 22)
        if not isinstance(name, str) or not name.strip() or pos is None or pos in seen:
            continue
        key = _integer(pilot.get("id"), 1)
        if key is None:
            key = name.strip().casefold()
        if key in result:
            continue
        elapsed = item.get("time")
        elapsed = str(elapsed).strip()[:22] if elapsed is not None else ""
        seen.add(pos)
        result[key] = {
            "driver": name.strip()[:85], "team": str(team.get("name") or "")[:75],
            "number": _integer(pilot.get("number"), 0, 99),
            "position": pos, "time": elapsed or None,
        }
    return result


def assemble(stages, statuses=None, grid=None):
    """Q3 top 10, Q2 eliminated 11–16, Q1 eliminated 17–22.

    While a session is active, use its current ranking as a provisional order;
    absent drivers/times are never filled with a guessed value.
    """
    statuses = statuses or {}
    q1 = stages.get("q1") or {}
    q2 = stages.get("q2") or {}
    q3 = stages.get("q3") or {}
    current = "q3" if q3 else "q2" if q2 else "q1" if q1 else None
    if not current:
        return []
    base = q1 if current == "q1" else q2 if current == "q2" else q3
    ranking = []
    for driver_id, data in base.items():
        pos = data["position"]
        if (current == "q3" and pos > 10) or (current == "q2" and pos > 16):
            continue
        ranking.append((pos, driver_id))
    if current in ("q2", "q3"):
        for driver_id, data in q2.items():
            if current == "q3" and 11 <= data["position"] <= 16:
                ranking.append((data["position"], driver_id))
        for driver_id, data in q1.items():
            if data["position"] >= 17:
                ranking.append((data["position"], driver_id))
    # No guessed positions for missing stage results; deduplicate across snapshots.
    used_ids, used_positions = set(), set()
    output = []
    grid_by_name = {
        str(row.get("driver") or "").strip().casefold(): row["rank"]
        for row in (grid or [])
        if isinstance(row, dict) and _integer(row.get("rank"), 1, 22) is not None
    }
    for pos, driver_id in sorted(ranking):
        if pos in used_positions or driver_id in used_ids:
            continue
        used_positions.add(pos)
        used_ids.add(driver_id)
        data = q3.get(driver_id) or q2.get(driver_id) or q1.get(driver_id)
        if not data:
            continue
        name = data["driver"]
        output.append({
            "rank": pos, "grid_rank": grid_by_name.get(name.casefold()),
            "driver": name, "team": data["team"], "number": data["number"],
            "q1": (q1.get(driver_id) or {}).get("time"),
            "q2": (q2.get(driver_id) or {}).get("time"),
            "q3": (q3.get(driver_id) or {}).get("time"),
            "best": data.get("time"),
        })
    # Do not claim a complete grid from a partial live session.
    return output


def mexico_qualifying(now=None, fetch=None, reserve=None):
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("now must be timezone aware")
    if not START <= now <= END:
        return _empty("outside_event_window")
    key = (os.getenv("FORMULA1_API_KEY") or os.getenv("API_FOOTBALL_KEY") or "").strip()
    if not key:
        return _empty("missing_key")

    with _lock:
        clock = time.monotonic()
        if fetch is None and clock < _cache["until"] and _cache["data"] is not None:
            return dict(_cache["data"])

        def request(endpoint, params=None):
            if fetch:
                return _response(fetch(endpoint, params or {}))
            with httpx.Client(timeout=7, trust_env=False, follow_redirects=False) as client:
                response = client.get(BASE + "/" + endpoint, params=params,
                                      headers={"x-apisports-key": key})
                if response.status_code in (401, 403):
                    raise ProviderUnavailable("authentication_failed")
                if response.status_code == 429:
                    raise ProviderUnavailable("quota_exhausted")
                response.raise_for_status()
                return _response(response.json())

        if reserve is None:
            from .sports_scheduler import reserve_quota
            reserve = reserve_quota
        snapshot = _empty()
        ttl = 240
        try:
            status = request("status")
            if not isinstance(status, dict):
                raise ProviderUnavailable("invalid_response")
            subscription = status.get("subscription") or {}
            limits = status.get("requests") or {}
            limit = _integer(limits.get("limit_day"), 1)
            consumed = _integer(limits.get("current")) or 0
            if subscription.get("active") is False:
                raise ProviderUnavailable("plan_required")
            if limit is None:
                raise ProviderUnavailable("invalid_response")
            cap = min(5000 if limit > 100 else 65,
                      max(0, limit - (100 if limit > 100 else 35)))
            if consumed >= cap:
                raise ProviderUnavailable("quota_exhausted")

            def metered(endpoint, params):
                if not reserve("f1", cap=cap):
                    raise ProviderUnavailable("quota_exhausted")
                return request(endpoint, params)

            races = metered("races", {"date": "2026-10-31"})
            if not isinstance(races, list):
                raise ProviderUnavailable("invalid_response")
            qualifying = {}
            for race in races:
                if not isinstance(race, dict) or race.get("type") not in STAGES:
                    continue
                event = race.get("competition") or {}
                event_name = str(event.get("name") or "") if isinstance(event, dict) else ""
                race_at = _date(race.get("date"))
                race_id = _integer(race.get("id"), 1)
                if (race_id is None or race.get("season") != 2026
                        or race_at is None or race_at.date().isoformat() not in
                        {"2026-10-31", "2026-11-01"}
                        or not any(word in event_name.lower() for word in ("mexic", "méxic"))):
                    continue
                qualifying[STAGES[race["type"]]] = race
            if not qualifying:
                raise ProviderUnavailable("awaiting_session")
            stages = {}
            for stage in ("q1", "q2", "q3"):
                race = qualifying.get(stage)
                if not race:
                    continue
                raw = metered("rankings/races", {"race": race["id"]})
                if not isinstance(raw, list):
                    continue
                stages[stage] = _normalize(raw, race["id"])
            q3_finished = bool(qualifying.get("q3") and _finished(qualifying["q3"].get("status")))
            # After Q3, prefer the separately published race grid once all 22
            # grid positions are actually available from the existing provider.
            grid_rows = []
            if q3_finished and fetch is None:
                from .f1_race_grid import current_race_grid
                published = current_race_grid(now=now)
                weekend = published.get("weekend") or {}
                grid = published.get("completed") or {}
                candidates = grid.get("rows") or []
                if (grid.get("grid") and any(word in str(weekend.get("event") or "").lower() for word in ("mexic", "méxic"))
                        and len(candidates) == 22
                        and {r.get("rank") for r in candidates} == set(range(1, 23))):
                    grid_rows = candidates
            rows = assemble(stages, grid=grid_rows)
            complete = q3_finished and len(rows) == 22 and all(stages.get(s) for s in ("q1", "q2", "q3"))
            grid_confirmed = bool(grid_rows and sum(r["grid_rank"] is not None for r in rows) == 22)
            live_stage = next((stage for stage in ("q3", "q2", "q1")
                               if qualifying.get(stage, {}).get("status") == "Live"), None)
            stage = live_stage or ("q3" if stages.get("q3") else "q2" if stages.get("q2") else "q1")
            snapshot.update({
                "available": bool(rows), "rows": rows, "stage": stage,
                "final": complete, "grid_confirmed": grid_confirmed,
                "updated_at": now.isoformat(),
                "reason_code": None if rows else "awaiting_rankings",
            })
            ttl = 900 if grid_confirmed else 300 if complete else (90 if live_stage and limit > 100 else 240)
        except ProviderUnavailable as exc:
            snapshot["reason_code"] = exc.code
            ttl = 600 if exc.code in ("quota_exhausted", "plan_required") else 180
        except (httpx.HTTPError, ValueError, TypeError, KeyError, AttributeError):
            snapshot["reason_code"] = "provider_unavailable"
            ttl = 180
        if not snapshot["available"] and _cache["data"] and _cache["data"].get("available"):
            snapshot = dict(_cache["data"], stale=True)
        if fetch is None:
            _cache.update(data=snapshot, until=clock + ttl)
        return dict(snapshot)
