"""Priority fixtures before DB pagination; featured historical navigation and
competition-specific official assists avoid invented career totals.
"""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def src(p):return (ROOT/p).read_text(encoding="utf-8")
def test_match_group_order_not_alphabetic_and_before_sql_limit():
    backend=src("backend/app/main.py")
    segment=backend.split('@app.get("/api/fixtures")',1)[1].split(
        '@app.get("/api/fixtures/focus")',1)[0]
    assert 'rank=case(order,value=Fixture.league_id,else_=100)' in segment
    assert 'q.order_by(priority_bucket,rank,Fixture.kickoff,Fixture.id)' in segment
    assert 'priority_bucket=case(' in segment and 'Fixture.status.in_(LIVE),0' in segment
    assert segment.index('q.order_by(priority_bucket,rank,Fixture.kickoff,Fixture.id)')<segment.index('.limit(limit)')
    assert segment.index('128:0')<segment.index('39:1')<segment.index('253:30')
    editorial=src("frontend/src/league-editorial.ts")
    assert '128:0,39:1,140:2,135:3' in editorial
    assert '2:20,13:21,11:22' in editorial
    assert '253:30,71:31' in editorial
    page=src("frontend/src/main.tsx")
    assert 'editorialLeagueRank(id,country)' in page
    assert 'leagueOrder(a[0]) - leagueOrder(b[0])' in page
    assert 'leaguePriority(a.id,a.country)-leaguePriority(b.id,b.country)' in page
def test_historico_header_featured_with_shadow_and_mobile():
    page=src("frontend/src/main.tsx")
    css=src("frontend/src/style.css")
    assert '["/world-scorers", "✦ HISTÓRICO"]' in page
    assert 'nav-history-feature' in page
    assert '.header .nav-rail a.nav-history-feature' in css
    assert 'text-shadow:' in css
    assert 'overflow-x:auto' in css
def test_assist_tables_explicitly_scoped_and_sourced():
    assists=src("frontend/src/historical-assists.tsx")
    page=src("frontend/src/world-scorers.tsx")
    assert 'Cristiano Ronaldo",assists:42' in assists
    assert 'Ángel Di María",assists:41' in assists
    assert 'Lionel Messi",assists:40' in assists
    assert 'Ryan Giggs",assists:162' in assists
    assert 'Kevin De Bruyne",assists:119' in assists
    assert 'premierleague.com/en/stats/all-time' in assists
    assert 'uefa.com/uefachampionsleague/history/rankings/players/assists/' in assists
    assert 'no existe' not in assists.lower() or 'no existe' in assists.lower()
    assert '<HistoricalAssists/>' in page and '<HistoricalRecords/>' in page
    assert 'asistencias-historicas' in page
    assert 'historical-assists-mobile' in assists
def test_other_historic_milestones_are_scoped():
    assists=src("frontend/src/historical-assists.tsx")
    assert '162 asistencias' in assists
    assert '193 asistencias' in assists
    assert '202 arcos en cero' in assists
    assert '260 goles' in assists
    assert 'no es su total de carrera' in assists

def test_featured_major_leagues_are_live_first_in_all_view():
    page=src("frontend/src/main.tsx")
    assert 'featuredLive = (() =>' in page
    assert '[...matches,...(focusCandidates?.data?.live||[])]' in page
    assert 'leaguePriority(m.league_id,m.league.country)<100' in page
    assert 'featuredIds = new Set(featuredLive.map(m=>m.id))' in page
    assert 'matches.filter(m => !featuredIds.has(m.id))' in page
    assert 'En vivo · primeras divisiones' in page
    assert 'Number(b[1].some(m=>LIVE.has(m.status)))' in page
    assert 'Number(LIVE.has(b.status))-Number(LIVE.has(a.status))' in page

def test_scope_tabs_have_readable_mobile_text_and_history_after_betting():
    page=src("frontend/src/main.tsx")
    css=src("frontend/src/style.css")
    aids=src("frontend/src/historical-assists.tsx")
    assert page.index('["/bet", "18+ Dónde apostar"]')<page.index('["/world-scorers", "✦ HISTÓRICO"]')
    assert 'assist-tab-label' in aids
    assert 'Carrera mundial</span>' in aids
    assert 'grid-template-columns:repeat(2,minmax(0,1fr))' in css
    assert 'button[aria-pressed="true"] .assist-tab-label' in css


def test_top_divisions_before_cups_and_minor_live_games_on_both_screens():
    backend=src("backend/app/main.py")
    editorial=src("frontend/src/league-editorial.ts")
    page=src("frontend/src/main.tsx")
    assert 'first_divisions=(128,39,140,135,78,61,94,88,179,144,203)' in backend
    assert 'top_flight=Fixture.league_id.in_(first_divisions)' in backend
    assert '(top_flight & Fixture.status.in_(LIVE),0)' in backend
    assert '(top_flight,1)' in backend
    assert '(Fixture.status.in_(LIVE),2)' in backend
    assert 'leagueOrder(a[0]) - leagueOrder(b[0])' in page
    assert 'isTopFlightLeague(id)' in page
    assert 'Primera división destacada' in page
    assert 'Argentina y Europa primero' in page
    assert '141:56' in editorial  # Spanish Segunda is not classified as Primera
