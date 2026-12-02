"""Six-sport extensions: credible history and bounded actual-data calendars."""
from datetime import datetime,timedelta,timezone
from pathlib import Path
from types import SimpleNamespace
from app.extended_champions import historical_champions
from app.extended_sports import photo
from app import us_features

ROOT=Path(__file__).resolve().parents[2]
def src(p):return (ROOT/p).read_text(encoding="utf-8")

def test_all_six_title_archives_separate_competitions():
    first={
        "mlb":(2026,"Milwaukee Brewers","World Series"),
        "nhl":(2026,"Carolina Hurricanes","Stanley Cup"),
        "wnba":(2025,"Las Vegas Aces","WNBA"),
        "cricket":(2026,"India","T20"),
        "handball":(2025,"Dinamarca","IHF"),
        "volleyball":(2025,"Italia","FIVB"),
    }
    for sport,(year,name,tournament) in first.items():
        res=historical_champions(sport)
        assert res["available"] and res["source"].startswith("https://")
        assert tournament in res["competition"]
        assert res["rows"][0]=={"year":year,"team":name}
        assert len(res["rows"])>=7
        assert len({row["year"] for row in res["rows"]})==len(res["rows"])
        assert res["rows"]==sorted(res["rows"],key=lambda r:-r["year"])
    assert historical_champions("wnba")["rows"][-1]["year"]==1997

def test_reject_images_from_unknown_domains():
    assert photo("https://media.api-sports.io/handball/logo.png")
    assert photo("https://malicious.example/logo.svg") is None
    assert photo("http://media.api-sports.io/handball/logo.png") is None

def test_us_gallery_and_upcoming_support_five_sports():
    assert set(us_features.LEAGUE_PATH)=={"nba","nfl","nhl","mlb","wnba"}
    assert 'def player_gallery' in src("backend/app/us_features.py")
    assert 'def upcoming_games' in src("backend/app/us_features.py")
    assert 'f"{ESPN_SITE}/{LEAGUE_PATH[sport]}/teams"' in src("backend/app/us_features.py")

def test_handball_volley_calendar_no_guesses_and_quota_stays_20():
    scheduler=src("backend/app/sports_scheduler.py")
    backend=src("backend/app/extended_sports.py")
    assert "(0, -1, 1, -2, 2, 7, 14, 21, 28)" in scheduler
    assert "def reserve_quota(sport, cap=20)" in scheduler
    assert 'SportSnapshot.dataset=="games"' in backend
    assert "home_score" in backend and "away_score" in backend
    assert 'No hay próximos partidos importados' in backend
    assert 'Cricket: no hay calendario futuro verificado' in backend

def test_responsive_components_reused_in_all_sports():
    other=src("frontend/src/other-sports.tsx")
    ref=src("frontend/src/reference-sports.tsx")
    ui=src("frontend/src/extended-sports.tsx")
    us=src("frontend/src/us-sport-features.tsx")
    css=src("frontend/src/style.css")
    assert "<ExtendedChampions sport={slug}/>" in other
    assert "<ExtendedSchedule sport={slug}/>" in other
    assert '<ExtendedChampions sport="cricket"/>' in ref
    assert '{isNba&&<ScoreboardPanel sport={slug} standings=' in ref
    assert '{isUS&&<ScoreboardPanel sport={slug} />}' in ref
    assert "<USPlayerGallery sport={slug as" in ref
    assert "timeZone:\"America/Argentina/Buenos_Aires\"" in ui
    assert 'class="us-upcoming-list"' in ui
    assert 'class="us-champion-list"' in ui
    assert 'class="us-photo-grid"' in us
    assert ".us-standings-mobile{display:grid" in css
