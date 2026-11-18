"""User-requested Latente newsletter signups, stored in the existing Postgres DB."""
from __future__ import annotations
import hashlib
import json
import logging
import os
import re
import smtplib
import ssl
from html import escape
import httpx
from datetime import datetime, timezone, timedelta
from email.message import EmailMessage
from typing import Literal
from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import Boolean, DateTime, Integer, JSON, String, UniqueConstraint, select, inspect
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Mapped, mapped_column
from .db import Base, engine, session_scope

logger = logging.getLogger(__name__)
router = APIRouter()
SPORTS = frozenset((
    "all", "futbol", "nba", "wnba", "basketball", "nfl", "nhl", "mlb",
    "f1", "motogp", "tennis", "rugby", "hockey", "volleyball", "handball",
    "golf", "poker", "mma", "boxing", "cricket", "badminton", "afl",
))

def utcnow() -> datetime:
    return datetime.now(timezone.utc)

class SportsSubscriber(Base):
    __tablename__ = "sports_subscribers"
    __table_args__ = (UniqueConstraint("email", name="uq_sports_subscribers_email"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    first_name: Mapped[str] = mapped_column(String(80), nullable=False)
    last_name: Mapped[str] = mapped_column(String(80), nullable=False)
    email: Mapped[str] = mapped_column(String(254), nullable=False)
    sports: Mapped[list] = mapped_column(JSON, nullable=False, default=lambda: ["all"])
    send_news: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    send_results: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    frequency: Mapped[str] = mapped_column(String(20), nullable=False, default="daily")
    country: Mapped[str | None] = mapped_column(String(80), nullable=True)
    favorite_team: Mapped[str | None] = mapped_column(String(100), nullable=True)
    consent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    consent_version: Mapped[str] = mapped_column(String(20), nullable=False, default="2026-11")
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    notification_sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Administrative alert and subscriber welcome are independent deliveries.
    welcome_sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    welcome_retry_after: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

def ensure_subscriber_table() -> None:
    """Provision only the new table; existing sports tables are untouched."""
    Base.metadata.create_all(engine, tables=[SportsSubscriber.__table__], checkfirst=True)
    # Existing Railway databases predate the two welcome-tracking columns.
    # Provision safely without resetting subscribers or their consent.
    existing = {c["name"] for c in inspect(engine).get_columns("sports_subscribers")}
    missing = [name for name in ("welcome_sent_at", "welcome_retry_after") if name not in existing]
    if missing:
        with engine.begin() as conn:
            for name in missing:
                conn.exec_driver_sql(
                    f"ALTER TABLE sports_subscribers ADD COLUMN {name} TIMESTAMPTZ"
                    if engine.dialect.name == "postgresql"
                    else f"ALTER TABLE sports_subscribers ADD COLUMN {name} DATETIME"
                )

class Signup(BaseModel):
    first_name: str = Field(min_length=2, max_length=80)
    last_name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=254)
    sports: list[str] = Field(default_factory=lambda: ["all"], max_length=22)
    send_news: bool = True
    send_results: bool = True
    frequency: Literal["daily", "twice_daily", "weekly"] = "daily"
    country: str | None = Field(default=None, max_length=80)
    favorite_team: str | None = Field(default=None, max_length=100)
    consent: bool
    website: str = Field(default="", max_length=160)  # hidden spam trap

    @field_validator("first_name", "last_name")
    @classmethod
    def valid_name(cls, value: str) -> str:
        value = re.sub(r"\s+", " ", value).strip()
        if len(value) < 2 or any(ord(ch) < 32 for ch in value):
            raise ValueError("Nombre o apellido inválido")
        return value

    @field_validator("email")
    @classmethod
    def valid_email(cls, value: str) -> str:
        value = value.strip().casefold()
        if not re.fullmatch(r"[^@\s<>,;:]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+", value):
            raise ValueError("Correo electrónico inválido")
        return value

    @field_validator("sports")
    @classmethod
    def valid_sports(cls, value: list[str]) -> list[str]:
        values = list(dict.fromkeys(v.strip().lower() for v in value))
        if any(v not in SPORTS for v in values):
            raise ValueError("Disciplina no permitida")
        return ["all"] if "all" in values or not values else values

    @field_validator("country", "favorite_team")
    @classmethod
    def clean_optional(cls, value: str | None) -> str | None:
        return re.sub(r"\s+", " ", value).strip() or None if value is not None else None

def smtp_ready() -> bool:
    return all(os.getenv(k, "").strip() for k in (
        "SUBSCRIPTION_SMTP_HOST", "SUBSCRIPTION_SMTP_USER",
        "SUBSCRIPTION_SMTP_PASSWORD", "SUBSCRIPTION_SMTP_FROM",
    ))

def resend_ready() -> bool:
    return bool(os.getenv("SUBSCRIPTION_RESEND_API_KEY", "").strip())

def notification_ready() -> bool:
    # Prefer HTTPS email APIs on Railway Hobby, where outgoing SMTP is blocked.
    return resend_ready() or smtp_ready()

def resend_idempotency_key(kind: str, subscriber_id: int, payload: dict) -> str:
    """Stable for the exact request; new templates/senders get a new key."""
    canonical = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    digest = hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:20]
    return f"latente-{kind}-{subscriber_id}-{digest}"

