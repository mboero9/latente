"""First Division displays current 2026 Clausura BEFORE archived Apertura."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def src(path):return (ROOT/path).read_text(encoding="utf-8")

def test_primera_has_two_ordered_phase_sections_and_annual_after():
    page=src("frontend/src/main.tsx")
    table=page.split("function TableView({ league }:",1)[1].split("function ScorersView",1)[0]
    assert 'key:"clausura",title:"Torneo Clausura 2026 · actual"' in table
    assert 'key:"apertura",title:"Torneo Apertura 2026 · archivo"' in table
    assert table.index('key:"clausura"') < table.index('key:"apertura"')
    assert 'groups:groups.filter(g=>!/apertura/i.test(g))' in table
    assert 'groups:groups.filter(g=>/apertura/i.test(g))' in table
    assert table.index('stages.map((stage)') < table.index('<ArgentinaAnnual/>')
    assert 'www.ligaprofesional.ar/torneo-clausura-mercado-libre-2026/' in table
    assert 'www.ligaprofesional.ar/torneo-apertura-2026/' in table
    assert 'Etapa no identificada por la fuente' in table
    assert '.argentina-standings-stage-heading' in src("frontend/src/style.css")

def test_messi_historical_stays_at_least_936_even_if_api_lags():
    page=src("frontend/src/world-scorers.tsx")
    shared=src("frontend/src/career-goals.ts")
    assert 'name:"Lionel Messi",goals:936,asOf:"17/10/2026"' in shared
    assert 'ACTIVE_CAREER_BASELINES["Lionel Messi"]' in page
    assert 'useCareerGoals()' in page
    assert 'careerTotal<=current.goals' in shared
    assert 'liveRows.map((p,i)' in page
    assert 'liveRows.slice(0,2)' in page
    assert 'MESSI_CAREER_VERIFIED_MINIMUM_2026 = 936' in src("backend/app/messi_tracker.py")
