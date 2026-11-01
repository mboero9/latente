"""Bounded API-Sports F1 race grid for the current and remaining Grands Prix.

Only provider-reported grid positions are published; a timetable never
implies a classification or a session running. All requests are cached and
metered through the existing persistent F1 quota.
"""
from datetime import datetime, timezone
import os
import threading
import time

import httpx

from .f1_api_sports import BASE, PROVIDER, ProviderUnavailable, _integer, _response

_lock = threading.Lock()
_cache = {"expires": 0., "year": None, "data": None}


def _race_time(item):
    try:
        value = datetime.fromisoformat(str(item.get("date", "")).replace("Z", "+00:00"))
        return value if value.tzinfo is not None else None
    except (ValueError, TypeError):
        return None


def nearest_race(races, now):
    """Select only current-season GP races, never an older session or sprint."""
    eligible = []
    for item in races if isinstance(races, list) else []:
        if not isinstance(item, dict) or item.get("type") != "Race":
            continue
        start = _race_time(item)
        ident = _integer(item.get("id"), 1)
        if (start is None or ident is None or item.get("season") != now.year
                or item.get("status") not in {"Scheduled", "Live"}):
            continue
        seconds = (start - now).total_seconds()
        if -2 * 3600 <= seconds <= 72 * 3600:
            eligible.append((start, item))
    return min(eligible, key=lambda entry: entry[0])[1] if eligible else None


def grid_rows(rows, race_id):
    """Require enough distinct, verified starters for a useful published grid."""
    result, seen = [], set()
    for item in rows if isinstance(rows, list) else []:
        if not isinstance(item, dict) or _integer(item.get("race_id"), 1) != race_id:
            continue
        position = _integer(item.get("position"), 1, 30)
        driver = item.get("driver") or {}
        team = item.get("team") or {}
        if not isinstance(driver, dict) or not isinstance(team, dict):
            continue
        name = driver.get("name")
        team_name = team.get("name")
        if (position is None or position in seen
                or not isinstance(name, str) or not name.strip()
                or not isinstance(team_name, str) or not team_name.strip()):
            continue
        seen.add(position)
        photo = driver.get("image")
        if not (isinstance(photo, str) and
                photo.startswith("https://media.api-sports.io/formula-1/drivers/")):
            photo = None
        result.append({
            "rank": position, "driver": name.strip()[:85],
            "number": str(driver.get("number") or "")[:3],
            "team": team_name.strip()[:80],
            "photo": photo,
            "q1": None, "q2": None, "q3": None,
            "time": str(item.get("time") or "—")[:30],
        })
    result.sort(key=lambda row: row["rank"])
    return result if len(result) >= 10 and result[0]["rank"] == 1 else []


def current_race_grid(now=None, fetch=None, reserve=None):
    """Cached season-wide schedule + grid. Never contact providers without a key."""
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("now must be timezone-aware")
    key = (os.getenv("FORMULA1_API_KEY") or os.getenv("API_FOOTBALL_KEY") or "").strip()
    if not key:
        return {"weekend": None, "completed": None}
    with _lock:
        moment = time.monotonic()
        if _cache["year"] == now.year and _cache["data"] is not None and moment < _cache["expires"]:
            return dict(_cache["data"])

        def request(endpoint, params=None):
            if fetch is not None:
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

        result = {"weekend": None, "completed": None, "race_finished": False}
        ttl = 3600
        try:
            status = request("status")
            if not isinstance(status, dict) or (status.get("subscription") or {}).get("active") is False:
                raise ProviderUnavailable("plan_required")
            requests = status.get("requests") or {}
            day_limit = _integer(requests.get("limit_day"), 1)
            consumed = _integer(requests.get("current")) or 0
            if day_limit is None:
                raise ProviderUnavailable("invalid_response")
            cap = min(5000 if day_limit > 100 else 65,
                      max(0, day_limit - (100 if day_limit > 100 else 35)))
            if consumed >= cap or not reserve("f1", cap=cap):
                raise ProviderUnavailable("quota_exhausted")
            races = request("races", {"season": now.year, "type": "Race"})
            if not isinstance(races, list):
                raise ProviderUnavailable("invalid_response")
            # An actual provider-finished race replaces the mobile home takeover
            # immediately, even before the scheduled two-hour window has ended.
            result["race_finished"] = any(
                isinstance(item, dict) and item.get("type") == "Race"
                and item.get("season") == now.year
                and item.get("status") in {"Finished", "Completed", "Ended"}
                and (started := _race_time(item)) is not None
                and 0 <= (now - started).total_seconds() <= 4 * 3600
                for item in races
            )
            race = nearest_race(races, now)
            if race:
                starts = _race_time(race)
                remaining = (starts - now).total_seconds()
                competition = race.get("competition") or {}
                event = competition.get("name") if isinstance(competition, dict) else None
                event = (event.strip()[:90] if isinstance(event, str) and event.strip()
                         else "Formula 1 Grand Prix")
                when = "upcoming" if remaining > 0 else "scheduled_window"
                session = {
                    "kind": "race", "number": None,
                    "start_at": starts.isoformat(),
                    "end_at": datetime.fromtimestamp(starts.timestamp() + 7200,
                                                        tz=timezone.utc).isoformat(),
                    "status": when,
                }
                result["weekend"] = {
                    "event": event, "session": session, "next_session": None,
                    "official_schedule_source": f"https://www.formula1.com/en/racing/{now.year}",
                    "schedule_is_live_confirmation": False,
                }
                # Only query the grid close to the race. It can change with
                # penalties, so recheck it periodically until the start.
                if 0 < remaining <= 30 * 3600 and reserve("f1", cap=cap):
                    raw = request("rankings/startinggrid", {"race": race["id"]})
                    grid = grid_rows(raw, race["id"])
                    if grid:
                        result["completed"] = {
                            "available": True, "authorized": True,
                            "kind": "qualifying", "rows": grid,
                            "grid": True, "provider": PROVIDER,
                            "official_url": f"https://www.formula1.com/en/racing/{now.year}",
                        }
                ttl = 180 if remaining <= 0 else (1800 if remaining <= 30 * 3600 else 7200)
            else:
                ttl = 7200
        except (ProviderUnavailable, httpx.HTTPError, ValueError, TypeError,
                KeyError, AttributeError):
            # Provider rejection, empty responses and outages never become
            # fabricated grid places. Preserve the last valid cached grid.
            if _cache["year"] == now.year and _cache["data"] is not None:
                result = _cache["data"]
            ttl = 600
        _cache.update(expires=moment + ttl, year=now.year, data=result)
        return dict(result)
