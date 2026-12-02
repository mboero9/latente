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
from sqlalchemy import DateTime, ForeignKey, Index, Integer, JSON, String, UniqueConstraint, select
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
        Index("ix_digest_subscriber", "subscriber_id"),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    subscriber_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("sports_subscribers.id", ondelete="CASCADE"), nullable=False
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


def _date_label(raw: object) -> str:
    if not isinstance(raw, str) or not raw:
        return ""
    try:
        parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if parsed.tzinfo:
            return parsed.astimezone(AR).strftime("%d/%m · %H:%M")
        return parsed.strftime("%d/%m/%Y")
    except ValueError:
        return ""


def _email_photo_url(item: dict) -> str:
    """Never infer images. The first-party 640x360 WebP route verifies each photo."""
    from .news_photos import _article_url
    link = str(item.get("source_url") or "")
    title = str(item.get("title") or "")
    if item.get("photo_verified") is not True or not _article_url(link) or len(title) < 6:
        return ""
    return "https://latente.ar/api/news/thumb?" + urlencode({"url": link, "title": title})


def _news_in_window(item: dict, now: datetime, period: timedelta) -> bool:
    published = item.get("published_at")
    if not published:
        # The live discovery path always supplies a verified publication date.
        # Legacy test fixtures do not; they can still exercise pure rendering.
        return True
    try:
        dt = datetime.fromisoformat(str(published).replace("Z", "+00:00"))
        if dt.tzinfo is None:
            return False
        return now - period <= dt.astimezone(timezone.utc) <= now
    except ValueError:
        return False


def _news_card(item: dict) -> str:
    title = escape(str(item["title"]))
    link = escape(str(item["source_url"]), quote=True)
    source = escape(str(item.get("source") or "Fuente"))
    date_label = escape(_date_label(item.get("published_at") or item.get("date")))
    summary = str(item.get("summary") or "").strip()[:220]
    summary_html = (f'<p style="margin:9px 0 12px;color:#b5c7d6;font-size:13px;line-height:1.55">'
                    f'{escape(summary)}</p>') if summary else ""
    picture = _email_photo_url(item)
    image_html = (
        '<tr><td style="padding:0">'
        f'<a href="{link}" style="text-decoration:none">'
        f'<img src="{escape(picture, quote=True)}" width="560" height="315" '
        f'alt="Foto de la noticia: {title}" '
        'style="width:100%;max-width:560px;height:auto;display:block;border:0;'
        'border-radius:12px 12px 0 0;background:#14263a"></a></td></tr>'
    ) if picture else ""
    return (
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" '
        'style="width:100%;border:1px solid #2b4358;border-radius:12px;'
        'background:#13283c;margin-bottom:12px;overflow:hidden">'
        + image_html
        + '<tr><td style="padding:16px">'
        + f'<p style="font-size:11px;letter-spacing:.4px;color:#9fb9cf;margin:0 0 7px">'
        + source + (" · " + date_label if date_label else "") + '</p>'
        + f'<a href="{link}" style="color:#ffffff;text-decoration:none;'
          f'font-weight:700;line-height:1.35;font-size:17px">{title}</a>'
        + summary_html
        + f'<p style="margin:11px 0 0"><a href="{link}" style="font-size:13px;'
          'font-weight:700;color:#55c9ff;text-decoration:none">Leer noticia ›</a></p>'
        + '</td></tr></table>'
    )


def _score_card(item: dict) -> str:
    title = escape(str(item["title"]))
    url = escape(str(item["url"]), quote=True)
    context = escape(str(item.get("context") or ""))
    date_label = escape(_date_label(item.get("date")))
    meta = " · ".join(x for x in (context, date_label) if x)
    return (
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
        'style="border-bottom:1px solid #244056;margin-bottom:0"><tr>'
        '<td style="padding:11px 4px 11px 0">'
        + f'<strong style="font-size:14px;color:#f2f7fb">{title}</strong>'
        + (f'<p style="margin:4px 0 0;color:#a3bacb;font-size:12px">{meta}</p>' if meta else "")
        + '</td><td align="right" width="70" style="white-space:nowrap">'
        + f'<a href="{url}" style="font-size:12px;color:#54caff;'
          'text-decoration:none">Ver ›</a>'
        + '</td></tr></table>'
    )


