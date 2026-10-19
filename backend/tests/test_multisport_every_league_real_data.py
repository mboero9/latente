"""Real per-league season data for basketball, volleyball and handball."""
from datetime import datetime,timezone,date
from pathlib import Path
from app.models import SportSnapshot
from app.sport_league_records import league_records
from app.sports_scheduler import due_jobs, DONE_TTL

ROOT=Path(__file__).resolve().parents[2]

def snapshot(sport,dataset,ref,rows):
    return SportSnapshot(sport=sport,dataset=dataset,ref=ref,
        provider="api_sports",data=rows,source_count=len(rows))

def example_game(id, league_id=123, date="2026-10-18T19:00:00Z",
                 status="Finished",home_score=82,away_score=75):
    return {"id":id,"league_id":league_id,"date":date,
        "home_id":11,"away_id":22,"home":"Club Uno","away":"Club Dos",
        "home_score":home_score,"away_score":away_score,"status":status}

def test_real_season_fixtures_tables_and_statistics(db):
    games=[example_game(11),example_game(12,date="2026-10-25T19:00:00Z",
                         status="Not Started",home_score=None,away_score=None)]
    db.add(snapshot("basketball","season_games","123:2026",games))
    db.add(snapshot("basketball","standings","123:2026",[
        {"team_id":11,"team":"Club Uno","group":"Regular Season",
         "rank":1,"played":2,"won":2,"drawn":0,"lost":0,
         "scored":170,"conceded":150,"points":4}]))
    db.flush()
    result=league_records(db,"basketball",123,2026,
                          now=datetime(2026,10,19,tzinfo=timezone.utc))
    assert result["season_matches_total"]==2
    assert result["season_finished_total"]==1
    assert result["played"][0]["id"]==11
    assert result["upcoming"][0]["id"]==12
    assert result["standings_available"] is True
    assert result["standings"][0]["team"]=="Club Uno"
    assert result["statistics"][0]["won"]==1
    assert result["statistics_partial"] is True
    assert result["source"]=="API-Sports, snapshots en PostgreSQL"

def test_date_snapshots_used_when_season_not_yet_saved(db):
    db.add(snapshot("volleyball","games","2026-10-18",[example_game(55)]))
    db.flush()
    r=league_records(db,"volleyball",123,2026)
    assert r["season_matches_total"]==1
    assert r["standings_available"] is False
    assert r["statistics"][0]["scored"]==82

def test_no_data_is_empty_and_explicit_not_fabricated(db):
    result=league_records(db,"handball",21,2026)
    assert result["data_available"] is False
    assert result["standings"]==[] and result["upcoming"]==[]
    assert "No se crean resultados ficticios" in result["coverage_message"]

def test_catalog_rotation_schedules_real_league_season_queries(db,monkeypatch):
    for sport in ("basketball","volleyball","handball"):
        db.add(snapshot(sport,"leagues","catalog",[
            {"id":n,"name":f"Liga {n}","country":"Argentina",
             "seasons":[2026]} for n in range(100,112)]))
    db.commit()  # due_jobs opens a separate session; persist the catalogue first
    monkeypatch.setenv("SPORTS_AUTOSYNC","basketball,volleyball,handball")
    jobs=due_jobs(today=date(2026,10,19))
    for sport in ("basketball","volleyball","handball"):
        season_jobs=[x for x in jobs if x[0]==sport and x[1]=="season_games"]
        assert len(season_jobs)>=10
        assert all(x[3]["league"]>=100 and x[3]["season"]==2026 for x in season_jobs)
        assert all(x[2]==f"{x[3]['league']}:2026" for x in season_jobs)
    assert "season_games" in DONE_TTL

def test_all_leagues_have_internal_view_and_not_just_external_link():
    ui=(ROOT/"frontend/src/other-sports.tsx").read_text()
    explorer=(ROOT/"frontend/src/sport-country-explorer.tsx").read_text()
    detail=(ROOT/"frontend/src/sport-league-detail.tsx").read_text()
    server=(ROOT/"backend/app/main.py").read_text()
    scheduler=(ROOT/"backend/app/sports_scheduler.py").read_text()
    assert '<SportLeagueDetail' in ui
    assert 'slug === "basketball" && detail' in ui
    assert 'slug !== "basketball" && detail' in ui
    assert 'Ver partidos, tabla y estadísticas ↓' in explorer
    assert 'const [expanded,setExpanded]=useState(true)' in explorer
    assert "/api/sports/{sport}/league" in server
    assert 'season_games' in scheduler
    assert 'league_id=' in detail and '&season=' in detail
    assert "Tabla de posiciones" in detail
    assert "Estadísticas de los equipos" in detail
    assert "Sin suficientes resultados finales" in detail
    assert "No hay próximos encuentros confirmados" in detail
    assert "No constituye la clasificación oficial" in detail
