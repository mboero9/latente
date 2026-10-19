"""Recent, verified YouTube recap cards for major football matches.

Read only PostgreSQL snapshots from the existing ten-minute ingestion job.
Never search YouTube or create a misleading clip from an unverified title.
"""
from datetime import datetime, timedelta, timezone
from sqlalchemy import select

from .models import Fixture, League, SportSnapshot, Team, utcnow
from .youtube_highlights import FINISHED, YOUTUBE_ID, fit, fixture_importance

# Strict editorial shortlist; lower divisions and unrelated sports are excluded.
FEATURED_LEAGUES = frozenset({
    128, 130, 134, 13, 11, 2, 3, 848, 39, 140, 135, 78, 61,
    253, 71, 262, 1, 4, 9, 16,
})
LEAGUE_PRIORITY = {
    league: rank for rank, league in enumerate((
        128, 13, 11, 130, 134, 2, 39, 140, 135, 78, 61,
        3, 848, 253, 71, 262, 1, 4, 9, 16,
    ))
}


def assemble_featured(fixtures, snapshots, teams, leagues, now, limit=3):
    """Recheck stored clip identity/date and rank without inventing coverage."""
    result = []
    for match in fixtures:
        if match.status not in FINISHED or match.league_id not in FEATURED_LEAGUES:
            continue
        if not match.kickoff:
            continue
        kickoff = match.kickoff if match.kickoff.tzinfo else match.kickoff.replace(tzinfo=timezone.utc)
        if not now - timedelta(days=8) <= kickoff <= now:
            continue
        clip = snapshots.get(match.id)
        home, away = teams.get(match.home_id), teams.get(match.away_id)
        league = leagues.get(match.league_id)
        if not isinstance(clip, dict) or not home or not away or not league:
            continue
        video_id = clip.get("video_id")
        title, channel = clip.get("title"), clip.get("channel")
        if (not isinstance(video_id, str) or not YOUTUBE_ID.fullmatch(video_id)
                or not isinstance(title, str) or not title.strip()
                or not isinstance(channel, str) or not channel.strip()
                or clip.get("source_kind") not in ("organizer", "broadcaster")):
            continue
        try:
            published = datetime.fromisoformat(str(clip["published_at"]).replace("Z", "+00:00"))
        except (ValueError, TypeError, KeyError):
            continue
        if not published.tzinfo or not fit(
            {"title": title, "published_at": published}, match, home, away
        ):
            continue
        result.append({
            "fixture_id": match.id,
            "league": league,
            "home": home,
            "away": away,
            "home_goals": match.home_goals,
            "away_goals": match.away_goals,
            "kickoff": kickoff.isoformat(),
            "video_id": video_id,
            "title": title[:180],
            "channel": channel[:70],
            "source_kind": clip["source_kind"],
            "published_at": published.isoformat(),
            "_priority": (
                0 if kickoff >= now - timedelta(days=3) else 1,
                LEAGUE_PRIORITY[match.league_id],
                -fixture_importance(match),
                -kickoff.timestamp(),
            ),
        })
    result.sort(key=lambda row: row["_priority"])
    for item in result:
        item.pop("_priority")
    return result[:limit]


def featured_from_db(db, source, now=None):
    now = now or utcnow()
    fixtures = list(db.scalars(select(Fixture).where(
        Fixture.source == source,
        Fixture.status.in_(FINISHED),
        Fixture.league_id.in_(FEATURED_LEAGUES),
        Fixture.kickoff >= now - timedelta(days=8),
        Fixture.kickoff <= now,
    ).order_by(Fixture.kickoff.desc()).limit(450)))
    if not fixtures:
        return []
    refs = [str(match.id) for match in fixtures]
    snapshots = {
        int(row.ref): row.data[0] for row in db.scalars(select(SportSnapshot).where(
            SportSnapshot.sport == "football", SportSnapshot.dataset == "youtube",
            SportSnapshot.ref.in_(refs),
        )) if row.ref.isdigit() and isinstance(row.data, list) and row.data
    }
    if not snapshots:
        return []
    fixtures = [match for match in fixtures if match.id in snapshots]
    team_ids = {team_id for match in fixtures for team_id in (match.home_id, match.away_id)}
    league_ids = {match.league_id for match in fixtures}
    teams = {row.id: row.name for row in db.scalars(select(Team).where(
        Team.source == source, Team.id.in_(team_ids)
    ))}
    leagues = {row.id: row.name for row in db.scalars(select(League).where(
        League.source == source, League.id.in_(league_ids)
    ))}
    return assemble_featured(fixtures, snapshots, teams, leagues, now)
