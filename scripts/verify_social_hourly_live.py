#!/usr/bin/env python3
"""Prove the public website serves the exact edition that the workflow committed.

No credentials or direct provider calls. A failure keeps the deployment unverified
and makes GitHub Actions report the concrete blocking HTTP/asset error.
"""
import json
import hashlib
import io
import os
import sys
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from PIL import Image

try:
    from scripts.social_hourly import validate_edition
except ModuleNotFoundError:
    from social_hourly import validate_edition

ORIGIN = "https://latente.ar"
LOCAL = Path("frontend/public/social/hora/data.json")


def request(url, method="GET", max_bytes=4_000_000):
    headers = {"User-Agent": "LatentePublicEditorialVerifier/1.0",
               "Accept": "application/json,text/html,image/jpeg",
               "Cache-Control": "no-cache"}
    with urlopen(Request(url, headers=headers, method=method), timeout=18) as res:
        raw = res.read(max_bytes + 1)
        if res.status != 200 or len(raw) > max_bytes:
            raise RuntimeError("HTTP inválido o recurso excesivo: " + url.split("?")[0])
        return raw, res.headers.get("Content-Type", "")


def check(expected, *, local_images=True):
    validate_edition(expected, images=local_images)
    stamp = expected.get("source_checked_at") or "first"
    bust = urlencode({"v": stamp})
    home, mime = request(ORIGIN + "/?" + bust)
    if "text/html" not in mime or b"/assets/" not in home:
        raise RuntimeError("La portada no sirve el frontend compilado")
    page, mime = request(ORIGIN + "/social/hora/?" + bust)
    if b"Noticias y partidos del" not in page:
        raise RuntimeError("La página pública no coincide con el archivo desplegado")
    raw, mime = request(ORIGIN + "/social/hora/data.json?" + bust)
    live = json.loads(raw)
    validate_edition(live, images=False)
    def fingerprint_list(data):
        return [(x["id"], x["fingerprint"], x["image"], x["image_sha256"]) for x in data.get("items", [])]
    if (fingerprint_list(live) != fingerprint_list(expected)
            or live.get("source_checked_at") != expected.get("source_checked_at")):
        raise RuntimeError("La galería pública aún no tiene los IDs/hash del último commit")
    for card in live.get("items", []):
        image = card.get("image") or ""
        if not image.startswith("/social/hora/img/") or ".." in image:
            raise RuntimeError("Ruta de imagen no segura")
        b, media = request(ORIGIN + image + "?" + bust, max_bytes=8_000_000)
        if not media.lower().startswith("image/jpeg") or not b.startswith(b"\xff\xd8\xff"):
            raise RuntimeError("El JPEG publicado es inválido: " + image)
        if hashlib.sha256(b).hexdigest() != card["image_sha256"]:
            raise RuntimeError("El hash público no coincide: " + image)
        with Image.open(io.BytesIO(b)) as decoded:
            if decoded.format != "JPEG" or decoded.size != (1080, 1350):
                raise RuntimeError("Dimensiones JPEG públicas inválidas: " + image)
            decoded.load()
    return len(live.get("items", []))


def main():
    remote = "--remote" in sys.argv[1:]
    expected = (json.loads(request(ORIGIN + "/social/hora/data.json")[0])
                if remote else json.loads(LOCAL.read_text(encoding="utf-8")))
    errors = []
    attempts = int(os.environ.get("SOCIAL_VERIFY_ATTEMPTS", "24"))
    for i in range(attempts):
        try:
            num = check(expected, local_images=not remote)
            print("PUBLICADO Y VERIFICADO:", ORIGIN + "/social/hora/", "gráficas:", num)
            return 0
        except (OSError, ValueError, KeyError, RuntimeError, json.JSONDecodeError) as err:
            errors.append(type(err).__name__ + ": " + str(err)[:220])
            print("Esperando edición pública, intento", i + 1, "de", attempts, ":", errors[-1])
            if i < attempts - 1:
                time.sleep(15)
    print("BLOQUEO: última validación:", errors[-1] if errors else "sin respuesta", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
