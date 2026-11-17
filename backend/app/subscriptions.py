"""User-requested Latente newsletter signups, stored in the existing Postgres DB."""
from __future__ import annotations
import logging
import os
import re
import smtplib
import ssl
import httpx
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import Literal
from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import Boolean, DateTime, Integer, JSON, String, UniqueConstraint, select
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
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

def ensure_subscriber_table() -> None:
    """Provision only the new table; existing sports tables are untouched."""
    Base.metadata.create_all(engine, tables=[SportsSubscriber.__table__], checkfirst=True)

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
        message["From"] = os.environ["SUBSCRIPTION_SMTP_FROM"]
        message["To"] = os.getenv("SUBSCRIPTION_NOTIFY_TO", "contacto@latente.cfd")
        message.set_content(
            "Nueva solicitud registrada en latente.cfd\n\n"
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
                with httpx.Client(timeout=10, follow_redirects=False) as client:
                    response = client.post(
                        "https://api.resend.com/emails",
                        headers={
                            "Authorization": "Bearer " + os.environ["SUBSCRIPTION_RESEND_API_KEY"],
                            "Idempotency-Key": f"latente-subscription-{subscriber_id}",
                        },
                        json={
                            "from": sender,
                            "to": [message["To"]],
                            "subject": str(message["Subject"]),
                            "text": message.get_content(),
                        },
                    )
                if response.status_code not in (200, 201, 202):
                    logger.warning("Latente signup saved; Resend API status %s",
                                   response.status_code)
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
            logger.warning("Latente signup saved; mail notification pending")

@router.post("/api/subscriptions", status_code=201)
def register_signup(payload: Signup, request: Request, background: BackgroundTasks):
    origin = request.headers.get("origin", "")
    if origin and origin not in (
        "https://latente.cfd", "https://www.latente.cfd",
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
                # Safe idempotent re-submit: do not change stored consent or
                # preferences, but allow testing a previously unsent alert.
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
            new_id = sub.id
    except IntegrityError:
        return {"status": "received"}
    if new_id and notification_ready():
        background.add_task(send_signup_notification, new_id)
    return {"status": "received"}
