"""Official one-off Austin qualifying fallback never masquerades as live data."""
from datetime import datetime, timezone
from app.f1_official_austin import austin_qualifying_snapshot, SOURCE


def at(day, hour, minute=0):
    return datetime(2026, 10, day, hour, minute, tzinfo=timezone.utc)


def test_austin_published_after_qualifying_before_race_only():
    assert austin_qualifying_snapshot(at(24, 21, 59)) is None
    data = austin_qualifying_snapshot(at(24, 22))
    assert data["grid"] is False
    assert data["kind"] == "qualifying"
    assert data["official_url"] == SOURCE
    assert len(data["rows"]) == 22
    assert data["rows"][0]["driver"] == "Kimi Antonelli"
    assert data["rows"][0]["rank"] == 1
    assert data["rows"][4]["team"] == "Ferrari"
    assert austin_qualifying_snapshot(at(25, 19, 59)) is not None
    assert austin_qualifying_snapshot(at(25, 20)) is None


def test_main_prioritizes_paid_grid_over_curated_result():
    from pathlib import Path
    source = (Path(__file__).resolve().parents[1] / "app/main.py").read_text(encoding="utf-8")
    assert 'grid.get("completed") or austin_qualifying_snapshot()' in source
