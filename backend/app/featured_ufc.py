"""Status of the explicitly selected Vallejos–Sterling feature; shared cache."""
from datetime import datetime, timezone
import threading
import time

import httpx

EVENT_ID = "600061665"
FIGHT_ID = "401927850"
ATHLETES = {"3031559", "5145681"}
START = datetime(2026, 11, 21, 3, tzinfo=timezone.utc)
END = datetime(2026, 11, 22, 3, tzinfo=timezone.utc)
SOURCE = "https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard"
_lock = threading.Lock()
_cache = {"expires": 0., "data": None}


def normalize_status(body, now):
    result = {"id": FIGHT_ID, "state": "unconfirmed", "completed": False,
              "updated_at": now.isoformat()}
    for event in body.get("events") or []:
        if str(event.get("id")) != EVENT_ID:
            continue
        for fight in event.get("competitions") or []:
            if str(fight.get("id")) != FIGHT_ID:
                continue
            if {str(row.get("id")) for row in fight.get("competitors") or []} != ATHLETES:
                continue
            status = (fight.get("status") or {}).get("type") or {}
            state, done = status.get("state"), status.get("completed")
            name = str(status.get("name") or "").upper()
            if "CANCEL" in name or "POSTPON" in name:
                result.update(state="cancelled", completed=True)
            elif state == "post" and done is True:
                result.update(state="post", completed=True)
            elif state in {"pre", "in"} and done is False:
                result["state"] = state
            return result
    return result


def featured_ufc(now=None, fetch=None):
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("now must be timezone-aware")
    if not START <= now < END:
        return {"id": FIGHT_ID, "state": "expired", "completed": False,
                "updated_at": now.isoformat()}
    with _lock:
        tick = time.monotonic()
        if _cache["data"] is not None and (tick < _cache["expires"] or _cache["data"]["completed"]):
            return dict(_cache["data"])
        try:
            if fetch:
                body = fetch()
            else:
                with httpx.Client(timeout=4, trust_env=False, follow_redirects=False) as client:
                    response = client.get(SOURCE, params={"dates": "20261121"})
                    response.raise_for_status()
                    body = response.json()
            data = normalize_status(body, now)
        except (httpx.HTTPError, ValueError, TypeError, KeyError, AttributeError):
            data = {"id": FIGHT_ID, "state": "unconfirmed", "completed": False,
                    "updated_at": now.isoformat()}
        _cache.update(data=data, expires=tick + (15 if data["state"] == "in" else 60))
        return dict(data)