def resend_error_name(response: httpx.Response) -> str:
    """Log only the provider's error type, never tokens or email addresses."""
    try:
        data = response.json()
        if isinstance(data, dict):
            return str(data.get("name") or data.get("error") or "unknown")[:80]
    except ValueError:
        pass
    return "unknown"

def send_resend_email(client: httpx.Client, kind: str, subscriber_id: int, payload: dict) -> httpx.Response:
    """Try the configured sender; use the previously verified domain on 403.

    This keeps subscriptions deliverable while a newly requested sending
    domain is pending verification at the provider.
    """
    def send(data: dict) -> httpx.Response:
        return client.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": "Bearer " + os.environ["SUBSCRIPTION_RESEND_API_KEY"],
                "Idempotency-Key": resend_idempotency_key(kind, subscriber_id, data),
            },
            json=data,
        )

    response = send(payload)
    if response.status_code == 403:
        fallback_sender = (os.getenv("SUBSCRIPTION_RESEND_FALLBACK_FROM")
                           or "Latente <noticias@mbdevs.xyz>").strip()
        if fallback_sender and fallback_sender != payload["from"]:
            logger.warning(
                "Latente %s sender rejected (403, %s); retrying via verified fallback sender",
                kind, resend_error_name(response),
            )
            response = send({**payload, "from": fallback_sender})
    return response

def send_signup_notification(subscriber_id: int) -> None:
    """Best-effort admin mail, after the database transaction commits."""
    if not notification_ready():
        return
    with session_scope() as session:
        sub = session.get(SportsSubscriber, subscriber_id)
        if not sub or sub.notification_sent_at:
            return
        message = EmailMessage()
        message["Subject"] = "Nueva solicitud de suscripción | Latente"
        message["From"] = (os.getenv("SUBSCRIPTION_RESEND_FROM") if resend_ready() else None) or os.getenv("SUBSCRIPTION_SMTP_FROM") or os.getenv("SMTP_FROM") or "Latente <onboarding@resend.dev>"
        message["To"] = os.getenv("SUBSCRIPTION_NOTIFY_TO", "contacto@latente.cfd")
        message.set_content(
            "Nueva solicitud registrada en latente.ar\n\n"
            "Nombre: " + sub.first_name + "\nApellido: " + sub.last_name +
            "\nEmail: " + sub.email + "\nDeportes: " + ", ".join(sub.sports) +
            "\nNoticias: " + ("sí" if sub.send_news else "no") +
            "\nResultados: " + ("sí" if sub.send_results else "no") +
            "\nFrecuencia: " + sub.frequency +
            "\nPaís: " + (sub.country or "No indicado") +
            "\nEquipo favorito: " + (sub.favorite_team or "No indicado") +
            "\nConsentimiento: " + sub.consent_at.isoformat() + "\n"
        )
        try:
            if resend_ready():
                # Resend's REST API works over HTTPS/443 on Railway Hobby.
                # The test sender can only message the Resend account owner
                # until the Latente sending domain is verified.
                sender = os.getenv("SUBSCRIPTION_RESEND_FROM",
                                   "Latente <onboarding@resend.dev>")
                email_payload = {
                    "from": sender,
                    "to": [message["To"]],
                    "subject": str(message["Subject"]),
                    "text": message.get_content(),
                }
                with httpx.Client(timeout=10, follow_redirects=False) as client:
                    response = send_resend_email(
                        client, "subscription", subscriber_id, email_payload
                    )
                if response.status_code not in (200, 201, 202):
                    logger.warning("Latente signup saved; Resend API status %s (%s)",
                                   response.status_code, resend_error_name(response))
                    return
                sub.notification_sent_at = utcnow()
                sub.updated_at = utcnow()
                return
            host = os.environ["SUBSCRIPTION_SMTP_HOST"]
            port = int(os.getenv("SUBSCRIPTION_SMTP_PORT", "587"))
            user = os.environ["SUBSCRIPTION_SMTP_USER"]
            password = os.environ["SUBSCRIPTION_SMTP_PASSWORD"]
            if port == 465:
                with smtplib.SMTP_SSL(host, port, timeout=8, context=ssl.create_default_context()) as smtp:
                    smtp.login(user, password)
                    smtp.send_message(message)
            else:
                with smtplib.SMTP(host, port, timeout=8) as smtp:
                    smtp.ehlo()
                    smtp.starttls(context=ssl.create_default_context())
                    smtp.ehlo()
                    smtp.login(user, password)
                    smtp.send_message(message)
            sub.notification_sent_at = utcnow()
            sub.updated_at = utcnow()
        except (smtplib.SMTPException, httpx.HTTPError, OSError, ValueError):
            logger.exception("Latente admin signup notification delivery failed")

