"""Verified career totals must agree across the four legends and historical scorers."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def code(path):
    return (ROOT / path).read_text(encoding="utf-8")

def test_active_legend_cards_and_historical_scorers_have_one_calculator():
    shared = code("frontend/src/career-goal-totals.ts")
    legends = code("frontend/src/football-legends.tsx")
    scorers = code("frontend/src/world-scorers.tsx")
    assert "export function useCareerTotals()" in shared
    assert "useCareerTotals()" in legends and "useCareerTotals()" in scorers
    assert 'career.messi.goals' in legends
    assert 'career.cristiano.goals' in legends
    assert "const players = LEGENDS.map(" in legends
    assert "players.map(p=><td" in legends
    assert "players={players}" in legends
    assert '...totals[id]' in scorers
    assert "disputedNote" in legends and "disputedNote" in scorers

def test_no_double_count_mls_goals_or_duplicate_fixtures():
    shared = code("frontend/src/career-goal-totals.ts")
    assert 'const seen = new Set<string>();' in shared
    assert 'seen.has(event.event_id)' in shared
    assert 'event.verified_total !== goals + event.goals' in shared
    assert 'messiReport.career_best_known > result.messi.goals' in shared
    assert 'goals: messiReport.career_best_known' in shared
    assert "useApi<MessiCareerReport>" in shared

def test_ronaldo_spl_982_and_opta_disputed_attribution_stay_visible():
    data = json.loads(code("frontend/src/historical-verified-events.json"))
    events = [e for e in data["events"] if e["player"] == "Cristiano Ronaldo"]
    assert len({e["event_id"] for e in events}) == len(events)
    verified = next(e for e in events if e["date"] == "2026-10-23")
    assert verified["verified_total"] == 982
    assert verified["goals"] == 1
    assert verified["disputed_with"].startswith("https://optaplayerstats.statsperform.com/")
    assert "Andrei Girotto" in verified["disputed_note"]
    assert "https://www.spl.com.sa/" in verified["official_source"]
