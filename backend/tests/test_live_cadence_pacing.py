"""The global football feed must pace scarce provider quota safely."""
from datetime import datetime, timedelta, timezone
from dataclasses import replace
from app import worker
from app.db import session_scope
from app.models import ApiUsage


def test_quota_paces_live_polling_and_keeps_header_limit(monkeypatch, db):
    now = datetime(2026, 10, 23, 0, 0, tzinfo=timezone.utc)
    monkeypatch.setenv("LIVE_INTERVAL_SECONDS", "120")
    monkeypatch.setattr(worker, "settings",
                        replace(worker.settings, profile="live", daily_budget=1000))
    with session_scope() as session:
        session.add(ApiUsage(day=now.date(), requests=1, provider_remaining=999))
    fast = worker.quota_safe_live_interval(now)
    assert 120 <= fast <= 180
    with session_scope() as session:
        quota = session.get(ApiUsage, now.date())
        quota.requests = 10
        quota.provider_remaining = 200
    limited = worker.quota_safe_live_interval(now)
    assert limited > 180 and limited >= fast


def test_background_reservation_drops_later_in_day(monkeypatch):
    now = datetime(2026, 10, 23, 0, 0, tzinfo=timezone.utc)
    monkeypatch.setenv("LIVE_INTERVAL_SECONDS", "120")
    monkeypatch.setattr(worker, "settings",
                        replace(worker.settings, profile="live", daily_budget=600))
    morning = worker.budget_reserved_for_live(now)
    evening = worker.budget_reserved_for_live(now + timedelta(hours=20))
    assert 0 < evening < morning < 600
