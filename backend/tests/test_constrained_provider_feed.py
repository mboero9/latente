"""Contingencia sin plan pago: feed del día completo y pausa de ESPN ante 403."""
from dataclasses import replace
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx

from app.config import settings
from app.db import session_scope
from app.models import ApiUsage, Fixture, League, Team, utcnow
import app.espn_football_fallback as espn
import app.worker as worker

ROOT = Path(__file__).resolve().parents[2]


class FakeClient:
    def __init__(self):
        self.calls = []

    def get(self, endpoint, params):
        self.calls.append((endpoint, dict(params)))
        return []


def api_settings(monkeypatch):
    monkeypatch.setattr(worker, "settings", replace(
        settings, mode="api", profile="live", league_scope="all", daily_budget=7500,
    ))


def test_free_quota_switches_live_poll_to_full_day_feed(monkeypatch):
    api_settings(monkeypatch)
    with session_scope() as db:
        db.add(ApiUsage(day=utcnow().date(), requests=40, provider_remaining=30))
    assert worker.constrained_provider_mode() is True
    client = FakeClient()
    seconds = worker.execute_job(client, "live", {})
    assert seconds >= 120
    assert len(client.calls) == 1
    endpoint, params = client.calls[0]
    assert endpoint == "/fixtures"
    assert "live" not in params
    assert params["timezone"] == "America/Argentina/Buenos_Aires"
    local_today = utcnow().astimezone(worker.LOCAL_TZ).date()
    assert params["date"] in {local_today.isoformat(), (local_today - timedelta(days=1)).isoformat()}


def test_paid_quota_keeps_global_live_feed(monkeypatch):
    api_settings(monkeypatch)
    with session_scope() as db:
        db.add(ApiUsage(day=utcnow().date(), requests=40, provider_remaining=7000))
    assert worker.constrained_provider_mode() is False
    client = FakeClient()
    worker.execute_job(client, "live", {})
    assert client.calls == [("/fixtures", {"live": "all"})]


def test_unknown_provider_quota_never_assumes_constrained_mode(monkeypatch):
    api_settings(monkeypatch)
    assert worker.constrained_provider_mode() is False
    with session_scope() as db:
        db.add(ApiUsage(day=utcnow().date(), requests=1, provider_remaining=None))
    assert worker.constrained_provider_mode() is False


def test_after_midnight_alternates_with_previous_day_only_for_pending_matches(monkeypatch):
    api_settings(monkeypatch)
    # 01:30 en Buenos Aires = 04:30 UTC.
    now = datetime(2026, 12, 20, 4, 30, tzinfo=timezone.utc)
    assert worker.constrained_feed_day(now).isoformat() == "2026-12-20"
    with session_scope() as db:
        db.add(League(source="api", id=517, name="Trofeo de Campeones", country="Argentina",
                      kind="Cup", season=2026, seasons=[2026]))
        db.add_all([Team(source="api", id=1, name="River Plate", country="Argentina"),
                    Team(source="api", id=2, name="Belgrano Cordoba", country="Argentina")])
    with session_scope() as db:
        db.add(Fixture(
            source="api", id=991, league_id=517, season=2026,
            kickoff=datetime(2026, 12, 20, 1, 0, tzinfo=timezone.utc),  # 22:00 del 19
            status="2H", home_id=1, away_id=2, updated_at=now,
        ))
    days = {worker.constrained_feed_day(now).isoformat() for _ in range(2)}
    assert days == {"2026-12-19", "2026-12-20"}
    # Ya de día solo se consulta la fecha local actual.
    later = datetime(2026, 12, 20, 12, 0, tzinfo=timezone.utc)
    assert worker.constrained_feed_day(later).isoformat() == "2026-12-20"


def test_espn_refusal_pauses_further_scoreboard_calls(monkeypatch):
    calls = []

    def handler(request):
        calls.append(str(request.url))
        return httpx.Response(403, request=request)

    real_client = httpx.Client
    monkeypatch.setattr(espn.httpx, "Client",
                        lambda **kw: real_client(transport=httpx.MockTransport(handler), **kw))
    monkeypatch.setattr(espn, "_paused_until", None)
    now = utcnow()
    fixtures = [
        {"id": 10 + i, "league_id": league, "kickoff": now - timedelta(minutes=30),
         "home": "A", "away": "B", "updated_at": now - timedelta(minutes=30),
         "status": "2H", "home_goals": 0, "away_goals": 0, "backup_provider": None}
        for i, league in enumerate((39, 140, 135))
    ]
    monkeypatch.setattr(espn, "_candidates", lambda _now: fixtures)
    first = espn.refresh_espn_fallback()
    assert len(calls) == 1, "tras un 403 no se consultan las demás ligas"
    assert first["errors"] == 1
    assert espn.espn_paused()
    second = espn.refresh_espn_fallback()
    assert second.get("paused") is True
    assert len(calls) == 1


def test_focus_keeps_recent_delayed_live_match_with_delay_label():
    source = (ROOT / "frontend/src/main.tsx").read_text(encoding="utf-8")
    assert "function hasDelayedLiveScore(" in source
    assert "const DELAYED_FOCUS_MAX_AGE_MS = 45 * 60_000;" in source
    spotlight = source.split("function selectSpotlight(", 1)[1].split("function Focus(", 1)[0]
    assert spotlight.index("if (seniorLive.length || live.length)") < spotlight.index("const delayedLive = ")
    assert spotlight.index("const delayedLive = ") < spotlight.index("const preview = ")
    # La tarjeta ya muestra la demora: no se etiqueta "En juego".
    assert "const delayedLive = LIVE.has(m.status) && m.stale;" in source
    assert "actualización demorada" in source
