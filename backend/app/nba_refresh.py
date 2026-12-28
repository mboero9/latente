"""Priority NBA matchday ingest, independent of historical sport rotation.

API-NBA and API-Basketball are separate subscriptions. Use only documented
endpoints, the existing credentials, and the persisted quota. Never replace
a good snapshot with a rejected response, or poll from a page request.
"""
from datetime import timedelta, timezone
import logging
from sqlalchemy import select
from .db import session_scope
from .models import SportSnapshot
from .provider import aware
from .sports_scheduler import reserve_quota, persist_snapshot
from .sports_sources import api_key, extract, normalize_games, SourceUnavailable
from .ingest import upsert
from .nba_live import instant

LOG = logging.getLogger("latente.nba_refresh")
CAP = 80  # separate per API; leaves 20 of the documented 100 free requests
BLOCKED = {"subscription", "missing_key", "http_401", "http_403", "http_429", "quota"}


def matchdays(now):
    # Provider dates and Argentine evening can straddle UTC midnight.
    utc = now.astimezone(timezone.utc)
    days = [utc.date().isoformat()]
    if utc.hour < 9:
        days.append((utc.date() - timedelta(days=1)).isoformat())
    return days


def refresh_interval(rows, now):
    for row in rows or []:
        at = instant(row.get("date"))
        if not at:
            continue
        status = str(row.get("status") or "").strip().lower()
        if status in {"ft", "final", "finished", "game finished", "aot", "after overtime", "cancelled", "postponed"}:
            continue
        if now - timedelta(hours=5) <= at <= now + timedelta(minutes=15):
            return timedelta(minutes=5)
    return timedelta(minutes=30)


def _basketball_league():
    with session_scope() as db:
        catalog = db.get(SportSnapshot, ("basketball", "leagues", "catalog"))
        candidates = [row["id"] for row in (catalog.data if catalog else [])
                      if isinstance(row, dict) and type(row.get("id")) is int and
                      str(row.get("name", "")).strip().upper() == "NBA" and
                      str(row.get("country", "")).strip().lower() in {"usa", "united states", "united states of america"}]
    return candidates[0] if len(set(candidates)) == 1 else None


def _attempt(sport, day, now, fetch, league=None):
    dataset = "games" if sport == "nba" else "nba_games"
    diagnostic = f"{dataset}:{day}"
    with session_scope() as db:
        failure = db.get(SportSnapshot, (sport, "sync_diagnostic", diagnostic))
        if failure and failure.data:
            reason = failure.data[0].get("reason")
            blocked = reason in BLOCKED
            until = aware(failure.updated_at) + timedelta(minutes=60 if blocked else 10)
            if now < until:
                return "blocked" if blocked else "retry_later"
        # Also honor the product's latest auth/quota/subscription rejection,
        # including a different day, rather than repeating it at midnight.
        recent = db.scalars(select(SportSnapshot).where(
            SportSnapshot.sport == sport,
            SportSnapshot.dataset == "sync_diagnostic",
            SportSnapshot.ref.in_([f"{dataset}:{d}" for d in matchdays(now)]),
            SportSnapshot.updated_at > now - timedelta(hours=1)
        )).all()
        if any(s.data and s.data[0].get("reason") in BLOCKED for s in recent):
            return "blocked"
        previous = db.get(SportSnapshot, (sport, dataset, day))
        if previous and now - aware(previous.updated_at) < refresh_interval(previous.data, now):
            return "fresh" if previous.data else "empty"
    if not api_key(sport):
        return "blocked"
    if not reserve_quota(sport, cap=CAP):
        return "quota"
    params = {"date": day, "league": "standard" if sport == "nba" else league}
    try:
        rows = fetch(sport, "games", params)
        # The API-NBA date filter may be used without a redundant season
        # filter. Reject other leagues and malformed teams instead of
        # accidentally assigning summer league games to the NBA.
        if sport == "nba":
            rows = [r for r in rows if isinstance(r, dict) and
                    str(r.get("league") or "standard").lower() == "standard"]
        normalized = [row for row in normalize_games(sport, rows)
                      if str(row.get("league") or "").upper() == "NBA" and
                      row.get("home") not in (None, "", "Local") and
                      row.get("away") not in (None, "", "Visitante") and
                      instant(row.get("date"))]
        if rows and not normalized:
            raise SourceUnavailable("unrecognized matchday", "invalid_response")
        if not persist_snapshot(sport, dataset, day, normalized, len(rows)):
            raise SourceUnavailable("empty response would overwrite verified games", "invalid_response")
        with session_scope() as db:
            previous_failure = db.get(SportSnapshot, (sport, "sync_diagnostic", diagnostic))
            if previous_failure:
                db.delete(previous_failure)
        LOG.info("nba_matchday_updated product=%s day=%s games=%s", sport, day, len(normalized))
        return "updated" if normalized else "empty"
    except (SourceUnavailable, ValueError, TypeError, KeyError) as exc:
        reason = exc.code if isinstance(exc, SourceUnavailable) else "invalid_response"
        with session_scope() as db:
            upsert(db, SportSnapshot, {
                "sport": sport, "dataset": "sync_diagnostic", "ref": diagnostic,
                "provider": "api_sports", "data": [{"status": "unavailable", "reason": reason}],
                "source_count": 1, "updated_at": now,
                "note": "NBA matchday: provider unavailable; previous results retained.",
            })
        LOG.warning("nba_matchday_unavailable product=%s day=%s reason=%s", sport, day, reason)
        return "blocked" if reason in BLOCKED else "retry_later"


def refresh_once(now, fetch=extract):
    report = []
    for day in matchdays(now):
        status = _attempt("nba", day, now, fetch)
        report.append(("nba", day, status))
        if status not in {"fresh", "updated"}:
            league = _basketball_league()
            if league is not None:
                report.append(("basketball", day, _attempt("basketball", day, now, fetch, league)))
    return report
