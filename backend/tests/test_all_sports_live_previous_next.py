"""All listed sports have explicit previous, live/today and upcoming windows.

No matches are manufactured when ESPN / CricketData / API-Sports is unavailable.
"""
from pathlib import Path
import httpx
from app import public_sports, espn_scores, us_features

ROOT=Path(__file__).resolve().parents[2]
def source(p):return (ROOT/p).read_text(encoding="utf-8")

FIXTURE={"events":[{
    "id":"verified-1","date":"2026-10-18T16:00:00Z",
    "competitions":[{"competitors":[
       {"homeAway":"home","team":{"displayName":"Home FC"},"score":"4"},
       {"homeAway":"away","team":{"displayName":"Away FC"},"score":"2"}],
       "status":{"type":{"completed":True,"state":"post","description":"Final"}}}]
}]}

def test_all_five_us_sports_have_three_periods_and_escudos():
    s=source("frontend/src/scoreboards.tsx")
    ref=source("frontend/src/reference-sports.tsx")
    assert 'En vivo y partidos de hoy' in s
    assert 'Próximos partidos' in s
    assert 'Resultados anteriores' in s
    assert 'classifySportMatch' in s
    assert 'useApi<{games?:Game[];recent?:Game[];partial?:boolean}>' in s
    assert 'const combined=new Map<string,Game>()' in s
    assert 'calendar?.data?.games' in s and 'calendar?.data?.recent' in s
    assert 'error&&calendarError' in s
    assert 'LIVE.has' in s
    assert 'America/Argentina/Buenos_Aires' in s
    assert '<TeamMark name={game.home}' in s
    assert '{isNba&&<ScoreboardPanel sport={slug} standings=' in ref
    assert '{isUS&&<ScoreboardPanel sport={slug} />}' in ref
    assert ref.index('<ScoreboardPanel sport={slug} standings=') < ref.index('<NBAContent')

def test_espn_fallback_does_not_require_date_ranges(monkeypatch):
    public_sports._CACHE.clear()
    calls=[]
    def fake(url,params=None):
        calls.append(params["dates"])
        if params["dates"]=="20261018":return FIXTURE
        raise httpx.ConnectError("provider unavailable")
    monkeypatch.setattr(espn_scores,"_get",fake)
    monkeypatch.setattr(us_features,"upcoming_games",lambda sport:{"games":[],"recent":[]})
    response=espn_scores.us_scoreboard("nfl","2026-10-18")
    # Bounded probes avoid timeouts while /upcoming loads independently.
    assert len(calls)==3
    assert all(len(day)==8 for day in calls)
    assert len(response["games"])==1
    assert response["games"][0]["home_score"]==4
    assert response["games"][0]["completed"] is True
    assert response["partial"]
    assert espn_scores.us_scoreboard("nfl","2026-10-18")==response

def test_no_provider_data_does_not_invent_fixtures(monkeypatch):
    public_sports._CACHE.clear()
    monkeypatch.setattr(espn_scores,"_get",lambda *a,**k:(_ for _ in ()).throw(
        httpx.ConnectError("offline")))
    monkeypatch.setattr(us_features,"upcoming_games",lambda sport:{"games":[],"recent":[]})
    response=espn_scores.us_scoreboard("nhl","2026-10-18")
    assert response["games"]==[]
    assert response["available"] is False

def test_rugby_and_extended_sports_have_live_previous_future_views():
    rugby=source("frontend/src/rugby-hub.tsx")
    ext=source("frontend/src/extended-sports.tsx")
    backend=source("backend/app/extended_sports.py")
    assert 'En vivo / Hoy (' in rugby
    assert 'Anteriores (' in rugby
    assert 'Programados (' in rugby
    assert 'timeZone:"America/Argentina/Buenos_Aires"' in rugby
    assert 'En vivo y partidos de hoy' in ext
    assert 'Próximos partidos (' in ext
    assert 'Partidos anteriores' in ext
    assert 'CricketData /currentMatches' in backend
    assert '"live":sorted(live.values()' in backend
    assert '"recent":sorted(recent.values()' in backend
    assert '"games":sorted(games.values()' in backend


def test_nfl_default_week_recovers_matches_missing_in_day_probes(monkeypatch):
    public_sports._CACHE.clear()
    seen=[]
    def provider(url,params=None):
        seen.append(params)
        if "dates" not in params:
            return FIXTURE
        raise httpx.ConnectError("date feed unavailable")
    monkeypatch.setattr(espn_scores,"_get",provider)
    monkeypatch.setattr(us_features,"upcoming_games",
        lambda sport:{"games":[],"recent":[]})
    response=espn_scores.us_scoreboard("nfl","2026-10-18")
    assert seen[0]=={"limit":250}
    assert response["available"]
    assert response["games"][0]["id"]=="verified-1"
    assert response["games"][0]["away_score"]==2
