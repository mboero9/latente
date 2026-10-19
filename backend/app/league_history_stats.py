"""Source-backed multi-season football rankings from actually saved fixtures.

This is *not* an official all-time league leaderboard. The stats cover only
finished fixtures imported to Latente. Missing seasons, playoffs and API
subscription limits must be disclosed prominently to users.
"""
from collections import defaultdict

from sqlalchemy import select, func

from .models import Fixture, Scorer, Team


def imported_history(db, league_id: int, source: str) -> dict:
    # Bounded read, newest first. Never request historical matches from the
    # external football API on page views; only use persisted PostgreSQL data.
    match_rows = db.execute(
        select(Fixture.home_id, Fixture.away_id, Fixture.home_goals,
               Fixture.away_goals, Fixture.season)
        .where(Fixture.source == source, Fixture.league_id == league_id,
               Fixture.status.in_(("FT", "AET", "PEN")),
               Fixture.home_goals.is_not(None), Fixture.away_goals.is_not(None))
        .order_by(Fixture.kickoff.desc())
        .limit(25001)
    ).all()
    truncated = len(match_rows) > 25000
    matches = match_rows[:25000]
    clubs = defaultdict(lambda: {"played": 0, "wins": 0, "draws": 0,
                                 "losses": 0, "goals_for": 0, "goals_against": 0,
                                 "seasons": set()})
    ids = set()
    years = set()
    for home, away, home_goals, away_goals, season in matches:
        if home is None or away is None or home == away:
            continue
        ids.update((home, away))
        years.add(season)
        for team_id, own, against in (
            (home, home_goals, away_goals), (away, away_goals, home_goals)
        ):
            item = clubs[team_id]
            item["played"] += 1
            item["goals_for"] += own
            item["goals_against"] += against
            item["seasons"].add(season)
            if own > against:
                item["wins"] += 1
            elif own == against:
                item["draws"] += 1
            else:
                item["losses"] += 1

    team_names = {}
    if ids:
        team_names = {row.id: row.name for row in db.scalars(
            select(Team).where(Team.source == source, Team.id.in_(ids)))}
    ranked = [
        {"team_id": id_, "team": team_names.get(id_, f"Equipo #{id_}"),
         **{field: item[field] for field in (
             "played", "wins", "draws", "losses", "goals_for", "goals_against")},
         "seasons_recorded": len(item["seasons"])}
        for id_, item in clubs.items()
    ]
    ranked.sort(key=lambda r: (-r["wins"], -r["played"], -r["goals_for"],
                               r["team"].lower()))

    scorer_rows = db.execute(
        select(Scorer.player_id, Scorer.name,
               func.sum(Scorer.goals).label("goals"),
               func.count(func.distinct(Scorer.season)).label("years"))
        .where(Scorer.source == source, Scorer.league_id == league_id)
        .group_by(Scorer.player_id, Scorer.name)
        .order_by(func.sum(Scorer.goals).desc(), Scorer.name)
        .limit(20)
    ).all()
    scorer_years = db.scalars(select(func.distinct(Scorer.season)).where(
        Scorer.source == source, Scorer.league_id == league_id)).all()
    return {
        "seasons_recorded": sorted(years),
        "scorer_seasons_recorded": sorted(scorer_years),
        "matches_used": len(matches),
        "truncated": truncated,
        "clubs": ranked[:20],
        "scorers": [{"player_id": r.player_id, "name": r.name,
                     "goals": int(r.goals or 0), "seasons_recorded": r.years}
                    for r in scorer_rows],
        "partial": True,
        "methodology": (
            "Solo partidos finalizados guardados en PostgreSQL; las victorias "
            "no equivalen a títulos ni las estadísticas a una tabla histórica "
            "oficial. El registro puede omitir temporadas, playoffs o partidos "
            "según la cobertura de la API. Los goles de jugadores suman "
            "únicamente filas de goleadores importadas, no toda su carrera."
        ),
    }
