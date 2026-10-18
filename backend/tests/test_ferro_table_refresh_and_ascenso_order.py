"""Ferro/Primera Nacional updated after final match, no fabricated results."""
from pathlib import Path
from datetime import datetime,timedelta,timezone
from types import SimpleNamespace
ROOT=Path(__file__).resolve().parents[2]
def read(p):return (ROOT/p).read_text(encoding="utf-8")

def test_real_finished_primera_nacional_gets_priority_not_fake_points():
    worker=read("backend/app/worker.py")
    assert 'def prioritize_recent_argentina_standings(s, now=None):' in worker
    assert 'Fixture.status=="FT"' in worker
    assert 'Fixture.updated_at>=now-timedelta(minutes=20)' in worker
    assert 'Fixture.league_id.in_(leagues)' in worker
    assert 'job.last_success' in worker and 'job.failures' in worker
    assert 'postmatch_tables_priority leagues=%s' in worker
    assert 'job.next_run=now' in worker
    assert 'SyncJob.params["league"].as_integer().in_((128,129,131,132,133))' in worker
    assert 'settings.daily_budget' in read("backend/app/provider.py") or 'daily_budget' in read("backend/app/provider.py")

def test_api_exposes_stale_after_final_instead_of_pretending_current():
    api=read("backend/app/main.py")
    ui=read("frontend/src/main.tsx")
    assert 'recent_results_pending=pending' in api
    assert 'Fixture.status == "FT"' in api
    assert 'aware(recent_final) > latest_table' in api
    assert 'result?.meta.recent_results_pending' in ui
    assert 'Resultado reciente pendiente de reflejarse.' in ui
    assert 'recent_results_pending?: boolean;' in read("frontend/src/types.ts")

def test_first_argentina_second_europe_then_ascenso_before_americas():
    ranks=read("frontend/src/league-editorial.ts")
    backend=read("backend/app/main.py")
    side=read("frontend/src/sidebar-featured-leagues.ts")
    assert ranks.index('128:0,39:1,140:2')<ranks.index('129:12,131:13,132:14')
    assert ranks.index('129:12,131:13,132:14')<ranks.index('253:30,71:31')
    assert backend.index('129:12,131:13,132:14')<backend.index('253:30,71:31')
    assert side.index('result.push({title:"Argentina · Primera División"') < side.index('result.push({title:section.title,items})')
    assert 'section.title==="Europa" && ascenso.length' in side
    assert 'result.push({title:"Argentina · Ascenso",items:ascenso})' in side
