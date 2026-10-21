"""Verified two-leg cup aggregates from locally stored API-Football results.

Only use the previous completed reverse fixture in the same season and
knockout round. Never infer aggregates from the current fixture's score
halftime/fulltime object or from unrelated league-phase games.
"""
import re
from datetime import timedelta, timezone
from sqlalchemy import select
from .models import Fixture

CUP_IDS = frozenset({2, 3, 848, 13, 11, 16, 130, 45, 4, 9})
ACTIVE = frozenset({"1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"})
FINISHED = frozenset({"FT", "AET", "PEN"})
KNOCKOUT = re.compile(
    r"round of (?:8|16|32|64)|(?:1/8|1/4|1/2)|quarter|semi|"
    r"play[ -]?off|octav|cuart|semifinal|16avos|32avos|"
    r"last (?:8|16|32)|eliminat|final", re.I
)
NOT_KNOCKOUT = re.compile(r"group|league phase|regular season|fase de grupos", re.I)


def _round(value):
    if not isinstance(value, str):
        return ""
    normalized = " ".join(value.strip().casefold().split())
    return normalized if KNOCKOUT.search(normalized) and not NOT_KNOCKOUT.search(normalized) else ""


def _aware(dt):
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def aggregate_scores(db, rows, source):
    """Map current second legs to verified global home/away goal totals."""
    current = [
        row for row in rows
        if row.league_id in CUP_IDS and row.status in ACTIVE | FINISHED
        and row.home_goals is not None and row.away_goals is not None
        and _round(row.round)
    ]
    if not current:
        return {}
    leagues = {row.league_id for row in current}
    seasons = {row.season for row in current}
    earliest = min(_aware(row.kickoff) for row in current)
    latest = max(_aware(row.kickoff) for row in current)
    old_games = db.scalars(select(Fixture).where(
        Fixture.source == source,
        Fixture.league_id.in_(leagues),
        Fixture.season.in_(seasons),
        Fixture.status.in_(FINISHED),
        Fixture.kickoff >= earliest - timedelta(days=50),
        Fixture.kickoff < latest,
    ).order_by(Fixture.kickoff.desc())).all()
    by_pair = {}
    for prior in old_games:
        if prior.home_goals is None or prior.away_goals is None or not _round(prior.round):
            continue
        key = (prior.league_id, prior.season, _round(prior.round), prior.home_id, prior.away_id)
        by_pair.setdefault(key, []).append(prior)
    result = {}
    for fixture in current:
        key = (fixture.league_id, fixture.season, _round(fixture.round),
               fixture.away_id, fixture.home_id)
        for earlier in by_pair.get(key, []):
            delta = _aware(fixture.kickoff) - _aware(earlier.kickoff)
            if timedelta(days=2) <= delta <= timedelta(days=50) and earlier.id != fixture.id:
                result[fixture.id] = {
                    "home": fixture.home_goals + earlier.away_goals,
                    "away": fixture.away_goals + earlier.home_goals,
                }
                break
    return result
