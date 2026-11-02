#!/usr/bin/env python3
"""Prove the public website serves the exact edition that the workflow committed.

No credentials or direct provider calls. A failure keeps the deployment unverified
and makes GitHub Actions report the concrete blocking HTTP/asset error.
"""
import json
import sys
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

ORIGIN = "https://latente.cfd"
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


def check(expected):
    stamp = expected.get("source_checked_at") or "first"
    bust = urlencode({"v": stamp})
    page, mime = request(ORIGIN + "/social/hora/?" + bust)
    if b"Noticias y partidos del" not in page:
        raise RuntimeError("La página pública no coincide con el archivo desplegado")
    raw, mime = request(ORIGIN + "/social/hora/data.json?" + bust)
    live = json.loads(raw)
    def fingerprint_list(data):
        return [(x["id"], x["fingerprint"]) for x in data.get("items", [])]
    if fingerprint_list(live) != fingerprint_list(expected):
        raise RuntimeError("La galería pública aún no tiene los IDs/hash del último commit")
    for card in live.get("items", [])[:6]:
        image = card.get("image") or ""
        if not image.startswith("/social/hora/img/") or ".." in image:
            raise RuntimeError("Ruta de imagen no segura")
        b, media = request(ORIGIN + image + "?" + bust)
        if not media.lower().startswith("image/jpeg") or not b.startswith(b"\xff\xd8\xff"):
            raise RuntimeError("El JPEG publicado es inválido: " + image)
    return len(live.get("items", []))


def main():
    expected = json.loads(LOCAL.read_text(encoding="utf-8"))
    errors = []
    for i in range(12):
        try:
            num = check(expected)
            print("PUBLICADO Y VERIFICADO:", ORIGIN + "/social/hora/", "gráficas:", num)
            return 0
        except (OSError, ValueError, KeyError, RuntimeError, json.JSONDecodeError) as err:
            errors.append(type(err).__name__ + ": " + str(err)[:220])
            print("Esperando edición pública, intento", i + 1, "de 12:", errors[-1])
            if i < 11:
                time.sleep(10)
    print("BLOQUEO: última validación:", errors[-1] if errors else "sin respuesta", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
