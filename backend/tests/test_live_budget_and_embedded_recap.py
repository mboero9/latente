"""Guard 120-second live fixtures against background quota drain; no data deletion."""
from pathlib import Path

from app.config import settings
from app.db import session_scope
from app.models import ApiUsage, utcnow
from app.worker import budget_reserved_for_live, may_spend_on_background

ROOT = Path(__file__).resolve().parents[2]


def test_background_quota_reservation_prioritizes_live_without_faking_entitlement():
    reserve = budget_reserved_for_live()
    assert 0 <= reserve < settings.daily_budget
    with session_scope() as db:
        db.add(ApiUsage(day=utcnow().date(), requests=0))
    with session_scope() as db:
        assert may_spend_on_background(db) is (settings.daily_budget > reserve)
        usage = db.get(ApiUsage, utcnow().date())
        usage.requests = settings.daily_budget - reserve
    with session_scope() as db:
        assert not may_spend_on_background(db)


def test_provider_remaining_also_protects_the_actual_quota():
    reserve = budget_reserved_for_live()
    with session_scope() as db:
        db.add(ApiUsage(day=utcnow().date(), requests=0,
                        provider_remaining=max(0, reserve - 1)))
    with session_scope() as db:
        assert not may_spend_on_background(db)


def test_finished_highlights_open_verified_iframe_without_autoplay():
    view = (ROOT / "frontend/src/match-youtube-highlights.tsx").read_text()
    assert "const showPlayer = completed && !!id && (requested || playing)" in view
    assert "{showPlayer ? <iframe" in view
    assert "youtube-nocookie.com/embed/" in view
    assert "autoplay=1" not in view
    assert "VIDEO_ID.test(video.video_id)" in view
    assert "onClick={tryNextRecap}" in view


def test_quota_warning_does_not_become_betting_odds_in_english():
    translations = (ROOT / "frontend/src/i18n.ts").read_text()
    pt = (ROOT / "frontend/src/i18n-pt.ts").read_text()
    assert '"Cuota de consultas agotada": "Daily API request quota exhausted"' in translations
    assert '"Cuota de consultas agotada": "Limite diário de consultas à API atingido"' in pt


def test_no_destructive_cache_or_postgres_cleanup_in_live_worker():
    worker = (ROOT / "backend/app/worker.py").read_text()
    assert "budget_reserved_for_live()" in worker
    assert "settle_seconds = max(600, settings.live_seconds)" in worker
    assert "quota_safe_live_interval() if rows else max(600, settings.live_seconds)" in worker
    assert "TRUNCATE " not in worker
    assert "DROP TABLE" not in worker


def test_local_budget_upgrade_wakes_stale_live_job_without_resetting_provider_quota(monkeypatch):
    from dataclasses import replace
    from datetime import timedelta
    from types import SimpleNamespace
    import app.worker as worker
    from app.models import SyncJob

    now = utcnow()
    monkeypatch.setattr(worker, "settings", replace(settings, mode="api", profile="live", daily_budget=6000))
    usage = SimpleNamespace(requests=90, provider_remaining=7000, blocked_until=None)
    job = SimpleNamespace(
        failures=0, next_run=now + timedelta(hours=2),
        last_success=now - timedelta(hours=6),
        message="Cuota diaria agotada; se conserva la última copia",
    )
    class DB:
        def get(self, model, key):
            if model is ApiUsage:
                return usage
            if model is SyncJob:
                return job
            raise AssertionError("Unexpected model")
    db = DB()
    assert worker.wake_live_after_local_budget_upgrade(db, now)
    assert job.next_run == now
    assert usage.requests == 90
    assert usage.provider_remaining == 7000

    # An upstream quota of zero must not be bypassed under any circumstances.
    usage.provider_remaining = 0
    job.message = "Cuota diaria agotada; se conserva la última copia"
    job.next_run = now + timedelta(hours=2)
    assert not worker.wake_live_after_local_budget_upgrade(db, now)
    assert job.next_run > now
