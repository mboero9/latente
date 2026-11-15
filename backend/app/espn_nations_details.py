"""ESPN match-summary enrichment for verified UEFA Nations League fixtures.

ESPN's site endpoint is undocumented. Every incident is matched to a confirmed
scoreboard game and the saved API-Football fixture; never infer an event from
the score or overwrite detailed primary-provider data.
"""
from __future__ import annotations

import logging
import re
from datetime import timedelta

import httpx

from .ingest import upsert
from .models import Fixture, FixtureDetails, FixtureStatistics, utcnow
from .db import session_scope

LOG = logging.getLogger("latente.nations_details")
SUMMARY_URL = "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/summary"
SUMMARY_BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer"
# Hard-coded and audited endpoints. No user-supplied ESPN league slugs.
ESPN_DETAILS_LEAGUES = {
    5: "uefa.nations", 129: "arg.2", 131: "arg.3", 132: "arg.4",
}
MAX_SUMMARIES_PER_RUN = 4
DETAIL_REFRESH = timedelta(minutes=5)


def _minute(value):
    if isinstance(value, dict):
        value = value.get("displayValue") or value.get("displayClock")
    matched = re.match(r"^\s*(\d{1,3})(?:\s*['′]?\s*\+\s*(\d{1,2}))?", str(value or ""))
    if not matched or int(matched.group(1)) > 130:
        return None, None
    return int(matched.group(1)), int(matched.group(2)) if matched.group(2) else None


def _name(row):
    if not isinstance(row, dict):
        return ""
    return str(row.get("displayName") or row.get("fullName") or row.get("shortName") or row.get("name") or "").strip()[:120]


def _team_ids(scoreboard, home_id, away_id):
    competitions = scoreboard.get("competitions") or []
    contestants = (competitions[0].get("competitors") or []) if competitions and isinstance(competitions[0], dict) else []
    mapping = {}
    for row in contestants:
        if not isinstance(row, dict):
            continue
        code = str((row.get("team") or {}).get("id") or "")
        side = row.get("homeAway")
        if code and side in ("home", "away"):
            mapping[code] = home_id if side == "home" else away_id
    return mapping if len(mapping) == 2 else {}


def parse_summary_events(payload, scoreboard, home_id, away_id):
    """Use only explicit ESPN goal/card/substitution types with a team."""
    mapping = _team_ids(scoreboard, home_id, away_id)
    if not mapping or not isinstance(payload.get("keyEvents"), list):
        return []
    result = []
    for item in payload["keyEvents"][:250]:
        if not isinstance(item, dict):
            continue
        typename = item.get("type") or {}
        raw_type = " ".join(str(x or "") for x in (
            typename.get("text"), typename.get("type"), item.get("shortText")
        )).lower() if isinstance(typename, dict) else str(typename).lower()
        detail = raw_type.replace("-", " ")
        if any(token in detail for token in ("disallowed", "cancel", "missed", "not awarded")):
            continue
        if "yellow" in detail or "caution" in detail:
            kind, subtype = "Card", "Second Yellow card" if "second" in detail else "Yellow Card"
        elif "red" in detail or "sending off" in detail:
            kind, subtype = "Card", "Red Card"
        elif "substitution" in detail or "substitution" in str(item.get("text") or "").lower():
            kind, subtype = "Subst", "Substitution"
        elif "goal" in detail or item.get("scoringPlay") is True:
            kind = "Goal"
            subtype = ("Own Goal" if "own" in detail else
                       "Penalty" if "penalty" in detail else "Normal Goal")
        else:
            continue
        team = item.get("team") or {}
        team_id = mapping.get(str(team.get("id") or ""))
        if team_id is None:
            continue
        minute, extra = _minute(item.get("clock"))
        if minute is None:
            continue
        people = item.get("participants") or []
        athlete = ((people[0] or {}).get("athlete") or {}) if people and isinstance(people[0], dict) else {}
        player = _name(athlete)
        result.append({
            "minute": minute, "extra": extra, "team_id": team_id,
            "player": player, "assist": None,
            "type": kind, "detail": subtype, "comments": None,
            "source": "ESPN",
        })
    return sorted(result, key=lambda x: (x["minute"], x["extra"] or 0))[:200]


