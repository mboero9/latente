"""F1 session rankings using the existing server-side API-Sports subscription.

The provider's own Live status is required; a timetable is never a live feed.
Requests share the persisted F1 daily quota with the existing scheduler.
"""
from datetime import datetime, timezone
import logging
import math
import os
import threading
import time

import httpx

BASE = "https://v1.formula-1.api-sports.io"
PROVIDER = "API-Sports Formula 1"
_lock = threading.Lock()
_cache = {"expires": 0.0, "scope": None, "snapshot": None}
_status_cache = {"expires": 0.0, "key": None, "data": None}
logger = logging.getLogger("latente.f1")


class ProviderUnavailable(Exception):
    def __init__(self, code):
        self.code = code


def _integer(value, low=0, high=100000):
    try:
        n = float(value)
        if isinstance(value, bool) or not math.isfinite(n) or not n.is_integer():
            return None
        return int(n) if low <= n <= high else None
    except (TypeError, ValueError, OverflowError):
        return None


def _text(value, maximum=90):
    return value.strip()[:maximum] if isinstance(value, str) and value.strip() else None


def _response(body):
    if not isinstance(body, dict):
        raise ProviderUnavailable("invalid_response")
    errors = body.get("errors")
    if errors:
        # Never return raw provider errors, account details or credentials.
        description = str(errors).lower()
        if any(word in description for word in ("limit", "quota", "too many")):
            code = "quota_exhausted"
        elif any(word in description for word in ("subscription", "plan", "season", "access")):
            code = "plan_required"
        elif any(word in description for word in ("token", "key", "auth")):
            code = "authentication_failed"
        else:
            code = "provider_rejected"
        raise ProviderUnavailable(code)
    return body.get("response")


def current_session(races, now):
    """Only today's recent, provider-confirmed live F1 session is eligible."""
    eligible = []
    for race in races if isinstance(races, list) else []:
        if not isinstance(race, dict) or race.get("status") != "Live":
            continue
        if _integer(race.get("id"), 1) is None or race.get("season") != now.year:
            continue
        kind = race.get("type") or ""
        if kind not in {"Race", "Sprint", "1st Qualifying", "2nd Qualifying",
                        "3rd Qualifying", "1st Practice", "2nd Practice", "3rd Practice",
                        "1st Sprint Shootout", "2nd Sprint Shootout", "3rd Sprint Shootout"}:
            continue
        try:
            start = datetime.fromisoformat(str(race.get("date")).replace("Z", "+00:00"))
            if start.tzinfo is None or not -120 <= (now - start).total_seconds() <= 6 * 3600:
                continue
        except (ValueError, TypeError):
            continue
        eligible.append((start, race))
    return max(eligible, key=lambda item: item[0])[1] if eligible else None


def normalize_rankings(race, results, now):
    rows, ranks, drivers = [], set(), set()
    for item in results if isinstance(results, list) else []:
        if not isinstance(item, dict):
            continue
        source_race = item.get("race")
        if not isinstance(source_race, dict) or source_race.get("id") != race["id"]:
            continue
        pilot, team = item.get("driver") or {}, item.get("team") or {}
        if not isinstance(pilot, dict) or not isinstance(team, dict):
            continue
        rank = _integer(item.get("position"), 1, 30)
        name = _text(pilot.get("name"))
        ident = pilot.get("id") or name
        if rank is None or not name or rank in ranks or ident in drivers:
            continue
        ranks.add(rank)
        drivers.add(ident)
        timing = _text(item.get("time"), 36)
        is_race = race["type"] in {"Race", "Sprint"}
        gap = _text(item.get("gap"), 36)
        if is_race and rank > 1 and not gap and timing and timing.startswith("+"):
            gap = timing
        rows.append({
            "rank": rank, "number": _integer(pilot.get("number"), 0, 99),
            "driver": name, "team": _text(team.get("name")),
            "pits": _integer(item.get("pits"), 0, 99), "in_pit": False,
            "gap": gap, "interval": None,
            "lap_time": None if is_race else timing,
            "fastest_lap": None, "tyre": None, "tyre_laps": None,
        })
    rows.sort(key=lambda row: row["rank"])
    return {"active": bool(rows), "configured": True, "drivers": rows[:22],
            "session": race["type"], "state": "LIVE", "fixture_id": race["id"],
            "provider": PROVIDER, "updated_at": now.isoformat(),
            "total_laps": (race.get("laps") or {}).get("total")}


