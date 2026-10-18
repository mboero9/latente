"""Highlights are match-specific and responsive; never show an unrelated video."""
from datetime import datetime,timezone,timedelta
from app.multi_highlights import (
    CHANNELS, ESPN_FALLBACK, SPORTS, EVENT_ID, match_video, is_finished,
    rugby_done, read_us_games, published_at
)
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
NOW=datetime(2026,10,18,16,tzinfo=timezone.utc)
def clip(title,hours=2):
    return {"video_id":"abcdefghijk","title":title,
            "published_at":NOW+timedelta(hours=hours)}
def game(home,away,sport="NBA",finished=True):
    return {"id":"40123456","league":sport,"date":NOW.isoformat(),
        "home":home,"away":away,"completed":finished,
        "state":"post" if finished else "in"}
def source(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_nba_nhl_mlb_require_finished_real_games_and_two_teams():
    nba=game("Los Angeles Lakers","Golden State Warriors")
    assert match_video(clip("Los Angeles Lakers vs Golden State Warriors | NBA Highlights"),nba)
    assert not match_video(clip("Los Angeles Lakers vs Boston Celtics Highlights"),nba)
    assert not match_video(clip("Los Angeles Lakers Warriors preview",4),nba)
    assert not match_video(clip("Los Angeles Lakers vs Golden State Warriors NBA Highlights",-2),nba)
    assert not match_video(clip("Los Angeles Lakers vs Golden State Warriors NBA Highlights",.4),nba)
    nba["completed"]=False;nba["state"]="in"
    assert not match_video(clip("Los Angeles Lakers vs Golden State Warriors Highlights"),nba)
    nhl=game("New York Rangers","Boston Bruins","NHL")
    assert match_video(clip("New York Rangers vs Boston Bruins | Highlights"),nhl)
    mlb=game("New York Yankees","New York Mets","MLB")
    assert match_video(clip("New York Yankees vs New York Mets | GAME RECAP"),mlb)

def test_rugby_picks_legitimate_team_specific_summary():
    rugby=game("Los Pumas","Springboks","Rugby")
    assert match_video(clip("Los Pumas vs Springboks | Match Highlights"),rugby)
    assert not match_video(clip("Los Pumas vs Australia | Match Highlights"),rugby)
    assert rugby_done({"status":"Finalizado","completed":True})
    assert not is_finished({"status":"Previa","completed":False})

def test_channels_are_named_and_narrow_with_espn_secondary():
    assert SPORTS=={"nba","nhl","mlb","rugby"}
    assert {c.name for c in CHANNELS}=={"NBA","NHL","MLB","World Rugby"}
    assert ESPN_FALLBACK.name=="ESPN Brasil"
    assert ESPN_FALLBACK.kind=="broadcaster"
    assert all(c.kind=="organizer" for c in CHANNELS)
    assert EVENT_ID.fullmatch("urba~12345")
    assert EVENT_ID.fullmatch("../sneaky") is None

def test_espn_ingest_is_date_bounded_and_finished_only():
    calls=[]
    def fetch(url,params):
        calls.append(params["dates"])
        return {"events":[{"id":"1","date":NOW.isoformat(),
             "competitions":[{"competitors":[
                {"homeAway":"home","team":{"displayName":"Boston Celtics"}},
                {"homeAway":"away","team":{"displayName":"New York Knicks"}}],
               "status":{"type":{"completed":True,"state":"post"}}}]}]}
    results=read_us_games("nba",NOW,fetch)
    assert len(calls)==3 and len(results)==1
    assert results[0]["completed"]
    assert len(set(calls))==3

def test_site_renders_match_scoped_compact_video_before_stats():
    ui=source("frontend/src/sport-match-highlights.tsx")
    us=source("frontend/src/scoreboards.tsx")
    rugby=source("frontend/src/rugby-hub.tsx")
    main=source("backend/app/main.py")
    worker=source("backend/app/worker.py")
    css=source("frontend/src/style.css")
    assert '<SportMatchHighlights' in us
    assert '<SportMatchHighlights sport="rugby"' in rugby
    assert 'finished={game.completed}' in us
    assert 'finished={m.completed}' in rugby
    assert 'https://www.youtube-nocookie.com/embed/' in ui
    assert 'youtube-nocookie.com/embed/' in ui
    assert 'class="sport-match-highlights-frame"' in ui
    assert '/api/highlights/{sport}/{event_id}' in main
    assert 'sync_once as sync_other_highlights' in worker
    assert '.sport-match-highlights {\n   width:min(100%,330px)' in css
    assert '.match-media-tabs .match-youtube-highlights' in css
    assert 'UCI5RY8G0ar-hLIaUJvx58Lw' in source("backend/app/youtube_highlights.py")
