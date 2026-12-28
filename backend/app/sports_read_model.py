"""Read verified API-Sports snapshots without provider calls or mixed IDs."""
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from sqlalchemy import select
from .db import session_scope
from .models import SportSnapshot
from .provider import aware

LEAGUES = {"nba": "NBA", "nhl": "NHL", "nfl": "NFL", "mlb": "MLB"}
TZ = ZoneInfo("America/Argentina/Buenos_Aires")
FINAL = {"ft", "aot", "ap", "finished", "final", "ended", "after over time",
         "after extra time", "after penalties", "game finished", "after overtime", "final/ot"}
LIVE = {"live", "in progress", "q1", "q2", "q3", "q4", "ot", "ht", "bt"}


def snapshot_scoreboard(sport, day=None, *, before=1, after=1):
    families = ("nba", "basketball") if sport == "nba" else (sport,)
    feeds = [result for family in families
             if (result := _snapshot_scoreboard(sport, day, before=before, after=after, family=family))]
    if len(feeds) == 2:
        from .nba_live import reconcile
        return reconcile(feeds[0], feeds[1], [], datetime.now(timezone.utc))
    return feeds[0] if feeds else None


def _snapshot_scoreboard(sport, day=None, *, before=1, after=1, family=None):
    if sport not in LEAGUES:
        return None
    requested = date.fromisoformat(day) if day else datetime.now(TZ).date()
    first, last = requested - timedelta(days=before), requested + timedelta(days=after)
    now = datetime.now(timezone.utc)
    games = {}
    stamps, expired = [], []
    with session_scope() as db:
        snapshots = db.scalars(select(SportSnapshot).where(
            SportSnapshot.sport == (family or sport),
            SportSnapshot.dataset.in_(("games", "nba_games") if sport == "nba" else ("games",)),
            SportSnapshot.provider == "api_sports",
            SportSnapshot.ref >= first.isoformat(), SportSnapshot.ref <= last.isoformat()
        ).order_by(SportSnapshot.updated_at))
        for snap in snapshots:
            stamp = aware(snap.updated_at)
            for row in snap.data or []:
                if not isinstance(row, dict) or row.get("id") is None:
                    continue
                # Hockey/baseball date snapshots contain many leagues.
                # Only the provider's exact competition label is accepted.
                if str(row.get("league") or "").upper() != LEAGUES[sport]:
                    continue
                if not row.get("home") or not row.get("away"):
                    continue
                try:
                    at = datetime.fromisoformat(str(row["date"]).replace("Z", "+00:00"))
                    if at.tzinfo is None:
                        continue
                except (KeyError, TypeError, ValueError):
                    continue
                if not first <= at.astimezone(TZ).date() <= last:
                    continue
                state = str(row.get("status") or "").lower().strip()
                complete = state in FINAL and all(type(row.get(k)) is int
                                                for k in ("home_score", "away_score"))
                ident = f"apisports-{family or sport}-{row['id']}"
                games[ident] = {**row, "id": ident, "provider_id": str(row["id"]),
                    "provider": "API-Sports", "completed": complete,
                    "state": "post" if complete else "in" if state in LIVE else "pre",
                    "updated_at": stamp.isoformat()}
                if sport == "nba" and not complete:
                    from .nba_live import nba_status
                    phase, period = nba_status(state)
                    if phase:
                        games[ident]["state"] = phase
                    if period:
                        games[ident]["period"] = period
                stamps.append(stamp)
                ttl = 86400 if complete or at > now else (300 if sport == "nba" else 7200)
                expired.append((now - stamp).total_seconds() > ttl)
    if not games:
        return None
    oldest = min(stamps)
    return {"available": True, "sport": sport, "provider": "API-Sports",
            "games": sorted(games.values(), key=lambda g: (g["date"], g["id"])),
            "from": first.isoformat(), "to": last.isoformat(),
            "updated_at": oldest.isoformat(),
            "stale": any(expired),
            "partial": True, "message": "Cobertura de las instantáneas verificadas disponibles."}
