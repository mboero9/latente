"""Live Inter Miami editorial priority and source-backed Messi goals, no double count."""
from pathlib import Path
from app.messi_tracker import is_messi, event_subtotal

ROOT=Path(__file__).resolve().parents[2]
def read(path):
    return (ROOT/path).read_text(encoding="utf-8")

def test_messi_match_goal_events_exclude_cancelled_own_goals():
    assert is_messi("Lionel Messi") and is_messi("L. Messi")
    assert not is_messi("Messi Junior")
    rows=[
      {"type":"Goal","detail":"Normal Goal","player":"L. Messi"},
      {"type":"Goal","detail":"Penalty","player":"Lionel Messi"},
      {"type":"Goal","detail":"Own Goal","player":"Lionel Messi"},
      {"type":"Goal","detail":"Cancelled Goal","player":"Lionel Messi"},
      {"type":"Goal","detail":"Missed Penalty","player":"Lionel Messi"},
      {"type":"Goal","detail":"Normal Goal","player":"Other Player"},
      {"type":"Card","detail":"Yellow Card","player":"Lionel Messi"},
    ]
    assert event_subtotal(rows)==2

def test_messi_goal_tracker_protects_official_totals_from_double_counting():
    tracker=read("frontend/src/messi-goal-tracker.tsx")
    backend=read("backend/app/messi_tracker.py")
    api=read("backend/app/main.py")
    assert '"/api/players/messi/goals"' in api
    assert 'league_id==253' in backend
    assert '"official_goals":record.goals if record else None' in backend
    assert '"verified_event_goals":subtotal if fixtures else None' in backend
    assert 'never' in backend.lower() and 'No external provider requests' in backend
    assert "best_known_goals!=null" in tracker
    assert "subtotal parcial" in tracker
    assert "DISPLAY_REFRESH_MS" in tracker

def test_clausura_2026_first_and_inter_miami_live_spotlight_at_top():
    main=read("frontend/src/main.tsx")
    assert 'key:"clausura",title:"Torneo Clausura 2026 · actual"' in main
    assert 'key:"apertura",title:"Torneo Apertura 2026 · archivo"' in main
    assert main.index('key:"clausura"') < main.index('key:"apertura"')
    assert 'argentinaLeagueName(league)' in main
    assert 'Clausura 2026 primero, Apertura 2026 debajo.' in main
    assert 'name==="inter miami" || name.startsWith("inter miami ")' in main
    assert 'score += 6000' in main
    assert 'interMiamiFocus && LIVE.has(interMiamiFocus.status)' in main
    assert '<MessiGoalTracker match={interMiamiFocus}/>' in main
    assert '"/api/fixtures/focus", live ? DISPLAY_REFRESH_MS : 10000' in main
    # Keep the source-backed endpoint for detailed match views, but do not\n    # mount the duplicate incidents feed on compact home cards.\n    assert '"/api/fixtures/live/incidents", DISPLAY_REFRESH_MS' not in main\n    assert '@app.get("/api/fixtures/live/incidents")' in read("backend/app/main.py")

def test_all_confirmed_goals_visible_even_after_five_cards():
    incidents=read("frontend/src/live-incidents.tsx")
    worker=read("backend/app/worker.py")
    assert 'incidents.filter(event=>event.kind==="goal")' in incidents
    assert '.slice(0,5)' in incidents
    assert 'cache_extended_fixtures(s, rows)' in worker
    assert '"live": "all"' in worker
    assert 'DISPLAY_REFRESH_MS = 5000' in read("frontend/src/api.ts")
