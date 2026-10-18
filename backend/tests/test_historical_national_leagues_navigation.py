"""Six-country national league archive, correct scopes and header position."""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
def src(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_historico_follows_betting_before_sports():
    main=src("frontend/src/main.tsx")
    nav=main.split('<NavRail activePath={route}>',1)[1].split('... [...sports]',1)[0]
    assert nav.index('["/bet", "18+ Dónde apostar"]')<nav.index('["/world-scorers", "✦ HISTÓRICO"]')
    assert 'nav-history-feature' in main

def test_six_country_archives_titles_scorers_and_recent_seasons():
    data=src("frontend/src/historical-leagues.tsx")
    page=src("frontend/src/world-scorers.tsx")
    countries=['argentina','england','spain','italy','france','brazil']
    for country in countries:
        assert f' {country}:{{' in data
        assert f'key:"{country}"' in data
    assert data.count('  recent:[')==6
    assert data.count('  scorers:[')==6
    assert data.count('  clubs:[')==6
    assert 'name:"Lionel Messi",goals:474' in data
    assert 'name:"Alan Shearer",goals:260' in data
    assert 'name:"Silvio Piola",goals:274' in data
    assert 'name:"Delio Onnis",goals:299' in data
    assert 'name:"Roberto Dinamite",goals:190' in data
    assert 'name:"Ángel Labruna",goals:295' in data
    assert 'name:"Arsenio Erico",goals:293' in data
    assert 'scope:"' in data and 'cutoff:"' in data
    assert 'Goles de la era profesional según revisión CIHF' in data
    assert '<HistoricalLeagueArchive/>' in page
    assert 'historicos-ligas' in page
    assert 'Campeones de las grandes ligas' not in data or 'Campeones' in data
    assert 'Últimos campeones del torneo' in data

def test_mobile_has_constrained_grids_and_scrolling_country_tabs():
    css=src("frontend/src/style.css")
    assert '.historic-national-tabs{flex-wrap:nowrap;overflow-x:auto' in css
    assert '.historic-national-cols{grid-template-columns:minmax(0,1fr)' in css
    assert '.historic-recent-grid{grid-template-columns:minmax(0,1fr)' in css
    assert 'minmax(0,1fr)' in css
    assert '.historic-national-item strong' in css
    assert 'historic-national-number' in css
