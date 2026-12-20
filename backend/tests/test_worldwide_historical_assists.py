"""Worldwide historical assists beside six national league histories.

Global tallies are *curated compilations* rather than FIFA league records;
UEFA and Premier League remain explicitly verified competition rankings.
"""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def read(path): return (ROOT/path).read_text(encoding="utf-8")

def test_world_assists_default_and_distinct_scope_switcher():
    s=read("frontend/src/historical-assists.tsx")
    assert 'type AssistTab="world"|"national"|"champions"|"premier"' in s
    assert 'useState<AssistTab>("world")' in s
    assert 'onClick={()=>setTab("world")}' in s
    assert 'onClick={()=>setTab("national")}' in s
    assert 'onClick={()=>setTab("champions")}' in s
    assert 'onClick={()=>setTab("premier")}' in s
    assert 'Lionel Messi",assists:CURRENT_STATS.messi.assists' in s
    assert 'Ferenc Puskás",assists:374' in s
    assert 'Pelé",assists:366' in s
    assert 'Johan Cruyff",assists:358' in s
    assert 'Kevin De Bruyne",assists:300' in s
    assert 'Lionel Messi",assists:67' in s
    assert 'Cristiano Ronaldo",assists:42' in s
    assert 'Ryan Giggs",assists:162' in s
    assert '15/10/2026' in s
    assert 'no existe un ranking oficial homologado por FIFA' in s
    assert 'board.official?' in s
    assert 'compilación orientativa, no homologada por FIFA' in s

def test_six_national_leagues_and_history_header_after_tv():
    archive=read("frontend/src/historical-leagues.tsx")
    for key in ("argentina","england","spain","italy","france","brazil"):
        assert key+":{" in archive
    world=read("frontend/src/world-scorers.tsx")
    assert '<HistoricalLeagueArchive/>' in world
    assert '<HistoricalAssists/>' in world
    assert 'asistencias-historicas' in world
    main=read("frontend/src/main.tsx")
    tv='["/tv", "📺 Dónde ver"]'
    history='["/world-scorers", "✦ HISTÓRICO"]'
    assert main.index(tv) < main.index(history)
    assert len(main[main.index(tv):main.index(history)].splitlines())==2

def test_responsive_four_tabs_world_ranking_mobile_cards():
    css=read("frontend/src/style.css")
    s=read("frontend/src/historical-assists.tsx")
    assert 'class="historical-assists-mobile"' in s
    assert '.historical-assist-tabs{flex-wrap:nowrap;overflow-x:auto;' in css
    assert '.historical-assists-desktop{display:none;}' in css
    assert '.historical-assist-value' in css


def test_historical_assists_selected_tab_is_legible_on_mobile():
    page=read("frontend/src/historical-assists.tsx")
    css=read("frontend/src/style.css")
    # The world tab must have *visible* text, not just the globe emoji.
    assert '<span class="assist-tab-label">Carrera mundial</span>' in page
    assert '<span class="assist-tab-label">Selecciones</span>' in page
    assert '<span class="assist-tab-label">Champions</span>' in page
    assert '<span class="assist-tab-label">Premier League</span>' in page
    assert 'aria-label="Carrera mundial, clubes y selecciones"' in page
    # New stronger specificity fixes blue-on-blue from the earlier
    # generic sports-tabs active background and scoped blue text rule.
    assert '.historical-assist-tabs.sports-tabs button.active,' in css
    assert 'background:#075e91;' in css
    assert 'color:#fff;' in css[css.index('/* 2026-10-18: readable historical-assists filters'):]
    block=css.split('/* 2026-10-18: readable historical-assists filters',1)[1]
    assert 'grid-template-columns:repeat(2,minmax(0,1fr))' in block
    assert 'overflow:visible;' in block
    assert 'min-height:46px;' in block
    assert 'white-space:normal;' in block
    assert 'button:focus-visible' in block
