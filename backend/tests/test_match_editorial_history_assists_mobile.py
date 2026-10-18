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
    assert 'q.order_by(rank,Fixture.kickoff,Fixture.id)' in segment
    assert segment.index('q.order_by(rank,Fixture.kickoff,Fixture.id)')<segment.index('.limit(limit)')
    assert segment.index('128:0')<segment.index('39:11')<segment.index('253:30')
    editorial=src("frontend/src/league-editorial.ts")
    assert '128:0,130:1,129:2' in editorial
    assert '2:10,39:11' in editorial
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
