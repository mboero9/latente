"""Real, consented newsletters driven by Railway's existing ingest leader.

Send at 08:00 AR daily, 08:00/20:00 AR twice daily, Monday 08:00 AR
weekly. The worker wakes every 10 minutes; it never needs one cron per
subscriber. Delivery rows persist across deploys and provide retry safety.
No fabricated stories or results, no new provider calls for scores.
"""
from __future__ import annotations

import logging
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, time, timedelta, timezone
from html import escape
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, UniqueConstraint, select
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base, session_scope
from .models import Fixture, League, SportSnapshot, Team
from .subscriptions import (
    SPORT_LABELS, SPORTS, SportsSubscriber, resend_ready, send_resend_email,
    unsubscribe_url,
)

log = logging.getLogger("latente.newsletter")
AR = ZoneInfo("America/Argentina/Buenos_Aires")
SEND_HOURS = {"daily": (8,), "twice_daily": (8, 20), "weekly": (8,)}
RETRY_DELAY = timedelta(minutes=20)
FINISHED = frozenset({"FT", "AET", "PEN", "AWD", "WO", "CANC"}) - {"CANC"}
OTHER_FINAL = frozenset({"FT", "FINAL", "FINISHED", "ENDED", "AET", "PEN", "3", "AFTER EXTRA TIME", "GAME FINISHED", "MATCH FINISHED", "FULL TIME", "AFTER PENALTIES"})
MAX_DELIVERIES_PER_RUN = 12


