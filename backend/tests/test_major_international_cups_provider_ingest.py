"""Full, bounded ingestion and honest frontend coverage for 6 major cups."""
from dataclasses import replace
from pathlib import Path

import pytest

from app import worker
from app.featured_cups import FEATURED_CUPS
from app.models import SyncJob

ROOT = Path(__file__).resolve().parents[2]

CUPS = {
    13: "CONMEBOL Libertadores",
    11: "CONMEBOL Sudamericana",
    2: "UEFA Champions League",
    3: "UEFA Europa League",
    848: "UEFA Conference League",
    16: "Concacaf Champions Cup",
}


def catalogue(league_id, standings=True, scorers=True):
    return {
        "league": {"id": league_id, "name": CUPS[league_id], "type": "Cup"},
        "country": {"name": "World"},
        "seasons": [
            {"year": 2026, "current": True,
             "coverage": {"standings": standings, "top_scorers": scorers}},
            {"year": 2025, "current": False,
             "coverage": {"standings": standings, "top_scorers": scorers}},
        ],
    }


def test_verified_six_ids_and_live_catalog_schedules_data_for_each(db, monkeypatch):
    assert FEATURED_CUPS == set(CUPS)
    monkeypatch.setattr(worker, "settings", replace(
        worker.settings, mode="api", league_scope="all",
        profile="live", league_ids=(128, 253),
    ))
    worker.save_catalog(db, [catalogue(i) for i in CUPS])
    db.flush()
    for league_id in CUPS:
        for year in (2026, 2025):
            for kind in ("fixtures", "standings", "scorers"):
                job = db.get(SyncJob, f"{kind}:{league_id}:{year}")
                assert job is not None
                assert job.params == {"league": league_id, "season": year}
        assert db.get(SyncJob, f"fixtures:{league_id}:2024") is None


def test_missing_provider_coverage_does_not_forge_standings_or_goals(db, monkeypatch):
    monkeypatch.setattr(worker, "settings", replace(
        worker.settings, mode="api", league_scope="all",
        profile="live", league_ids=(128,),
    ))
    worker.save_catalog(db, [catalogue(16, standings=False, scorers=False)])
    db.flush()
    assert db.get(SyncJob, "fixtures:16:2026") is not None
    assert db.get(SyncJob, "standings:16:2026") is None
    assert db.get(SyncJob, "scorers:16:2026") is None


def test_free_profile_prioritizes_fixtures_and_only_supported_stats(db, monkeypatch):
    monkeypatch.setattr(worker, "settings", replace(
        worker.settings, mode="api", league_scope="all",
        profile="free", league_ids=(128,),
    ))
    worker.save_catalog(db, [catalogue(848), catalogue(16, False, False)])
    db.flush()
    for kind in ("fixtures", "standings", "scorers"):
        assert db.get(SyncJob, f"{kind}:848:2026")
    assert db.get(SyncJob, "fixtures:16:2026")
    assert not db.get(SyncJob, "scorers:16:2026")


def test_focused_cups_open_on_verified_results_not_empty_bracket():
    main=(ROOT/"frontend/src/main.tsx").read_text(encoding="utf-8")
    overview=(ROOT/"frontend/src/international-cups.tsx").read_text(encoding="utf-8")
    worker_src=(ROOT/"backend/app/worker.py").read_text(encoding="utf-8")
    assert 'view === "league" && INTERNATIONAL_CUP_IDS.has(league.id)' in main
    assert "<InternationalCupOverview league={league}" in main
    assert 'INTERNATIONAL_CUP_IDS.has(league.id) ? "Resumen"' in main
    assert 'new Set([13,11,2,3,848,16])' in overview
    assert "/recent?season=" in overview
    assert "/standings?season=" in overview
    assert "/scorers?season=" in overview
    assert "leagueHonours(league.id)" in overview
    assert "No se fabrican resultados" in overview
    assert "Tabla parcial, NO oficial" in overview
    assert 'href={`#/bracket/${league.id}`}' in overview
    assert "intlcups_2026_v1" in worker_src


def test_recent_champions_are_official_with_no_future_2026_27_winner():
    honours=(ROOT/"frontend/src/league-honours.ts").read_text(encoding="utf-8")
    for key in ("3:{trophy:", "848:{trophy:", "16:{trophy:"):
        assert key in honours
    assert 'edition:"2025/26",winner:"Aston Villa"' in honours
    assert 'edition:"2024/25",winner:"Tottenham Hotspur"' in honours
    assert 'edition:"2025/26",winner:"Crystal Palace"' in honours
    assert 'edition:"2026",winner:"Toluca"' in honours
    assert 'edition:"2025",winner:"Cruz Azul"' in honours
    assert 'edition:"2026/27",winner:' not in honours