def parse_summary_lineups(payload, scoreboard, home_id, away_id):
    """Import roster only when ESPN explicitly marks starters/substitutes."""
    mapping = _team_ids(scoreboard, home_id, away_id)
    if not mapping or not isinstance(payload.get("rosters"), list):
        return []
    output = []
    for entry in payload["rosters"][:2]:
        if not isinstance(entry, dict):
            continue
        team_id = mapping.get(str((entry.get("team") or {}).get("id") or ""))
        if team_id is None:
            continue
        players = entry.get("roster") or entry.get("athletes") or []
        starters, bench = [], []
        for row in players[:35]:
            if not isinstance(row, dict):
                continue
            athlete = row.get("athlete") or {}
            name = _name(athlete) or _name(row)
            code = athlete.get("id")
            if not name or not str(code or "").isdigit():
                continue
            is_start = row.get("starter") is True
            is_bench = row.get("substitute") is True or row.get("starter") is False
            if not is_start and not is_bench:
                continue
            position = row.get("position") or athlete.get("position") or {}
            shirt = row.get("jersey") or athlete.get("jersey") or athlete.get("jerseyNumber")
            try:
                shirt = int(shirt)
            except (TypeError, ValueError):
                shirt = None
            person = {
                "id": int(code), "name": name,
                "number": shirt if shirt is not None and 0 <= shirt <= 99 else None,
                "position": str(position.get("abbreviation") or position.get("name") or "")[:20] if isinstance(position, dict) else str(position)[:20],
                "grid": None,
            }
            (starters if is_start else bench).append(person)
        if starters or bench:
            formation = entry.get("formation")
            if isinstance(formation, dict):
                formation = formation.get("name") or formation.get("displayName")
            coach = entry.get("coach") or {}
            output.append({
                "team_id": team_id,
                "formation": str(formation)[:16] if formation else None,
                "coach": _name(coach),
                "start": starters, "bench": bench, "source": "ESPN",
            })
    return output


def parse_summary_statistics(payload, scoreboard, home_id, away_id):
    mapping = _team_ids(scoreboard, home_id, away_id)
    records = ((payload.get("boxscore") or {}).get("teams") or [])
    result = []
    for row in records[:2]:
        if not isinstance(row, dict):
            continue
        team_id = mapping.get(str((row.get("team") or {}).get("id") or ""))
        if team_id is None:
            continue
        stats = []
        for item in (row.get("statistics") or [])[:35]:
            if not isinstance(item, dict):
                continue
            label = str(item.get("label") or item.get("name") or "")[:120]
            value = item.get("displayValue")
            if label and isinstance(value, (str, int, float)) and not isinstance(value, bool):
                stats.append({"type": label, "value": value})
        if stats:
            result.append({"team": {"id": team_id}, "statistics": stats})
    return result


def should_fetch_summary(db, fixture_id, now):
    detail = db.get(FixtureDetails, ("api", fixture_id))
    if not detail or not detail.events_checked_at:
        return True
    from .provider import aware
    fixture = db.get(Fixture, ("api", fixture_id))
    interval = timedelta(hours=1) if fixture and fixture.status in ("FT", "AET", "PEN") else DETAIL_REFRESH
    return aware(detail.events_checked_at) <= now - interval


def save_summary(fixture_id, events, lineups, statistics, now):
    """Preserve authoritative API-Football snapshots and missing-data semantics."""
    from .ingest import save_statistics
    with session_scope() as db:
        fixture = db.get(Fixture, ("api", fixture_id))
        if not fixture or fixture.league_id not in ESPN_DETAILS_LEAGUES:
            return False
        existing = db.get(FixtureDetails, ("api", fixture_id))
        old_events = existing.events if existing else []
        old_lineups = existing.lineups if existing else []
        can_replace_events = not old_events or all(e.get("source") == "ESPN" for e in old_events)
        can_replace_lineups = not old_lineups or all(x.get("source") == "ESPN" for x in old_lineups)
        new_events = events if events and can_replace_events else old_events
        new_lineups = lineups if lineups and can_replace_lineups else old_lineups
        upsert(db, FixtureDetails, {
            "source": "api", "fixture_id": fixture_id,
            "events": new_events,
            "lineups": new_lineups,
            "player_ratings": existing.player_ratings if existing else [],
            "events_checked_at": now,
            "updated_at": now,
        })
        if statistics and db.get(FixtureStatistics, ("api", fixture_id)) is None:
            save_statistics(db, statistics, fixture_id)
        return bool(events or lineups or statistics)


def enrich_espn_match(client, fixture, scoreboard, now):
    """Fetch verified scorecard details for a whitelisted league and existing fixture."""
    league_slug = ESPN_DETAILS_LEAGUES.get(fixture["league_id"])
    if not league_slug:
        return False
    event_id = str(scoreboard.get("id") or "")
    if not event_id.isdigit():
        return False
    with session_scope() as db:
        if not should_fetch_summary(db, fixture["id"], now):
            return False
    response = client.get(f"{SUMMARY_BASE}/{league_slug}/summary", params={"event": event_id})
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, dict):
        return False
    # Header must identify the exact event previously matched by home/away
    # and kickoff on the scoreboard; do not use summaries from other games.
    header = payload.get("header") or {}
    if str(header.get("id") or event_id) != event_id:
        return False
    with session_scope() as db:
        row = db.get(Fixture, ("api", fixture["id"]))
        if not row or row.league_id != fixture["league_id"]:
            return False
        home_id, away_id = row.home_id, row.away_id
    events = parse_summary_events(payload, scoreboard, home_id, away_id)
    lineups = parse_summary_lineups(payload, scoreboard, home_id, away_id)
    statistics = parse_summary_statistics(payload, scoreboard, home_id, away_id)
    return save_summary(fixture["id"], events, lineups, statistics, now)


def enrich_nations_match(client, fixture, scoreboard, now):
    """Backward-compatible entrypoint; keep UEFA Nations League unchanged."""
    return enrich_espn_match(client, fixture, scoreboard, now) if fixture["league_id"] == 5 else False