class DigestDelivery(Base):
    __tablename__ = "subscriber_digest_deliveries"
    __table_args__ = (
        UniqueConstraint("subscriber_id", "slot", name="uq_subscriber_digest_slot"),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    subscriber_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("sports_subscribers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    slot: Mapped[str] = mapped_column(String(40), nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="pending")
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    claimed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    payload: Mapped[dict | None] = mapped_column(JSON)


def aware(dt: datetime | None) -> datetime | None:
    return (dt.replace(tzinfo=timezone.utc) if dt and dt.tzinfo is None else dt)


def due_slot(frequency: str, now: datetime) -> tuple[str, datetime, timedelta]:
    """Return newest scheduled slot at or before now; no backlog storm."""
    local = now.astimezone(AR)
    if frequency not in SEND_HOURS:
        raise ValueError("Unknown subscription frequency")
    if frequency == "weekly":
        monday = local.date() - timedelta(days=local.weekday())
        slot = datetime.combine(monday, time(8), AR)
        if local < slot:
            slot -= timedelta(days=7)
        window = timedelta(days=7)
    elif frequency == "daily":
        slot = datetime.combine(local.date(), time(8), AR)
        if local < slot:
            slot -= timedelta(days=1)
        window = timedelta(days=1)
    else:
        slot = datetime.combine(local.date(), time(20 if local.hour >= 20 else 8), AR)
        if local < slot:
            slot -= timedelta(hours=12)
        window = timedelta(hours=12)
    key = f"{frequency}:{slot:%Y%m%dT%H}"
    return key, slot.astimezone(timezone.utc), window


def chosen_sports(sub: SportsSubscriber) -> list[str]:
    selections = sub.sports if isinstance(sub.sports, list) else ["all"]
    if "all" in selections or not selections:
        return sorted(SPORTS - {"all"})
    return list(dict.fromkeys(s for s in selections if s in SPORTS and s != "all"))


def news_by_sport(sports: list[str], window: timedelta = timedelta(hours=36)) -> dict[str, list[dict]]:
    """Bound source-backed discovery so 21 subscriptions cannot OOM ingest.

    Every requested sport remains eligible on a rotating day-based schedule.
    Missing articles are never replaced with another sport's news.
    """
    from .activity_news import _activity_snapshot, _sport_news
    import time as time_module
    bucket = int(time_module.time() // 1800)
    if len(sports) > 6:
        featured = [sport for sport in ("futbol", "nba", "f1", "rugby")
                    if sport in sports]
        remaining = sorted(set(sports) - set(featured))
        day_index = datetime.now(AR).date().toordinal() % len(remaining) if remaining else 0
        rotated = remaining[day_index:] + remaining[:day_index]
        selected = (featured + rotated)[:6]
        log.info("newsletter_news_source_budget selected=%s requested=%s",
                 len(selected), len(sports))
        sports = selected

    def fetch(sport: str):
        source_sport = "tenis" if sport == "tennis" else sport
        try:
            rows = (_sport_news(source_sport, 5, lookback_hours=168)
                    if window >= timedelta(days=7) else
                    _activity_snapshot(source_sport, bucket).get("items", []))
            return sport, [row for row in rows if (
                isinstance(row, dict) and row.get("verified") is True and
                row.get("title") and row.get("source_url") and row.get("published_at")
            )][:5 if window >= timedelta(days=7) else 3]
        except (ValueError, httpx.HTTPError, RuntimeError) as exc:
            log.warning("newsletter_news_unavailable sport=%s type=%s", sport, type(exc).__name__)
            return sport, []

    with ThreadPoolExecutor(max_workers=min(2, max(1, len(sports)))) as pool:
        return dict(pool.map(fetch, sports))


def _event_in_period(raw: object, now: datetime, window: timedelta) -> bool:
    """Exclude dated events outside the subscriber's selected time window.

    Date-only rows cannot prove a 12-hour range. For the longer windows,
    their local calendar date is allowed only within the calendar span.
    """
    if not isinstance(raw, str) or not raw.strip():
        return False
    value = raw.strip()
    if len(value) == 10:
        if window < timedelta(days=1):
            return False
        try:
            from datetime import date
            day = date.fromisoformat(value)
            local = now.astimezone(AR)
            return (local - window).date() <= day <= local.date()
        except ValueError:
            return False
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        parsed = parsed.replace(tzinfo=AR) if parsed.tzinfo is None else parsed
        return now - window <= parsed.astimezone(timezone.utc) <= now
    except ValueError:
        return False


def results_by_sport(sports: list[str], now: datetime, window: timedelta) -> dict[str, list[dict]]:
    """Read only stored finished scores. No HTTP calls or fictional results."""
    result: dict[str, list[dict]] = {sport: [] for sport in sports}
    cutoff = now - window
    with session_scope() as db:
        if "futbol" in result:
            rows = list(db.scalars(select(Fixture).where(
                Fixture.source == "api",
                Fixture.kickoff >= cutoff,
                Fixture.kickoff <= now,
                Fixture.status.in_(FINISHED),
                Fixture.home_goals.is_not(None), Fixture.away_goals.is_not(None),
            ).order_by(Fixture.kickoff.desc()).limit(500 if window >= timedelta(days=7) else 150)))
            for match in rows:
                local = db.get(Team, ("api", match.home_id))
                away = db.get(Team, ("api", match.away_id))
                league = db.get(League, ("api", match.league_id))
                if not local or not away:
                    continue
                result["futbol"].append({
                    "title": f"{local.name} {match.home_goals} – {match.away_goals} {away.name}",
                    "context": league.name if league else "Fútbol",
                    "url": f"https://latente.ar/#/match/{match.id}",
                    "date": match.kickoff.isoformat(),
                    "country": league.country if league else "",
                })
        others = [sport for sport in sports if sport != "futbol"]
        if others:
            first = cutoff.astimezone(AR).date().isoformat()
            last = now.astimezone(AR).date().isoformat()
            snapshots = list(db.scalars(select(SportSnapshot).where(
                SportSnapshot.sport.in_(others),
                SportSnapshot.dataset == "games",
                SportSnapshot.ref >= first, SportSnapshot.ref <= last,
            )))
            seen: dict[str, set[str]] = {sport: set() for sport in others}
            for snap in sorted(snapshots, key=lambda row: row.ref, reverse=True):
                for match in (snap.data or []):
                    if not isinstance(match, dict) or not _event_in_period(
                        match.get("date"), now, window
                    ):
                        continue
                    status = str(match.get("status") or "").upper()
                    if status not in OTHER_FINAL:
                        continue
                    home, away = match.get("home"), match.get("away")
                    h, a = match.get("home_score"), match.get("away_score")
                    title = None
                    if home and away and type(h) in (int, float) and type(a) in (int, float):
                        title = f"{home} {h:g} – {a:g} {away}"
                    elif snap.sport == "mma" and home and away and (
                        match.get("home_winner") is True or match.get("away_winner") is True
                    ):
                        winner = home if match.get("home_winner") is True else away
                        title = f"{winner} ganó ante {away if winner == home else home}"
                    if not title:
                        continue
                    ident = str(match.get("id") or title)
                    if ident in seen[snap.sport]:
                        continue
                    seen[snap.sport].add(ident)
                    result[snap.sport].append({
                        "title": title,
                        "context": str(match.get("league") or SPORT_LABELS.get(snap.sport, snap.sport)),
                        "url": f"https://latente.ar/#/sport/{snap.sport}",
                        "date": str(match.get("date") or snap.ref),
                        "country": str(match.get("country") or ""),
                    })
    return result


def prioritize(items: list[dict], favorite: str | None, country: str | None, limit: int) -> list[dict]:
    team = (favorite or "").strip().casefold()
    country = (country or "").strip().casefold()
    if not team and not country:
        return items[:limit]
    return sorted(items, key=lambda item: (
        -(2 if team and team in str(item.get("title", "")).casefold() else 0),
        -(1 if country and country in str(item.get("country", "")).casefold() else 0),
    ))[:limit]


def compose_digest(sub: SportsSubscriber, key: str, now: datetime, period: timedelta,
                   headlines: dict[str, list[dict]], results: dict[str, list[dict]]) -> dict | None:
    sports = chosen_sports(sub)
    freq = {"daily": "diario", "twice_daily": "de 12 horas", "weekly": "semanal"}.get(sub.frequency, "deportivo")
    subject = f"Latente · Resumen {freq} · {now.astimezone(AR):%d/%m/%Y}"
    pieces = [f"Hola {sub.first_name},", "",
              "Estas son las novedades verificadas según tu selección en Latente.",
              f"Frecuencia: {freq}.", ""]
    sections = []
    any_content = False
    for sport in sports:
        news = prioritize(headlines.get(sport, []), sub.favorite_team, sub.country, 2 if len(sports)>7 else 3) if sub.send_news else []
        scores = prioritize(results.get(sport, []), sub.favorite_team, sub.country, 3) if sub.send_results else []
        if not news and not scores:
            continue
        any_content = True
        label = SPORT_LABELS.get(sport, sport)
        pieces.extend([label.upper(), "-" * len(label)])
        html_parts = [f'<h2 style="font-size:17px;color:#50caff">{escape(label)}</h2>']
        if news:
            pieces.append("NOTICIAS")
            html_parts.append("<h3>Noticias</h3><ul>")
            for item in news:
                title, link, source = str(item["title"]), str(item["source_url"]), str(item["source"])
                pieces.append(f"• {title} — {source}\n  {link}")
                html_parts.append(
                    f'<li><a href="{escape(link, quote=True)}">{escape(title)}</a>'
                    f' <small>({escape(source)})</small></li>'
                )
            html_parts.append("</ul>")
        if scores:
            pieces.append("RESULTADOS")
            html_parts.append("<h3>Resultados</h3><ul>")
            for item in scores:
                title, link = str(item["title"]), str(item["url"])
                pieces.append(f"• {title}\n  {link}")
                html_parts.append(f'<li>{escape(title)} · <a href="{escape(link, quote=True)}">Ver en Latente</a></li>')
            html_parts.append("</ul>")
        pieces.append("")
        sections.extend(html_parts)
    if not any_content:
        # Skip this cycle instead of sending fabricated/empty news digests.
        return None
    optout = unsubscribe_url(getattr(sub, "id", 0), sub.email)
    pieces.extend([
        "Los datos se basan en las fuentes disponibles al momento del envío.",
        "Ver más: https://latente.ar/",
        ("Para dejar de recibir estos correos: " + optout
         if optout else "Para dejar de recibir estos correos, escribí a contacto@latente.ar."),
    ])
    text_body = "\n".join(pieces)
    html_body = (
        '<!doctype html><html lang="es"><meta charset="utf-8"><body '
        'style="background:#0b1622;color:#ecf5fc;font-family:Arial,sans-serif;padding:20px">'
        '<div style="max-width:620px;margin:auto"><img alt="Latente" width="220" '
        'src="https://latente.ar/latente-logo-3d.png">'
        f'<h1 style="font-size:23px">Resumen {escape(freq)}</h1>'
        f'<p>Hola {escape(sub.first_name)}, estas son las novedades de tus deportes.</p>'
        + "\n".join(sections)
        + '<hr><p><a href="https://latente.ar/" style="color:#50caff">Ver Latente</a></p>'
        + ('<small>Podés cancelar tu suscripción cuando quieras: '
           '<a href="' + escape(optout, quote=True)
           + '" style="color:#50caff">Dar de baja</a>.</small>'
           if optout else '<small>Para solicitar la baja escribí a contacto@latente.ar.</small>')
        + '</div></body></html>'
    )
    payload = {
        "from": os.getenv("SUBSCRIPTION_RESEND_FROM") or "Latente <noticias@mbdevs.xyz>",
        "to": [sub.email],
        "subject": subject,
        "html": html_body,
        "text": text_body,
    }
    if optout:
        payload["headers"] = {
            "List-Unsubscribe": "<" + optout + ">",
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            "List-Id": "Latente Noticias y Resultados <boletin.latente.ar>",
        }
    return payload



def send_manual_test_email() -> None:
    """One-off admin-triggered integration test for the production Resend path.

    Requires an explicit SUBSCRIPTION_TEST_TO environment variable; no public
    endpoint or automatic subscriber creation. Records acceptance in PostgreSQL
    to avoid duplicate emails during Railway rolling deployments.
    """
    import hashlib
    import re
    from .models import WorkerState

    recipient = os.getenv("SUBSCRIPTION_TEST_TO", "").strip().casefold()
    if not recipient:
        return
    if not re.fullmatch(r"[^@\s<>]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+", recipient):
        log.warning("newsletter_test_invalid_recipient")
        return

    fingerprint = hashlib.sha256(("latente-test:" + recipient).encode()).hexdigest()[:18]
    marker = "accepted:" + fingerprint
    with session_scope() as db:
        state = db.get(WorkerState, "testmail")
        if state and state.message == marker:
            log.info("newsletter_test_already_accepted")
            return

    text_body = (
        "Hola,\n\nEste es un CORREO DE PRUEBA de Latente.\n\n"
        "Estamos comprobando que el sistema de suscripciones puede enviar "
        "mensajes mediante Resend desde Railway.\n\n"
        "Los resúmenes reales se generan con tus preferencias: noticias, "
        "resultados, deportes y frecuencia.\n\n"
        "Este correo de prueba no modifica ninguna suscripción.\n\n"
        "Latente · https://latente.ar/\n"
    )
    html_body = (
        '<!doctype html><html lang="es"><meta charset="utf-8">'
        '<body style="margin:0;background:#0b1622;color:#ebf5fc;font-family:Arial,sans-serif;">'
        '<div style="padding:32px 16px;max-width:580px;margin:auto;text-align:center">'
        '<img src="https://latente.ar/latente-logo-3d.png" alt="Latente" width="270" '
        'style="max-width:100%;height:auto"><hr style="border-color:#2189b8">'
        '<h1 style="font-size:25px">Correo de prueba de Latente</h1>'
        '<p style="font-size:16px;line-height:1.6">Estamos verificando el envío '
        'de noticias y resultados a través de Resend y Railway.</p>'
        '<p>Este mensaje es una prueba y no cambia tus preferencias.</p>'
        '<p><a href="https://latente.ar/" style="color:#51caff">Visitar Latente</a></p>'
        '</div></body></html>'
    )
    payload = {
        "from": os.getenv("SUBSCRIPTION_RESEND_FROM") or "Latente <noticias@mbdevs.xyz>",
        "to": [recipient],
        "subject": "Latente · Correo de prueba de suscripciones",
        "text": text_body,
        "html": html_body,
    }
    try:
        with httpx.Client(timeout=15, follow_redirects=False) as client:
            response = send_resend_email(client, "manual-test", 0, payload)
        if response.status_code in (200, 201, 202):
            with session_scope() as db:
                state = db.get(WorkerState, "testmail")
                if state is None:
                    db.add(WorkerState(source="testmail", heartbeat=datetime.now(timezone.utc),
                                       message=marker))
                else:
                    state.heartbeat = datetime.now(timezone.utc)
                    state.message = marker
            log.info("newsletter_test_accepted status=%s", response.status_code)
        else:
            log.warning("newsletter_test_rejected status=%s", response.status_code)
    except (httpx.HTTPError, OSError, ValueError) as exc:
        log.warning("newsletter_test_error_type=%s", type(exc).__name__)



def send_real_digest_test() -> None:
    """Send one explicitly requested REAL digest preview, never a canned email.

    The test honors persisted choices if the recipient is already subscribed.
    Otherwise it uses the selection shown by the owner: noticias + resultados,
    todos los deportes, diario, Argentina. It does not enroll the recipient.
    """
    import hashlib
    import re
    from types import SimpleNamespace
    from .models import WorkerState

    recipient = os.getenv("SUBSCRIPTION_REAL_TEST_TO", "").strip().casefold()
    if not recipient:
        return
    if not re.fullmatch(r"[^@\s<>]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+", recipient):
        log.warning("newsletter_real_test_invalid_recipient")
        return
    stamp = hashlib.sha256(("latente-real-digest-v2:" + recipient + ":" + os.getenv("SUBSCRIPTION_RESEND_FROM", "")).encode()).hexdigest()[:18]
    marker = "accepted:" + stamp
    with session_scope() as db:
        prior = db.get(WorkerState, "realdgst")
        if prior and prior.message == marker:
            log.info("newsletter_real_test_already_accepted")
            return
        match = db.scalar(select(SportsSubscriber).where(SportsSubscriber.email == recipient))
        if match and match.active:
            prefs = dict(
                first_name=match.first_name, email=recipient,
                sports=list(match.sports or ["all"]),
                send_news=bool(match.send_news), send_results=bool(match.send_results),
                frequency=match.frequency,
                country=match.country, favorite_team=match.favorite_team,
            )
            from_saved = True
        else:
            prefs = dict(
                first_name="Suscriptor", email=recipient, sports=["all"],
                send_news=True, send_results=True, frequency="daily",
                country="Argentina", favorite_team=None,
            )
            from_saved = False

    sub = SimpleNamespace(**prefs)
    now = datetime.now(timezone.utc)
    sports = chosen_sports(sub)
    # The one-off preview is intentionally bounded to the leading four news
    # feeds when ALL sports are selected. Its results still cover every sport.
    # Scheduled subscriber digests retain their full preference list.
    preview_news_sports = sports if len(sports) <= 8 else [
        name for name in ("futbol", "nba", "f1", "rugby") if name in sports
    ]
    news = news_by_sport(preview_news_sports) if sub.send_news else {}
    scores = results_by_sport(sports, now, timedelta(days=1)) if sub.send_results else {}
    total_news = sum(len(x) for x in news.values())
    total_scores = sum(len(x) for x in scores.values())
    payload = compose_digest(sub, "manual-real-digest", now, timedelta(days=1), news, scores)
    if not payload:
        log.warning("newsletter_real_test_no_verified_content sports=%s", len(sports))
        return
    payload["subject"] = "PRUEBA REAL · " + payload["subject"]
    payload["text"] = ("Este correo es una prueba solicitada. Incluye información "
                       "verificada disponible y no modifica tu suscripción.\n\n"
                       + payload["text"])
    payload["html"] = payload["html"].replace(
        '<h1 style="font-size:23px">', 
        '<p style="color:#52d3f4;font-weight:bold">PRUEBA REAL DE ENVÍO · Datos actuales</p>'
        '<h1 style="font-size:23px">', 1,
    )
    try:
        with httpx.Client(timeout=20, follow_redirects=False) as client:
            response = send_resend_email(client, "real-digest-test", 0, payload)
        if response.status_code in (200, 201, 202):
            with session_scope() as db:
                state = db.get(WorkerState, "realdgst")
                if state is None:
                    db.add(WorkerState(source="realdgst", heartbeat=datetime.now(timezone.utc),
                                       message=marker))
                else:
                    state.heartbeat = datetime.now(timezone.utc)
                    state.message = marker
            sent_id = ""
            try:
                sent_id = str(response.json().get("id") or "")[:64]
            except (ValueError, AttributeError):
                pass
            log.info(
                "newsletter_real_test_accepted status=%s saved_prefs=%s sports=%s "
                "news_found=%s results_found=%s resend_id=%s",
                response.status_code, from_saved, len(sports), total_news,
                total_scores, sent_id,
            )
        else:
            log.warning(
                "newsletter_real_test_rejected status=%s sports=%s news=%s results=%s",
                response.status_code, len(sports), total_news, total_scores,
            )
    except (httpx.HTTPError, OSError, ValueError) as exc:
        log.warning("newsletter_real_test_error_type=%s", type(exc).__name__)


def dispatch_due_digests(now: datetime | None = None) -> dict[str, int]:
    """Called by the ingestion leader, at most every ten minutes."""
    if not resend_ready():
        log.warning("newsletter_dispatch_disabled: Resend key not configured for ingest")
        return {"sent": 0, "failed": 0, "due": 0}
    if os.getenv("SUBSCRIPTION_DIAGNOSE") == "1":
        from .email_deliverability import diagnose
        diagnose()
    send_manual_test_email()
    send_real_digest_test()
    now = aware(now) or datetime.now(timezone.utc)
    candidates = []
    with session_scope() as db:
        subs = list(db.scalars(
            select(SportsSubscriber).where(
                SportsSubscriber.active.is_(True),
                SportsSubscriber.consent_at.is_not(None),
            ).order_by(SportsSubscriber.id).limit(5000)
        ))
        for sub in subs:
            key, slot_start, window = due_slot(sub.frequency, now)
            if (aware(sub.created_at) or now) > slot_start:
                continue
            delivery = db.scalar(select(DigestDelivery).where(
                DigestDelivery.subscriber_id == sub.id, DigestDelivery.slot == key
            ))
            if delivery:
                if delivery.sent_at or delivery.attempts >= 4 or (
                    aware(delivery.claimed_at) and now - aware(delivery.claimed_at) < RETRY_DELAY
                ):
                    continue
            else:
                delivery = DigestDelivery(subscriber_id=sub.id, slot=key)
                db.add(delivery)
                db.flush()
            delivery.status = "sending"
            delivery.attempts += 1
            delivery.claimed_at = now
            candidates.append((sub.id, delivery.id, key, window, chosen_sports(sub), bool(sub.send_news)))
            if len(candidates) >= MAX_DELIVERIES_PER_RUN:
                break
    if not candidates:
        log.info("newsletter_dispatch active_subscribers=%s due=0 sent=0 failed=0", len(subs))
        return {"sent": 0, "failed": 0, "due": 0}

    # Capture scalar preferences inside the DB transaction above. Never
    # dereference expired SQLAlchemy ORM objects after the session closes.
    needed_sports = sorted({sport for _, _, _, _, sports, _ in candidates for sport in sports})
    news_sports = sorted({sport for _, _, _, _, sports, wants_news in candidates
                          if wants_news for sport in sports})
    # Retrieve week-long article history only for subscribers who chose weekly.
    # Keep the current Home/API freshness rules unchanged.
    news_cache: dict[str, dict[str, list[dict]]] = {}
    for _, _, _, window, _, wants_news in candidates:
        if wants_news:
            bucket = str(int(window.total_seconds()))
            if bucket not in news_cache:
                news_cache[bucket] = news_by_sport(news_sports, window)
    results_cache: dict[str, dict[str, list[dict]]] = {}
    sent = failed = 0
    for subid, delivery_id, key, window, sports, wants_news in candidates:
        try:
            with session_scope() as db:
                sub = db.get(SportsSubscriber, subid)
                delivery = db.get(DigestDelivery, delivery_id)
                if not sub or not sub.active or not delivery:
                    continue
                payload = delivery.payload
                if payload is None:
                    window_key = str(int(window.total_seconds()))
                    if sub.send_results and window_key not in results_cache:
                        results_cache[window_key] = results_by_sport(needed_sports, now, window)
                    payload = compose_digest(
                        sub, key, now, window, news_cache.get(window_key, {}),
                        results_cache.get(window_key, {}),
                    )
                    if payload is None:
                        # No verified news/results: keep eligible for the next
                        # scheduled poll, don't send an empty digest.
                        delivery.claimed_at = now - RETRY_DELAY
                        delivery.attempts -= 1
                        delivery.status = "empty"
                        continue
                    delivery.payload = payload
            with httpx.Client(timeout=15, follow_redirects=False) as client:
                response = send_resend_email(client, "digest-" + key, subid, payload)
            if response.status_code in (200, 201, 202):
                with session_scope() as db:
                    delivery = db.get(DigestDelivery, delivery_id)
                    if delivery:
                        delivery.sent_at = datetime.now(timezone.utc)
                        delivery.status = "sent"
                sent += 1
            else:
                with session_scope() as db:
                    delivery = db.get(DigestDelivery, delivery_id)
                    if delivery:
                        delivery.status = "retry"
                log.warning("newsletter_provider_rejected status=%s", response.status_code)
                failed += 1
        except Exception as exc:
            with session_scope() as db:
                delivery = db.get(DigestDelivery, delivery_id)
                if delivery:
                    delivery.status = "retry"
            log.warning("newsletter_delivery_failed type=%s", type(exc).__name__)
            failed += 1
    log.info("newsletter_dispatch due=%s sent=%s failed=%s", len(candidates), sent, failed)
    return {"sent": sent, "failed": failed, "due": len(candidates)}
