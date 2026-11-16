"""Regression: an old Railway autosync allowlist cannot hide supported sports."""
from datetime import date

from app.other_sports import SPORTS
from app.sports_scheduler import due_jobs


def test_all_api_sports_disciplines_are_scheduled_with_legacy_env(db, monkeypatch):
    # Rugby is ingested by the dedicated rugby pipeline.
    monkeypatch.setenv("SPORTS_AUTOSYNC", "mma")
    jobs = due_jobs(today=date(2026, 11, 15))
    scheduled = {sport for sport, kind, ref, _ in jobs if kind == "games"}
    assert scheduled == set(SPORTS) - {"rugby"}
    for sport in scheduled:
        assert any(s == sport and kind == "games" and ref == "2026-11-15"
                   for s, kind, ref, _ in jobs)