def api_sports_timing(fetch=None, reserve=None, now=None):
    """Cache a single shared classification, including negative provider responses."""
    key = (os.getenv("FORMULA1_API_KEY") or os.getenv("API_FOOTBALL_KEY") or "").strip()
    if not key:
        return {"active": False, "configured": False, "drivers": [],
                "provider": PROVIDER, "reason_code": "missing_key"}
    now = now or datetime.now(timezone.utc)
    scope = (key, now.date())
    with _lock:
        moment = time.monotonic()
        if _cache["scope"] == scope and moment < _cache["expires"]:
            return dict(_cache["snapshot"])

        def request(endpoint, params=None):
            if fetch:
                return _response(fetch(endpoint, params or {}))
            with httpx.Client(timeout=6, trust_env=False, follow_redirects=False) as client:
                response = client.get(BASE + "/" + endpoint, params=params,
                                      headers={"x-apisports-key": key})
                if response.status_code in {401, 403}:
                    raise ProviderUnavailable("authentication_failed")
                if response.status_code == 429:
                    raise ProviderUnavailable("quota_exhausted")
                response.raise_for_status()
                return _response(response.json())

        snapshot = {"active": False, "configured": True, "drivers": [], "provider": PROVIDER}
        ttl, plan = 900, None
        try:
            if (_status_cache["key"] == key and moment < _status_cache["expires"]):
                status = _status_cache["data"]
            else:
                status = request("status")
                if not isinstance(status, dict):
                    raise ProviderUnavailable("invalid_response")
                # Keep only plan/quota metadata, never the returned account identity.
                status = {"subscription": status.get("subscription") or {},
                          "requests": status.get("requests") or {}}
                _status_cache.update(key=key, data=status, expires=moment + 3600)
            subscription = status.get("subscription") or {}
            plan = _text(subscription.get("plan"), 30)
            limit = _integer((status.get("requests") or {}).get("limit_day"), 1)
            used = _integer((status.get("requests") or {}).get("current")) or 0
            if subscription.get("active") is False:
                raise ProviderUnavailable("plan_required")
            if limit is None:
                raise ProviderUnavailable("invalid_response")
            paid = limit > 100
            cap = min(5000 if paid else 90, max(0, limit - (100 if paid else 10)))
            if used >= cap:
                raise ProviderUnavailable("quota_exhausted")
            if reserve is None:
                from .sports_scheduler import reserve_quota
                reserve = reserve_quota

            def metered(endpoint, params):
                if not reserve("f1", cap=cap):
                    raise ProviderUnavailable("quota_exhausted")
                return request(endpoint, params)

            races = metered("races", {"date": now.date().isoformat()})
            if not isinstance(races, list):
                raise ProviderUnavailable("invalid_response")
            session = current_session(races, now)
            if session:
                results = metered("rankings/races", {"race": session["id"]})
                if not isinstance(results, list):
                    raise ProviderUnavailable("invalid_response")
                snapshot = normalize_rankings(session, results, now)
                if not snapshot["active"]:
                    snapshot["reason_code"] = "awaiting_rankings"
                ttl = 45 if paid else 300
            else:
                snapshot["reason_code"] = "no_live_session"
                # During gaps between Q1/Q2/Q3, check sooner, within the daily cap.
                same_day = any(isinstance(r, dict) and r.get("season") == now.year for r in races)
                ttl = (60 if paid else 300) if same_day else 3600
        except ProviderUnavailable as exc:
            snapshot["reason_code"] = exc.code
            ttl = 3600 if exc.code in {"plan_required", "authentication_failed", "quota_exhausted"} else 120
            logger.info("f1_api_sports_unavailable reason=%s plan=%s", exc.code, plan)
        except (httpx.HTTPError, ValueError, TypeError, KeyError, AttributeError):
            snapshot["reason_code"] = "provider_unavailable"
            ttl = 120
        snapshot["plan"] = plan
        snapshot["refresh_seconds"] = ttl
        _cache.update(scope=scope, snapshot=snapshot, expires=moment + ttl)
        return dict(snapshot)
