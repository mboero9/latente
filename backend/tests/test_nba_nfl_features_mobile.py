"""NBA/NFL match schedules, player headshots, champions and mobile UX."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
from app.us_champions import champions
from app.us_features import parse_roster,verified_espn_image,upcoming_games

ROOT=Path(__file__).resolve().parents[2]
def read(path):return (ROOT/path).read_text(encoding="utf-8")

def test_championship_records_and_year_semantics():
    nba=champions("nba")
    nfl=champions("nfl")
    assert nba["rows"][0]=={"year":2026,"team":"New York Knicks","label":"2025–26"}
    assert nfl["rows"][0]=={"year":2025,"team":"Seattle Seahawks",
                           "label":"Temporada 2025 · Super Bowl 2026"}
    assert len(nba["rows"])==27
    assert len(nfl["rows"])==26
    assert nba["year_semantics"]=="final_year"
    assert nfl["year_semantics"]=="season_year"
    assert nba["source"].startswith("https://www.nba.com/")
    assert nfl["source"].startswith("https://www.nfl.com/")

def test_espn_gallery_uses_real_headshots_no_fake_player_images():
    good="https://a.espncdn.com/i/headshots/nba/players/full/1234.png"
    assert verified_espn_image(good)==good
    assert verified_espn_image("http://a.espncdn.com/fake.jpg") is None
    assert verified_espn_image("https://evil.example/face.png") is None
    roster={"athletes":[{"displayName":"Example Player","id":"1234",
                          "headshot":{"href":good},"position":{"abbreviation":"G"}},
                         {"displayName":"Another","id":"55",
                          "headshot":{"href":"https://evil.example/portrait.jpg"}}]}
    people=parse_roster(roster,"Boston Celtics")
    assert len(people)==1
    assert people[0]["name"]=="Example Player"
    assert people[0]["team"]=="Boston Celtics"
    assert people[0]["photo"]==good
    nfl={"athletes":[{"position":"Quarterback","items":[
        {"id":"45","displayName":"A Quarterback","headshot":{"href":good}}]}]}
    assert len(parse_roster(nfl))==1

def test_upcoming_espn_filters_completed_and_past_games(monkeypatch):
    import app.us_features as features
    from app import public_sports
    public_sports._CACHE.clear()
    tomorrow=(datetime.now(timezone.utc)+timedelta(days=2)).isoformat()
    yesterday=(datetime.now(timezone.utc)-timedelta(days=2)).isoformat()
    def fake(url,params=None):
        assert "/scoreboard" in url and params["dates"]
        def event(id,date,completed):
            return {"id":str(id),"date":date,
                    "competitions":[{"competitors":[
                      {"homeAway":"home","team":{"displayName":"Team A"}},
                      {"homeAway":"away","team":{"displayName":"Team B"}}],
                      "status":{"type":{"completed":completed,
                                         "state":"post" if completed else "pre"}}}]}
        return {"events":[event(1,tomorrow,False),event(2,yesterday,False),
                          event(3,tomorrow,True)]}
    monkeypatch.setattr(features,"_get",fake)
    result=upcoming_games("nba")
    assert result["available"]
    assert [r["id"] for r in result["games"]]==["1"]
    assert result["provider"]=="ESPN"

def test_both_sports_sections_and_compact_mobile_standings():
    ref=read("frontend/src/reference-sports.tsx")
    sports=read("frontend/src/us-sport-features.tsx")
    css=read("frontend/src/style.css")
    api=read("backend/app/main.py")
    assert '{isNba&&<ScoreboardPanel sport={slug} standings=' in ref
    assert '{isUS&&<ScoreboardPanel sport={slug} />}' in ref
    assert 'En vivo y partidos de hoy' in read("frontend/src/scoreboards.tsx")
    assert '<USPlayerGallery sport={isNba?"nba":"nfl"}/>' in ref
    assert '<USChampionHistory sport={isNba?"nba":"nfl"}/>' in ref
    assert 'sport={sport}' in ref
    assert 'class="us-standings-mobile"' in ref
    assert 'class="panel table-scroll us-standings-desktop"' in ref
    assert 'timeZone:"America/Argentina/Buenos_Aires"' in sports
    assert '"/api/us/"' not in sports # literal joined routes only
    assert 'class="us-photo-grid"' in sports
    assert 'class="us-champion-list"' in sports
    assert 'class="us-upcoming-list"' in sports
    assert '.us-standings-desktop{display:none;}' in css
    assert '.us-photo-grid{grid-template-columns:repeat(2,minmax(0,1fr))' in css
    assert '@app.get("/api/us/{sport}/upcoming")' in api
    assert '@app.get("/api/us/{sport}/champions")' in api
    assert '@app.get("/api/us/{sport}/gallery")' in api
