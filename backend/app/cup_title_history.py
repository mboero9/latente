"""Read settled single-match finals from the existing API-Football ingest.
No external requests or new scheduler. Formats with multiple legs or
ambiguous results are intentionally not promoted to championship records.
"""
from datetime import timedelta, timezone
from sqlalchemy import select, func
from .models import Fixture, Team, utcnow

CUPS = {13: (2026, False), 11: (2026, False), 2: (2025, True),
        3: (2025, True), 848: (2025, True), 16: (2026, False)}

def _aware(value):
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)

def final_winner(rows, now):
    if len(rows) != 1:
        return None
    row = rows[0]
    if (row.round or "").strip().casefold() != "final":
        return None
    if row.status not in {"FT", "AET", "PEN"} or row.home_id == row.away_id:
        return None
    if _aware(row.kickoff) + timedelta(hours=4) > now:
        return None
    if _aware(row.updated_at) < _aware(row.kickoff) + timedelta(hours=1):
        return None
    h, a = row.home_goals, row.away_goals
    if type(h) is not int or type(a) is not int or min(h,a)<0:
        return None
    if row.status == "PEN":
        if h != a:
            return None
        penalty = (row.score or {}).get("penalty") or {}
        if not isinstance(penalty,dict):
            return None
        h, a = penalty.get("home"), penalty.get("away")
        if type(h) is not int or type(a) is not int or min(h,a)<0:
            return None
    if h == a:
        return None
    return row.home_id if h > a else row.away_id

def cup_titles(db, league_id, now=None):
    now = now or utcnow()
    if league_id not in CUPS:
        return []
    cutoff, cross_year = CUPS[league_id]
    # Include every round beginning with Final, so a second leg disqualifies
    # even a malformed provider row alongside an exact Final.
    rows = db.scalars(select(Fixture).where(
        Fixture.source == "api", Fixture.league_id == league_id,
        Fixture.season > cutoff, Fixture.season <= now.year,
        func.lower(func.trim(Fixture.round)).like("final%"),
    )).all()
    groups = {}
    for row in rows:
        groups.setdefault(row.season, []).append(row)
    result = []
    for season in range(cutoff + 1, now.year + 1):
        group = groups.get(season, [])
        winner = final_winner(group, now)
        if winner is None:
            break
        team = db.get(Team, ("api", winner))
        if team is None or not team.name:
            break
        row = group[0]
        result.append({"season":season,"edition":f"{season}/{(season+1)%100:02}" if cross_year else str(season),
                       "winner":team.name,"country":team.country,"team_id":team.id,"fixture_id":row.id,
                       "source":"API-Sports / API-Football","updated_at":_aware(row.updated_at).isoformat()})
    return result
