"""Historical scorers for every league with actual imported provider seasons.

Do NOT label these sums as all-time league history: API-Football can contain
only a few seasons or only the top scorer subset from each season.
"""
from sqlalchemy import select,func
from .db import session_scope
from .models import League,Scorer
from .config import settings

def available_scorer_leagues():
    with session_scope() as db:
        rows=db.execute(
            select(Scorer.league_id,League.name,League.country,
                   func.count(func.distinct(Scorer.season)).label("seasons"),
                   func.count().label("rows"))
            .join(League,(League.source==Scorer.source)&(League.id==Scorer.league_id))
            .where(Scorer.source==settings.mode)
            .group_by(Scorer.league_id,League.name,League.country)
            .order_by(League.country,League.name).limit(500)
        ).all()
    return [{"id":r.league_id,"name":r.name,"country":r.country,
             "seasons":r.seasons,"players_seen":r.rows} for r in rows]

def loaded_scorers(league_id):
    with session_scope() as db:
        league=db.get(League,(settings.mode,league_id))
        if league is None:
            return None
        seasons=db.scalars(select(func.distinct(Scorer.season)).where(
            Scorer.source==settings.mode,Scorer.league_id==league_id)).all()
        rows=db.execute(
            select(Scorer.player_id,Scorer.name,
                   func.sum(Scorer.goals).label("goals"),
                   func.count(func.distinct(Scorer.season)).label("seasons"))
            .where(Scorer.source==settings.mode,Scorer.league_id==league_id)
            .group_by(Scorer.player_id,Scorer.name)
            .order_by(func.sum(Scorer.goals).desc(),Scorer.name).limit(40)
        ).all()
        return {"league_id":league_id,"league":league.name,
                "country":league.country,"seasons":sorted(seasons),
                "rows":[{"player":r.name,"goals":int(r.goals or 0),
                         "seasons_recorded":r.seasons} for r in rows],
                "partial":True,
                "methodology":"Suma de goleadores importados en las temporadas indicadas; "
                   "NO equivale a todos los goles históricos de esa liga. "
                   "La API puede entregar solo los líderes de cada temporada.",
                "source":"API-Football · datos cargados en Latente"}
