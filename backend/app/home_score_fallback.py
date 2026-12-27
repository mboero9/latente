"""Worker-only football scoreboard backups for known matchday fixtures.

Never creates fixtures, teams or standings. Matches only existing API-Football
fixtures by normalized team names and kickoff; missing/ambiguous results are ignored.
"""
from datetime import datetime, timedelta, timezone
import logging
import httpx
from .models import utcnow
from .mobile_football import LEAGUES as MOBILE_LEAGUES, ZONE, verified_scores
from .espn_football_fallback import (
    _candidates, _apply_match, find_unique_event, normalized_team,
    refresh_espn_fallback,
)

LOG = logging.getLogger("latente.home_fallback")
SPORTSCORE = "https://sportscore.com/api/widget/matches/"
SPORTSDB = "https://www.thesportsdb.com/api/v1/json/123/eventsday.php"
MAX_FIXTURES = 50


def _date(raw):
    try:
        value = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    except (ValueError, TypeError):
        return None


def _score(raw):
    if isinstance(raw, bool) or raw is None:
        return None
    try:
        value = int(str(raw).strip())
        return value if 0 <= value <= 50 else None
    except (ValueError, TypeError):
        return None


def sportscore_events(payload):
    if not isinstance(payload, dict) or not isinstance(payload.get("matches"), list):
        return []
    events = []
    for row in payload["matches"][:50]:
        if not isinstance(row, dict):
            continue
        status = str(row.get("status") or "").lower()
        if status in ("finished", "ft", "completed"):
            state = "FT"
        elif status in ("live", "in_progress", "inprogress", "playing"):
            state = "LIVE"
        elif status in ("halftime", "half_time", "ht"):
            state = "HT"
        else:
            continue
        kickoff = _date(row.get("time"))
        home, away = _score(row.get("home_score")), _score(row.get("away_score"))
        if not kickoff or home is None or away is None or not row.get("home") or not row.get("away"):
            continue
        events.append(dict(
            id=str(row.get("slug") or ""), home=normalized_team(row["home"]),
            away=normalized_team(row["away"]), kickoff=kickoff, status=state,
            elapsed=None, home_goals=home, away_goals=away,
        ))
    return events


def sportsdb_events(payload):
    if not isinstance(payload, dict) or not isinstance(payload.get("events"), list):
        return []
    events = []
    for row in payload["events"][:200]:
        if not isinstance(row, dict):
            continue
        status = str(row.get("strStatus") or "").lower()
        if status in ("match finished", "finished", "ft"):
            state = "FT"
        elif status in ("in progress", "live", "1h", "2h"):
            state = "LIVE"
        elif status in ("ht", "half time"):
            state = "HT"
        else:
            continue
        kickoff = _date(row.get("strTimestamp"))
        home, away = _score(row.get("intHomeScore")), _score(row.get("intAwayScore"))
        if not kickoff or home is None or away is None or not row.get("strHomeTeam") or not row.get("strAwayTeam"):
            continue
        events.append(dict(
            id=str(row.get("idEvent") or ""), home=normalized_team(row["strHomeTeam"]),
            away=normalized_team(row["strAwayTeam"]), kickoff=kickoff, status=state,
            elapsed=None, home_goals=home, away_goals=away,
        ))
    return events


def refresh_mobile_scores(now):
    """At most two list reads per existing worker cycle, independent of ESPN."""
    fixtures = _candidates(now, mobile_leagues=set(MOBILE_LEAGUES.values()))
    active = {f["kickoff"].astimezone(ZONE).date() for f in fixtures}
    if not active:
        return 0, 0
    updated = errors = 0
    with httpx.Client(timeout=httpx.Timeout(5, connect=3), trust_env=False,
                      headers={"User-Agent": "Latente/1.0 (+https://latente.ar/)"}) as client:
        for offset, label in enumerate(("Today", "Yesterday")):
            if now.astimezone(ZONE).date() - timedelta(days=offset) not in active:
                continue
            try:
                response = client.get("https://www.flashscore.mobi/" + ("?d=-1" if offset else ""))
                response.raise_for_status()
                if len(response.content) > 2_000_000 or int(response.headers.get("age", "0")) > 120:
                    raise ValueError("Invalid football snapshot")
                for fixture, event in verified_scores(response.text, label, fixtures, now, normalized_team):
                    if _apply_match(fixture, event, utcnow(), provider="Flashscore.mobi"):
                        updated += 1
            except (httpx.HTTPError, ValueError, TypeError, KeyError) as exc:
                LOG.warning("mobile_football_failed day=%s type=%s", label, type(exc).__name__)
                errors += 1
    return updated, errors


def refresh_home_fallback():
    now = utcnow()
    mobile, mobile_errors = refresh_mobile_scores(now)
    fixtures = _candidates(now)[:MAX_FIXTURES]
    if not fixtures:
        return {"enabled": bool(mobile or mobile_errors), "mobile": mobile, "sportscore": 0,
                "sportsdb": 0, "espn": 0, "lpf": 0, "errors": mobile_errors}
    remaining = {f["id"]: f for f in fixtures}
    # UEFA Nations League needs ESPN's verified minute/period, not merely
    # score-only backups. Use its existing two-minute worker job, no new cron.
    espn_first = refresh_espn_fallback() if any(f["league_id"] == 5 for f in fixtures) else None
    updated = {"sportscore": 0, "sportsdb": 0, "lpf": 0, "mobile": mobile}
    errors = mobile_errors
    with httpx.Client(timeout=httpx.Timeout(10, connect=4), trust_env=False,
                      headers={"User-Agent": "Latente/1.0 (editorial sports scoreboard)"}) as client:
        from .lpf_score_fallback import refresh_lpf
        try:
            applied, lpf_errors = refresh_lpf(client, list(remaining.values()), now)
            errors += lpf_errors
            updated["lpf"] = len(applied)
            for key in applied:
                remaining.pop(key, None)
        except (httpx.HTTPError, ValueError, TypeError, KeyError) as exc:
            errors += 1
            LOG.warning("home_backup_failed provider=LPF error_type=%s", type(exc).__name__)
        for source in ("sportscore", "sportsdb"):
            if not remaining:
                break
            try:
                if source == "sportscore":
                    response = client.get(SPORTSCORE, params={"sport": "football", "limit": 50, "src": "latente.ar"})
                    response.raise_for_status()
                    events = sportscore_events(response.json())
                else:
                    events = []
                    for day in sorted({f["kickoff"].date().isoformat() for f in remaining.values()}):
                        response = client.get(SPORTSDB, params={"d": day, "s": "Soccer"})
                        response.raise_for_status()
                        events.extend(sportsdb_events(response.json()))
                for fixture in list(remaining.values()):
                    event = find_unique_event(fixture, events)
                    if event and _apply_match(fixture, event, utcnow(), provider=source):
                        updated[source] += 1
                        remaining.pop(fixture["id"], None)
            except (httpx.HTTPError, ValueError, TypeError, KeyError) as exc:
                errors += 1
                LOG.warning("home_backup_failed provider=%s error_type=%s", source, type(exc).__name__)
    # ESPN remains the final option, but cannot overwrite a recently updated
    # SportScore/TheSportsDB record (guarded in _apply_match).
    espn = espn_first if espn_first is not None else (
        refresh_espn_fallback() if remaining else {"updated": 0, "errors": 0}
    )
    return {"enabled": True, **updated, "espn": espn["updated"], "errors": errors + espn["errors"]}
