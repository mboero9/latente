"""Per-competition views for basketball, volleyball and handball.

Read only authenticated API-Sports snapshots in PostgreSQL. A league in the
catalogue is NOT proof of fixture/table coverage. No per-visitor provider calls.
"""
from datetime import datetime,timezone
from sqlalchemy import select
from .models import SportSnapshot

SPORTS={"basketball","volleyball","handball"}
FINISHED={"ft","finished","final","ended","completed","after overtime",
          "after penalties","full time","aet","ap"}

def _is_final(game):
    status=str(game.get("status") or "").lower().strip()
    return (status in FINISHED or status.startswith(("finished","final","ended"))) and (
        type(game.get("home_score")) is int and type(game.get("away_score")) is int)

def _iso(game):
    value=game.get("date") or ""
    return value.get("start", "") if isinstance(value,dict) else str(value)

def _rows(db,sport,league_id,season):
    season_key=f"{league_id}:{season}"
    season_snapshot=db.get(SportSnapshot,(sport,"season_games",season_key))
    if season_snapshot:
        games=[g for g in (season_snapshot.data or [])
               if isinstance(g,dict) and str(g.get("league_id"))==str(league_id)]
        return games,[season_snapshot]
    # Existing date snapshots are the fallback; never manufacture schedule.
    items=list(db.scalars(select(SportSnapshot).where(
        SportSnapshot.sport==sport,SportSnapshot.dataset=="games",
        SportSnapshot.ref>=f"{season}-01-01",
        SportSnapshot.ref<=f"{season}-12-31",
    ).order_by(SportSnapshot.ref.desc()).limit(370)))
    by_id={}
    for snap in items:
        for g in snap.data or []:
            if isinstance(g,dict) and str(g.get("league_id"))==str(league_id):
                key=str(g.get("id") or f"{g.get('home')}:{g.get('away')}:{_iso(g)}")
                by_id.setdefault(key,g)
    return list(by_id.values()),items

def league_records(db,sport,league_id,season,now=None):
    if sport not in SPORTS or not isinstance(league_id,int) or league_id<=0:
        raise ValueError("unsupported sport or league")
    if season<2000 or season>2100:
        raise ValueError("unsupported season")
    now=now or datetime.now(timezone.utc)
    games,source_rows=_rows(db,sport,league_id,season)
    games.sort(key=_iso)
    past=[];future=[];live=[]
    teams={}
    for game in games:
        dt=None
        try:
            dt=datetime.fromisoformat(_iso(game).replace("Z","+00:00"))
            if dt.tzinfo is None:dt=dt.replace(tzinfo=timezone.utc)
        except (ValueError,TypeError):pass
        if _is_final(game):
            past.append(game)
        elif dt and dt>=now:
            future.append(game)
        elif dt and not _is_final(game):
            live.append(game) # Unfinished, not asserted to be actually live.
        for name,ident in ((game.get("home"),game.get("home_id")),
                           (game.get("away"),game.get("away_id"))):
            if name and name not in ("Local","Visitante"):
                teams[(str(ident) if ident is not None else str(name),str(name))] = True
    table=db.get(SportSnapshot,(sport,"standings",f"{league_id}:{season}"))
    table_rows=[v for v in (table.data if table else []) if isinstance(v,dict)]
    # Partial aggregates: only provider-confirmed finished matches for this league.
    aggregates={}
    for game in past:
        for side,other in (("home","away"),("away","home")):
            name=game.get(side)
            if not name or name in ("Local","Visitante"):continue
            key=str(game.get(side+"_id") or name)
            own,against=game.get(side+"_score"),game.get(other+"_score")
            row=aggregates.setdefault(key,{"team":name,"played":0,"won":0,
                                           "lost":0,"drawn":0,"scored":0,
                                           "conceded":0})
            row["played"]+=1;row["scored"]+=own;row["conceded"]+=against
            if own>against:row["won"]+=1
            elif own<against:row["lost"]+=1
            else:row["drawn"]+=1
    statistics=sorted(aggregates.values(),key=lambda x:(-x["won"],-x["scored"],x["team"]))
    updated=[x.updated_at for x in ([*source_rows,table] if table else source_rows)]
    return {
        "league_id":league_id,"season":season,
        "played":past[-24:][::-1],"upcoming":future[:30],
        "pending_without_final":len(live),
        "season_matches_total":len(games),"season_finished_total":len(past),
        "teams_identified":len(teams),
        "standings":table_rows,"standings_available":bool(table_rows),
        "standings_source":"api_sports" if table_rows else None,
        "statistics":statistics[:30], "statistics_partial":True,
        "data_available":bool(games or table_rows),
        "updated_at":max(updated).isoformat() if updated else None,
        "source":"API-Sports, snapshots en PostgreSQL",
        "coverage_message":(
            "Datos reales de temporada importados; estadísticas parciales "
            "calculadas solo sobre partidos finalizados disponibles."
            if games or table_rows else
            "La liga figura en el catálogo, pero aún no hay calendario ni tabla "
            "confirmados en el plan conectado. No se crean resultados ficticios."
        ),
    }
