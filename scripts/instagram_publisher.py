#!/usr/bin/env python3
"""Publicador opcional de Latente → Instagram. No publica sin habilitación explícita.

Lee únicamente la API pública de Latente (no consume API-Football). Publica,
como máximo, un resultado final verificado por ejecución y comprueba el
historial reciente de Instagram para evitar duplicados.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

SITE = "https://latente.ar"
GRAPH = "https://graph.instagram.com/v26.0"
ZONE = ZoneInfo("America/Argentina/Buenos_Aires")
PRIORITY = (2, 13, 3, 128, 11, 130, 39, 140, 135, 78, 61, 71, 253, 262)
PRIORITY_INDEX = {number: rank for rank, number in enumerate(PRIORITY)}
MAX_AGE = timedelta(hours=30)
FINAL_STATUSES = frozenset(("FT", "AET"))


class PublisherError(Exception):
    pass


def api_json(url: str, *, token: str = "", form: dict | None = None) -> dict:
    """HTTP limitado, sin mostrar nunca tokens ni cuerpos de error de Meta."""
    headers = {"Accept": "application/json", "User-Agent": "Latente-Instagram/1.0"}
    if token:
        headers["Authorization"] = "Bearer " + token
    body = urlencode(form).encode("utf-8") if form is not None else None
    if body is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    try:
        with urlopen(Request(url, data=body, headers=headers), timeout=20) as response:
            payload = json.load(response)
    except HTTPError as exc:
        raise PublisherError("Error HTTP del proveedor: " + str(exc.code)) from None
    except (URLError, TimeoutError, ValueError) as exc:
        raise PublisherError("No se pudo consultar el proveedor (" + type(exc).__name__ + ")") from None
    if not isinstance(payload, dict):
        raise PublisherError("Respuesta inesperada del proveedor")
    return payload


def parse_timestamp(raw: object) -> datetime | None:
    if not isinstance(raw, str):
        return None
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        return None
    return dt.astimezone(timezone.utc) if dt.tzinfo is not None else None


def choose_fixture(response: dict, now: datetime) -> dict | None:
    """Solo resultados finales reales, del día local y actualizados recientemente."""
    if response.get("meta", {}).get("mode") != "api":
        return None
    day = now.astimezone(ZONE).date()
    eligible = []
    for row in response.get("data", []):
        if not isinstance(row, dict) or row.get("status") not in FINAL_STATUSES:
            continue
        if type(row.get("home_goals")) is not int or type(row.get("away_goals")) is not int:
            continue
        if not isinstance(row.get("id"), int):
            continue
        if not all(isinstance(row.get(k), dict) and row[k].get("name") for k in ("home", "away", "league")):
            continue
        updated = parse_timestamp(row.get("updated_at"))
        kickoff = parse_timestamp(row.get("kickoff"))
        if not updated or not kickoff or not (timedelta(0) <= now - updated <= MAX_AGE):
            continue
        if kickoff.astimezone(ZONE).date() != day:
            continue
        league_id = row.get("league_id")
        if league_id not in PRIORITY_INDEX:
            continue
        eligible.append(row)
    return min(eligible, key=lambda r: (PRIORITY_INDEX[r["league_id"]], -int(r["id"]))) if eligible else None


def caption_for(fixture: dict) -> str:
    home = fixture["home"]["name"]
    away = fixture["away"]["name"]
    league = fixture["league"]["name"]
    marker = "#LatentePartido" + str(fixture["id"])
    suffix = " (tras prórroga)" if fixture["status"] == "AET" else ""
    return (
        "🏁 Resultado final" + suffix + "\n"
        + league + "\n\n"
        + home + " " + str(fixture["home_goals"]) + " - "
        + str(fixture["away_goals"]) + " " + away + "\n\n"
        + "⚽ Más resultados y estadísticas en " + SITE + "\n"
        + "#Latente #Fútbol #Resultados " + marker
    )[:2200]


def public_jpeg(url: str) -> bool:
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.netloc or parts.username or parts.password:
        return False
    request = Request(url, method="HEAD", headers={"User-Agent": "Latente-Instagram/1.0"})
    try:
        with urlopen(request, timeout=20) as response:
            return response.status == 200 and response.headers.get_content_type() == "image/jpeg"
    except (HTTPError, URLError, TimeoutError):
        return False


def instagram_get(path: str, token: str, **params: object) -> dict:
    query = urlencode(params)
    return api_json(GRAPH + "/" + path.lstrip("/") + ("?" + query if query else ""), token=token)


def instagram_post(path: str, token: str, **fields: object) -> dict:
    return api_json(GRAPH + "/" + path.lstrip("/"), token=token, form=fields)


def publish(fixture: dict, image_url: str, token: str, ig_id: str,
            expected_username: str = "_latente.ar") -> str:
    profile = instagram_get(ig_id, token, fields="id,username")
    if profile.get("username", "").lower() != expected_username.lower():
        raise PublisherError(f"La cuenta vinculada no coincide con @{expected_username}")
    marker = "#LatentePartido" + str(fixture["id"])
    recent = instagram_get(ig_id + "/media", token, fields="id,caption", limit=50)
    if not isinstance(recent.get("data"), list):
        raise PublisherError("No se pudo verificar el historial: publicación cancelada")
    if any(marker in str(media.get("caption", "")) for media in recent["data"]):
        return "omitido: ya publicado " + marker
    if not public_jpeg(image_url):
        raise PublisherError("La imagen debe estar publicada en HTTPS y responder image/jpeg (200)")
    created = instagram_post(ig_id + "/media", token, image_url=image_url,
                             caption=caption_for(fixture))
    container_id = str(created.get("id") or "")
    if not container_id.isdigit():
        raise PublisherError("Instagram no devolvió un contenedor válido")
    for attempt in range(12):
        status = instagram_get(container_id, token, fields="status_code").get("status_code")
        if status == "FINISHED":
            break
        if status in ("ERROR", "EXPIRED", "PUBLISHED"):
            raise PublisherError("Estado inesperado del contenedor: " + str(status))
        if attempt < 11:
            time.sleep(5)
    else:
        raise PublisherError("Contenedor aún no listo; revisar antes de reintentar")
    result = instagram_post(ig_id + "/media_publish", token, creation_id=container_id)
    post_id = str(result.get("id") or "")
    if not post_id.isdigit():
        raise PublisherError("No se confirmó la publicación: revisar Instagram antes de reintentar")
    return "publicado: " + post_id


def main() -> int:
    parser = argparse.ArgumentParser(description="Latente: publicación segura en Instagram")
    parser.add_argument("--publish", action="store_true", help="Publicar (necesita habilitación y credenciales)")
    args = parser.parse_args()

    now = datetime.now(timezone.utc)
    base = os.environ.get("LATENTE_API_BASE", SITE).rstrip("/")
    if urlsplit(base).scheme != "https":
        raise PublisherError("LATENTE_API_BASE debe usar HTTPS")
    url = base + "/api/fixtures?" + urlencode({
        "date": now.astimezone(ZONE).date().isoformat(),
        "tz": "America/Argentina/Buenos_Aires",
        "limit": "300",
    })
    fixture = choose_fixture(api_json(url), now)
    if fixture is None:
        print("Sin resultados finales verificables hoy; no se publicará nada.")
        return 0
    print("Candidato:", fixture["league"]["name"], "|",
          fixture["home"]["name"], fixture["home_goals"], "-",
          fixture["away_goals"], fixture["away"]["name"], "| ID:", fixture["id"])
    if not args.publish:
        print("Simulación solamente; no se realizó ninguna publicación.")
        return 0
    if os.environ.get("INSTAGRAM_AUTOPUBLISH", "").lower() != "true":
        raise PublisherError("Autopublicación desactivada: falta INSTAGRAM_AUTOPUBLISH=true")
    token = os.environ.get("INSTAGRAM_ACCESS_TOKEN", "")
    account = os.environ.get("INSTAGRAM_USER_ID", "")
    image = os.environ.get("INSTAGRAM_IMAGE_URL", "")
    if not token or not account.isdigit() or not image:
        raise PublisherError("Faltan INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_USER_ID o INSTAGRAM_IMAGE_URL")
    print(publish(fixture, image, token, account))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except PublisherError as error:
        print("Publicación cancelada:", error, file=sys.stderr)
        sys.exit(1)
