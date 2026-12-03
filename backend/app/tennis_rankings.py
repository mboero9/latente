"""Dated ATP rankings refreshed by the existing worker; readers only query DB."""
import math
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

import httpx

from .db import session_scope
from .ingest import upsert
from .models import SportSnapshot, utcnow
from .provider import aware
from .public_sports import _get

URL = "https://site.api.espn.com/apis/site/v2/sports/tennis/atp/rankings"


def normalize(payload, now=None):
    now = now or utcnow()
    group = next((r for r in payload.get("rankings", []) if r.get("type") == "atp"), None)
    if not group:
        raise ValueError("ATP singles unavailable")
    stamp = datetime.fromisoformat(group["update"].replace("Z", "+00:00"))
    if stamp.tzinfo is None or stamp > now + timedelta(minutes=5):
        raise ValueError("Invalid ranking date")
    players = []
    for row in group.get("ranks", []):
        rank, points = row.get("current"), row.get("points")
        if type(rank) is not int or not 1 <= rank <= 15:
            continue
        athlete = row.get("athlete") or {}
        if not athlete.get("id") or not athlete.get("displayName"):
            raise ValueError("Missing ranked athlete")
        if isinstance(points, bool) or not isinstance(points, (int, float)) or not math.isfinite(points) or points < 0:
            raise ValueError("Invalid ATP points")
        profile = next((x.get("href", "") for x in athlete.get("links", []) if "playercard" in x.get("rel", [])), "")
        if urlsplit(profile).scheme != "https" or urlsplit(profile).hostname != "www.espn.com":
            raise ValueError("Invalid athlete profile")
        player = {"id": str(athlete["id"]), "rank": rank,
                  "previous": row.get("previous") if type(row.get("previous")) is int else rank,
                  "points": points, "name": athlete["displayName"],
                  "country": athlete.get("flagAltText") or "No informado", "profile": profile}
        photo = athlete.get("headshot")
        if isinstance(photo, dict): photo = photo.get("href")
        if isinstance(photo, str) and photo.startswith("https://a.espncdn.com/"):
            player["photo"] = photo
        players.append(player)
    players.sort(key=lambda x: x["rank"])
    if [r["rank"] for r in players] != list(range(1, 16)) or len({r["id"] for r in players}) != 15:
        raise ValueError("Incomplete ATP top 15")
    return {"players": players, "rankingDate": stamp.date().isoformat(),
            "source_updated_at": stamp.isoformat(), "rankingSource": URL,
            "rankingProvider": "ESPN · ATP individuales"}


def sync_once(fetch=_get):
    now = utcnow()
    with session_scope() as db:
        current = db.get(SportSnapshot, ("tennis", "rankings", "atp"))
        failed = db.get(SportSnapshot, ("tennis", "sync_diagnostic", "rankings:atp"))
        if current and aware(current.updated_at) > now - timedelta(hours=6):
            return {"attempts": 0, "updated": False}
        if failed and aware(failed.updated_at) > now - timedelta(hours=1):
            return {"attempts": 0, "updated": False}
    try:
        data = normalize(fetch(URL), now)
        with session_scope() as db:
            current = db.get(SportSnapshot, ("tennis", "rankings", "atp"))
            old = current.data[0] if current and current.data else {}
            if old.get("rankingDate", "") > data["rankingDate"]:
                raise ValueError("Provider ranking date regressed")
            upsert(db, SportSnapshot, {"sport": "tennis", "dataset": "rankings", "ref": "atp",
                "provider": "espn", "data": [data], "source_count": len(data["players"]),
                "updated_at": now, "note": "ATP singles; preserve provider ranking date."})
        return {"attempts": 1, "updated": True}
    except (httpx.HTTPError, ValueError, TypeError, KeyError):
        with session_scope() as db:
            upsert(db, SportSnapshot, {"sport": "tennis", "dataset": "sync_diagnostic", "ref": "rankings:atp",
                "provider": "espn", "data": [{"reason": "source_unavailable_or_invalid"}], "source_count": 1,
                "updated_at": now, "note": "Retry after cooldown; previous rankings preserved."})
        return {"attempts": 1, "updated": False}


def public_rankings():
    now = utcnow()
    with session_scope() as db:
        snap = db.get(SportSnapshot, ("tennis", "rankings", "atp"))
        if not snap or not snap.data:
            return {"available": False, "message": "Ranking ATP pendiente de actualización verificada."}
        data = dict(snap.data[0])
        checked = aware(snap.updated_at)
    stamp = datetime.fromisoformat(data["source_updated_at"])
    return {**data, "available": True, "checked_at": checked.isoformat(),
            "provider": "ESPN", "stale": now - stamp > timedelta(days=8)
            or now - checked > timedelta(hours=12)}
