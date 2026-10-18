"""Historical national-team, continental and imported-league goals; schedules
for all ESPN sports and snapshot-based handball/volleyball last games."""
from datetime import datetime,timedelta,timezone
from pathlib import Path
from app import public_sports
from app.us_features import upcoming_games
from app.extended_sports import photo

ROOT=Path(__file__).resolve().parents[2]
def file(p):return (ROOT/p).read_text(encoding="utf-8")

def test_international_scoring_official_sources_and_coverage():
    page=file("frontend/src/historical-international.tsx")
    assert 'Cristiano Ronaldo",country:"Portugal",goals:146' in page
    assert 'Lionel Messi",country:"Argentina",goals:125' in page
    assert 'Christine Sinclair",country:"Canadá",goals:190' in page
    assert 'Kylian Mbappé",country:"Francia",goals:22' in page
    assert 'Alberto Spencer",country:"Ecuador",goals:54' in page
    assert 'Cristiano Ronaldo",country:"Portugal",goals:141' in page
    assert 'uefa.com/european-qualifiers/news/' in page
    assert 'gol.conmebol.com/libertadores' in page
    assert 'theanalyst.com/articles/most-world-cup-goals' in page
    assert 'BOARDS[tab]' in page
    assert 'historical-international' in file("frontend/src/style.css")

def test_loaded_league_goals_explicitly_partial():
    source=file("backend/app/historical_scorers.py")
    main=file("backend/app/main.py")
    front=file("frontend/src/historical-international.tsx")
    assert 'func.sum(Scorer.goals)' in source
    assert 'func.distinct(Scorer.season)' in source
    assert 'NO equivale a todos los goles históricos' in source
    assert '@app.get("/api/history/scorer-leagues")' in main
    assert '@app.get("/api/history/scorer-leagues/{league_id}")' in main
    assert 'partial=True' in main
    assert 'Historial parcial del proveedor' in front
    assert 'años cargados:' in front
    assert '<InternationalHistoricGoals/>' in file("frontend/src/world-scorers.tsx")
    assert '<ImportedLeagueScorers/>' in file("frontend/src/world-scorers.tsx")

def test_most_important_live_matches_first_and_header_position():
    page=file("frontend/src/main.tsx")
    main=file("backend/app/main.py")
    bet=page.index('["/bet", "18+ Dónde apostar"]')
    historic=page.index('["/world-scorers", "✦ HISTÓRICO"]')
    assert bet<historic
    assert 'En vivo · ligas principales' in page
    assert 'live_first=case((Fixture.status.in_(LIVE),0),else_=1)' in main
    assert 'q.order_by(live_first,rank,Fixture.kickoff,Fixture.id)' in main

def test_us_scoreboard_fallback_single_dates_and_completed_games(monkeypatch):
    import app.us_features as features
    public_sports._CACHE.clear()
    now=datetime.now(timezone.utc)
    next_time=(now+timedelta(days=1)).isoformat()
    last_time=(now-timedelta(days=1)).isoformat()
    urls=[]
    def event(id,date,completed):
        return {"id":str(id),"date":date,
                "competitions":[{"competitors":[
                  {"homeAway":"home","team":{"displayName":"Local"},"score":"1"},
                  {"homeAway":"away","team":{"displayName":"Visitante"},"score":"2"}],
                  "status":{"type":{"completed":completed,
                      "state":"post" if completed else "pre"}}}]}
    def fake(url,params=None):
        urls.append(params["dates"])
        if "-" in params["dates"]:
            # ESPN can reject or return empty for range requests.
            return {"events":[event(1,last_time,True)]}
        return {"events":[event(2,next_time,False)]}
    monkeypatch.setattr(features,"_get",fake)
    for sport in ("nba","nfl","nhl","mlb","wnba"):
        value=upcoming_games(sport)
        assert value["available"]
        assert value["games"][0]["id"]=="2"
        assert value["recent"][0]["id"]=="1"
    assert any("-" not in q for q in urls)

def test_handball_and_volley_result_is_based_on_finals():
    backend=file("backend/app/extended_sports.py")
    front=file("frontend/src/extended-sports.tsx")
    assert 'recent={}' in backend
    assert 'dt<now and full_time' in backend
    assert '"recent":sorted(recent.values()' in backend
    assert 'Partidos anteriores · últimos resultados' in front
    assert 'Últimos resultados ·' in file("frontend/src/us-sport-features.tsx")