def compose_digest(sub: SportsSubscriber, key: str, now: datetime, period: timedelta,
                   headlines: dict[str, list[dict]], results: dict[str, list[dict]]) -> dict | None:
    sports = chosen_sports(sub)
    freq = {"daily": "diario", "twice_daily": "de 12 horas", "weekly": "semanal"}.get(
        sub.frequency, "deportivo")
    news_limit, score_limit = {"twice_daily": (2, 4), "daily": (3, 5),
                               "weekly": (5, 8)}.get(sub.frequency, (3, 5))
    if len(sports) > 7:
        # Avoid huge emails and Gmail clipping when ALL 21 sports are chosen.
        news_limit = min(news_limit, 3)
        score_limit = min(score_limit, 6)
    local_start = (now - period).astimezone(AR)
    local_end = now.astimezone(AR)
    range_label = f"{local_start:%d/%m/%Y %H:%M} – {local_end:%d/%m/%Y %H:%M} (ARG)"
    subject = f"Latente · Resumen {freq} · {local_end:%d/%m/%Y}"
    pieces = [f"Hola {sub.first_name},", "",
              "Noticias y resultados verificados de tus deportes.",
              f"Período: {range_label}", ""]
    sections = []
    any_content = False
    news_total = score_total = 0
    for sport in sports:
        source_news = [row for row in headlines.get(sport, [])
                       if isinstance(row, dict) and row.get("title") and
                       row.get("source_url") and _news_in_window(row, now, period)]
        news = prioritize(source_news, sub.favorite_team, sub.country, news_limit) if sub.send_news else []
        scores = prioritize(results.get(sport, []), sub.favorite_team, sub.country, score_limit) if sub.send_results else []
        if not news and not scores:
            continue
        any_content = True
        news_total += len(news)
        score_total += len(scores)
        label = SPORT_LABELS.get(sport, sport)
        pieces.extend([label.upper(), "-" * len(label)])
        html_parts = [
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
            'style="margin:22px 0 9px"><tr><td style="border-bottom:1px solid #28516c;'
            'padding-bottom:10px">'
            f'<strong style="color:#53cdff;font-size:19px">{escape(label)}</strong>'
            '</td></tr></table>'
        ]
        if news:
            pieces.append("NOTICIAS")
            html_parts.append(
                '<h3 style="color:#e5f2fb;font-size:13px;text-transform:uppercase;'
                'letter-spacing:1px;margin:12px 0">Noticias</h3>'
            )
            for item in news:
                title, link, source = str(item["title"]), str(item["source_url"]), str(item.get("source") or "Fuente")
                pieces.append(f"• {title} — {source}\n  {link}")
                html_parts.append(_news_card(item))
        if scores:
            pieces.append("RESULTADOS")
            html_parts.append(
                '<h3 style="color:#e5f2fb;font-size:13px;text-transform:uppercase;'
                'letter-spacing:1px;margin:15px 0 5px">Resultados</h3>'
            )
            for item in scores:
                title, link = str(item["title"]), str(item["url"])
                pieces.append(f"• {title}\n  {link}")
                html_parts.append(_score_card(item))
        pieces.append("")
        sections.extend(html_parts)
    if not any_content:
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
        '<!doctype html><html lang="es"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1"></head>'
        '<body style="margin:0;padding:0;background:#071321;color:#ecf4fb;'
        'font-family:Arial,Helvetica,sans-serif">'
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
        'style="background:#071321"><tr><td align="center" style="padding:18px 10px">'
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
        'style="max-width:600px;width:100%;border-radius:18px;overflow:hidden;'
        'background:#0d2135;border:1px solid #274256">'
        '<tr><td style="padding:28px 22px 20px;text-align:center;'
        'background:linear-gradient(145deg,#132c43,#081b2c)">'
        '<a href="https://latente.ar/" style="text-decoration:none">'
        '<img src="https://latente.ar/latente-logo-3d.png" alt="Latente" '
        'width="225" style="display:block;width:225px;max-width:100%;height:auto;'
        'border:0;margin:0 auto"></a>'
        '<p style="color:#83b5d5;font-size:11px;letter-spacing:2px;'
        'text-transform:uppercase;margin:20px 0 8px">NOTICIAS · RESULTADOS</p>'
        f'<h1 style="font-size:26px;color:white;margin:0">Resumen {escape(freq)}</h1>'
        f'<p style="font-size:13px;color:#a8c2d4;margin:12px 0 0">{escape(range_label)}</p>'
        '</td></tr><tr><td style="padding:8px 18px 28px">'
        f'<p style="color:#c5d8e7;font-size:15px;line-height:1.6;margin:20px 0 8px">'
        f'Hola {escape(sub.first_name)}, este es tu resumen personalizado.</p>'
        f'<p style="color:#93b2c7;font-size:12px;margin:0 0 14px">'
        f'{news_total} noticias · {score_total} resultados seleccionados</p>'
        + "\n".join(sections)
        + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">'
          '<tr><td align="center" style="padding:24px 0">'
          '<a href="https://latente.ar/" style="background:#137cb1;color:#fff;'
          'font-size:14px;font-weight:bold;padding:13px 22px;border-radius:10px;'
          'text-decoration:none;display:inline-block">Ver todos los deportes en Latente</a>'
          '</td></tr></table>'
        + '<p style="color:#8ca7ba;font-size:11px;line-height:1.6;margin:12px 0">'
          'Solo publicamos información disponible y verificada al momento del envío.</p>'
        + ('<p style="font-size:11px;color:#90a9ba">Podés cancelar tu suscripción: '
           '<a href="' + escape(optout, quote=True)
           + '" style="color:#69cbf3">Dar de baja</a>.</p>'
           if optout else '<p style="font-size:11px;color:#90a9ba">'
              'Para solicitar la baja escribí a contacto@latente.ar.</p>')
        + '</td></tr></table></td></tr></table></body></html>'
    )
    payload = {
        "from": os.getenv("SUBSCRIPTION_RESEND_FROM") or "Latente <contacto@latente.ar>",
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
    stamp = hashlib.sha256(("latente-real-digest-v3-photo:" + recipient + ":" + os.getenv("SUBSCRIPTION_RESEND_FROM", "")).encode()).hexdigest()[:18]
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
    period = {"twice_daily": timedelta(hours=12), "daily": timedelta(days=1),
              "weekly": timedelta(days=7)}.get(sub.frequency, timedelta(days=1))
    news = news_by_sport(preview_news_sports, period) if sub.send_news else {}
    scores = results_by_sport(sports, now, period) if sub.send_results else {}
    total_news = sum(len(x) for x in news.values())
    total_scores = sum(len(x) for x in scores.values())
    payload = compose_digest(sub, "manual-real-digest", now, period, news, scores)
    if not payload:
        log.warning("newsletter_real_test_no_verified_content sports=%s", len(sports))
        return
    payload["subject"] = "PRUEBA REAL · " + payload["subject"]
    payload["text"] = ("Este correo es una prueba solicitada. Incluye información "
                       "verificada disponible y no modifica tu suscripción.\n\n"
                       + payload["text"])
    payload["html"] = payload["html"].replace(
        '<h1 style="font-size:26px;color:white;margin:0">',
        '<p style="color:#52d3f4;font-size:12px;font-weight:bold">'
        'PRUEBA REAL DE ENVÍO · Datos actuales</p>'
        '<h1 style="font-size:26px;color:white;margin:0">', 1,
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