SPORT_LABELS = {
    "all": "Todos los deportes", "futbol": "Fútbol", "nba": "NBA",
    "wnba": "WNBA", "basketball": "Básquet", "nfl": "NFL", "nhl": "NHL",
    "mlb": "MLB", "f1": "Fórmula 1", "motogp": "MotoGP", "tennis": "Tenis",
    "rugby": "Rugby", "hockey": "Hockey", "volleyball": "Vóley",
    "handball": "Handball", "golf": "Golf", "poker": "Póker",
    "mma": "MMA / UFC", "boxing": "Boxeo", "cricket": "Críquet",
    "badminton": "Bádminton", "afl": "Fútbol australiano",
}
FREQUENCY_LABELS = {
    "daily": "Una vez por día",
    "twice_daily": "Cada 12 horas",
    "weekly": "Resumen semanal",
}

def send_welcome_email(subscriber_id: int) -> None:
    """Send one welcome email for a newly created, consented subscription."""
    with session_scope() as session:
        sub = session.get(SportsSubscriber, subscriber_id)
        if not sub or not sub.active or sub.welcome_sent_at is not None:
            return
        sports = ", ".join(SPORT_LABELS.get(s, s) for s in sub.sports)
        frequency = FREQUENCY_LABELS.get(sub.frequency, sub.frequency)
        contents = ", ".join(
            x for enabled, x in ((sub.send_news, "Noticias"), (sub.send_results, "Resultados"))
            if enabled
        )
        name = sub.first_name
        message = EmailMessage()
        message["Subject"] = "¡Bienvenido a Latente! Tu suscripción está confirmada"
        message["From"] = ((os.getenv("SUBSCRIPTION_RESEND_FROM") or "Latente <onboarding@resend.dev>") if resend_ready() else (os.getenv("SMTP_FROM") or os.getenv("SUBSCRIPTION_SMTP_FROM") or "Latente <onboarding@resend.dev>"))
        message["To"] = sub.email
        message.set_content(
            f"¡Bienvenido, {name}!\n\n"
            "Ya estás suscripto a las novedades que seleccionaste.\n\n"
            f"Actividades: {sports}\nRecibirás: {contents}\n"
            f"Frecuencia: {frequency}\n\n"
            "Copyright Latente© - Mbdevs®\n"
        )
        safe_name = escape(name)
        safe_sports = escape(sports)
        safe_frequency = escape(frequency)
        safe_contents = escape(contents)
        message.add_alternative(f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"></head>
<body style="margin:0;background:#07162c;color:#edf5ff;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#07162c;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#0c2240;border-radius:18px">
<tr><td style="padding:32px;text-align:center">
<img src="https://latente.ar/latente-logo-3d.png" width="420" alt="Latente" style="display:block;width:100%;max-width:420px;height:auto;margin:0 auto;border:0">
<div style="height:3px;background:#44c9f4;margin:26px 0"></div>
<h1 style="font-size:30px;color:#ffffff;margin:0 0 18px">¡Bienvenido, {safe_name}!</h1>
<p style="font-size:17px;line-height:1.6;color:#e2f3ff">Ya estás suscripto a las novedades que seleccionaste.</p>
<table role="presentation" width="100%" cellpadding="8" cellspacing="0" style="text-align:left;color:#edf5ff;background:#123354;border-radius:12px">
<tr><td><strong>Actividades seleccionadas</strong></td><td>{safe_sports}</td></tr>
<tr><td><strong>Contenido</strong></td><td>{safe_contents}</td></tr>
<tr><td><strong>Frecuencia</strong></td><td>{safe_frequency}</td></tr>
</table>
<div style="height:3px;background:#44c9f4;margin:26px 0"></div>
<p style="font-size:12px;color:#b4c9d9">Copyright Latente© - Mbdevs®</p>
</td></tr></table></td></tr></table></body></html>""", subtype="html")
        try:
            # Railway Hobby may restrict SMTP egress. Use HTTPS Resend if configured.
            if resend_ready():
                sender = os.getenv("SUBSCRIPTION_RESEND_FROM", "Latente <onboarding@resend.dev>")
                html_part = message.get_body(preferencelist=("html",))
                email_payload = {
                    "from": sender, "to": [sub.email],
                    "subject": str(message["Subject"]),
                    "html": html_part.get_content() if html_part else "",
                    "text": message.get_body(preferencelist=("plain",)).get_content(),
                }
                with httpx.Client(timeout=10, follow_redirects=False) as client:
                    response = send_resend_email(
                        client, "welcome", subscriber_id, email_payload
                    )
                if response.status_code not in (200, 201, 202):
                    logger.warning(
                        "Latente welcome email pending: provider status %s (%s)",
                        response.status_code, resend_error_name(response),
                    )
                    return
                sub.welcome_sent_at = utcnow()
                sub.welcome_retry_after = None
                sub.updated_at = utcnow()
                logger.info("Latente welcome accepted by email provider")
                return
            host = os.getenv("SMTP_HOST") or os.getenv("SUBSCRIPTION_SMTP_HOST")
            user = os.getenv("SMTP_USER") or os.getenv("SUBSCRIPTION_SMTP_USER")
            password = os.getenv("SMTP_PASS") or os.getenv("SUBSCRIPTION_SMTP_PASSWORD")
            port = int(os.getenv("SMTP_PORT") or os.getenv("SUBSCRIPTION_SMTP_PORT") or "465")
            if not (host and user and password):
                logger.warning("Latente welcome email pending: SMTP and Resend credentials absent")
                return
            if port == 465:
                with smtplib.SMTP_SSL(host, port, timeout=10, context=ssl.create_default_context()) as smtp:
                    smtp.login(user, password)
                    smtp.send_message(message)
            else:
                with smtplib.SMTP(host, port, timeout=10) as smtp:
                    smtp.starttls(context=ssl.create_default_context())
                    smtp.login(user, password)
                    smtp.send_message(message)
            sub.welcome_sent_at = utcnow()
            sub.welcome_retry_after = None
            sub.updated_at = utcnow()
            logger.info("Latente welcome accepted by email provider")
        except (smtplib.SMTPException, httpx.HTTPError, OSError, ValueError):
            logger.warning("Latente welcome delivery failed; safe retry remains available")

@router.post("/api/subscriptions", status_code=201)
def register_signup(payload: Signup, request: Request, background: BackgroundTasks):
    origin = request.headers.get("origin", "")
    if origin and origin not in (
        "https://latente.cfd", "https://www.latente.cfd",
        "https://latente.ar", "https://www.latente.ar",
        "http://localhost:5173", "http://localhost:8080",
    ):
        raise HTTPException(403, "Origen no permitido")
    if not payload.consent:
        raise HTTPException(422, "Se requiere consentimiento")
    if not payload.send_news and not payload.send_results:
        raise HTTPException(422, "Seleccioná noticias y/o resultados")
    if payload.website:
        return {"status": "received"}
    new_id = None
    try:
        with session_scope() as session:
            previous = session.scalar(select(SportsSubscriber).where(
                SportsSubscriber.email == payload.email
            ))
            if previous:
                # Keep the stored consent and preferences unchanged.
                # Do not conflate admin notification with subscriber welcome.
                now = utcnow()
                retry_at = previous.welcome_retry_after
                if retry_at is not None and retry_at.tzinfo is None:
                    retry_at = retry_at.replace(tzinfo=timezone.utc)
                if (previous.active and previous.welcome_sent_at is None
                        and notification_ready()
                        and (retry_at is None or retry_at <= now)):
                    previous.welcome_retry_after = now + timedelta(minutes=10)
                    background.add_task(send_welcome_email, previous.id)
                if previous.notification_sent_at is None and notification_ready():
                    background.add_task(send_signup_notification, previous.id)
                return {"status": "received"}
            sub = SportsSubscriber(
                first_name=payload.first_name, last_name=payload.last_name,
                email=payload.email, sports=payload.sports,
                send_news=payload.send_news, send_results=payload.send_results,
                frequency=payload.frequency, country=payload.country,
                favorite_team=payload.favorite_team, consent_at=utcnow(),
                consent_version="2026-11", created_at=utcnow(), updated_at=utcnow(),
            )
            session.add(sub)
            session.flush()
            sub.welcome_retry_after = utcnow() + timedelta(minutes=10)
            new_id = sub.id
    except IntegrityError:
        return {"status": "received"}
    if new_id:
        background.add_task(send_welcome_email, new_id)
        if notification_ready():
            background.add_task(send_signup_notification, new_id)
    return {"status": "received"}


# RFC 8058 unsubscribe for real subscriber newsletters. The visible link
# opens a confirmation page; mailbox providers can issue a safe one-click POST.
# Never unsubscribe on GET (email safety scanners prefetch links).
def unsubscribe_url(subscriber_id: int, email: str) -> str | None:
    import hmac
    key = os.getenv("SUBSCRIPTION_UNSUB_SECRET", "")
    if len(key) < 32 or subscriber_id < 1:
        return None
    value = f"latente:unsubscribe:{subscriber_id}:{email.casefold()}".encode("utf-8")
    signature = hmac.new(key.encode(), value, hashlib.sha256).hexdigest()[:48]
    return f"https://latente.ar/api/subscriptions/unsubscribe?token={subscriber_id}.{signature}"


def verify_unsubscribe_token(token: str, subscriber: SportsSubscriber) -> bool:
    import hmac
    if not isinstance(token, str) or not re.fullmatch(r"[1-9][0-9]{0,12}\.[a-f0-9]{48}", token):
        return False
    expected = unsubscribe_url(subscriber.id, subscriber.email)
    return bool(expected and hmac.compare_digest(token, expected.rsplit("token=", 1)[-1]))


@router.get("/api/subscriptions/unsubscribe", response_class=__import__(
    "fastapi.responses", fromlist=["HTMLResponse"]
).HTMLResponse)
def unsubscribe_confirmation(token: str):
    from fastapi.responses import HTMLResponse
    try:
        subscriber_id = int(token.split(".", 1)[0])
    except (TypeError, ValueError):
        raise HTTPException(404, "Enlace de baja inválido") from None
    with session_scope() as db:
        sub = db.get(SportsSubscriber, subscriber_id)
        if not sub or not verify_unsubscribe_token(token, sub):
            raise HTTPException(404, "Enlace de baja inválido")
        active = sub.active
    if not active:
        return HTMLResponse('<!doctype html><html lang="es"><meta charset="utf-8">'
                            '<h1>Suscripción desactivada</h1>'
                            '<p>Ya no recibirás los boletines de Latente.</p>')
    # Text and markup are fixed, token is verified hex and numeric ID only.
    return HTMLResponse('<!doctype html><html lang="es"><meta charset="utf-8">'
                        '<h1>Cancelar suscripción a Latente</h1>'
                        '<p>¿Querés dejar de recibir noticias y resultados deportivos?</p>'
                        f'<form method="post" action="/api/subscriptions/unsubscribe?token={token}">'
                        '<button type="submit">Dar de baja mi suscripción</button></form>')


@router.post("/api/subscriptions/unsubscribe")
def unsubscribe_one_click(token: str):
    from fastapi.responses import HTMLResponse
    try:
        subscriber_id = int(token.split(".", 1)[0])
    except (TypeError, ValueError):
        raise HTTPException(404, "Enlace de baja inválido") from None
    with session_scope() as db:
        sub = db.get(SportsSubscriber, subscriber_id)
        if not sub or not verify_unsubscribe_token(token, sub):
            raise HTTPException(404, "Enlace de baja inválido")
        sub.active = False
        sub.updated_at = utcnow()
    return HTMLResponse('<!doctype html><html lang="es"><meta charset="utf-8">'
                        '<h1>Suscripción cancelada</h1>'
                        '<p>Ya no recibirás los boletines deportivos de Latente.</p>')
