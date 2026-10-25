#!/usr/bin/env python3
"""Google Trends Argentina -> review-only sports keyword opportunities.

No Google Ads API calls, no campaign writes, and no automatic ad activation.
Uses Google's public Trending Now RSS export; never infer match results.
"""
from __future__ import annotations

import argparse
from datetime import datetime
import json
from pathlib import Path
import re
import unicodedata
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://trends.google.com/trending/rss?geo=AR"
NS = {"ht": "https://trends.google.com/trending/rss"}

# Every suggestion must have a matching real destination, or be held.
GROUPS = (
    ("ARG | Promedios y descenso", r"\bpromedios?\b|\bdescenso\b", "/analisis/promedios-descenso.html"),
    ("MLS | Messi e Inter Miami", r"\bmessi\b|\binter miami\b|\blionel messi\b", "/analisis/messi-inter-miami-mls.html"),
    ("F1 | Colapinto y GP", r"\bcolapinto\b|\bformula 1\b|\bf1\b|\bparrilla de salida\b", "/analisis/formula1-colapinto.html"),
    ("Histórico | Messi y Ronaldo", r"\bcristiano ronaldo\b|\bmaximos goleadores historicos\b", "/analisis/como-comparar-goleadores.html"),
    ("ARG | Partidos y posiciones", r"\bro[s]?ario central\b|\bhuracan\b|\bsan lorenzo\b|\bnewells\b|\briver plate\b|\bboca juniors\b|\btalleres\b|\bracing club\b", "/partidos-hoy/"),
    ("Copas | Libertadores y Argentina", r"\blibertadores\b|\bcopa argentina\b", "/guias/copa-libertadores.html"),
    ("MotoGP | Calendario y tabla", r"\bmoto ?gp\b", None),
    ("NBA | Resultados y tabla", r"\bnba\b|\bmavericks\b|\bspurs\b|\blakers\b", None),
    ("USA | NFL NHL MLB", r"\bnfl\b|\bnhl\b|\bmlb\b", None),
    ("Rugby | URBA y mundial", r"\brugby\b|\burba\b|\bseis naciones\b", None),
    ("Otros | Tenis MMA Boxeo", r"\btenis\b|\btennis\b|\bboxeo\b|\bmma\b|\bbadminton\b|\bgolf\b", None),
)
BANNED = re.compile(r"\b(apuestas?|casino|betano|bet365|poker|bono|torrent|pirata|streaming gratis|hack|sexo)\b")
PATTERNS = tuple((name, re.compile(expr), path) for name, expr, path in GROUPS)


def normalize(value: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKD", value.casefold()) if not unicodedata.combining(c))


def valid_landing(path: str | None) -> bool:
    if not path or not path.startswith("/") or "#" in path or not path.endswith(".html") and path != "/partidos-hoy/":
        return False
    relative = path.lstrip("/") + ("index.html" if path.endswith("/") else "")
    file = ROOT / "frontend" / "public" / relative
    if not file.is_file():
        return False
    html = file.read_text(encoding="utf-8")
    return ('name="robots" content="index,follow' in html
            and f'href="https://latente.cfd{path}"' in html)


def parse_feed(xml: bytes) -> list[dict[str, str]]:
    root = ET.fromstring(xml)
    result = []
    for item in root.findall("./channel/item"):
        title = (item.findtext("title") or "").strip()
        traffic = (item.findtext("ht:approx_traffic", namespaces=NS) or "").strip()
        date = (item.findtext("pubDate") or "").strip()
        if title:
            result.append({"query": title, "traffic": traffic, "published": date})
    return result


def shortlist(items: list[dict[str, str]]) -> list[dict]:
    found = []
    seen = set()
    for item in items:
        query = item["query"].strip()
        text = normalize(query)
        if not query or len(query) > 80 or len(query.split()) > 10 or BANNED.search(text):
            continue
        for name, pattern, landing in PATTERNS:
            if not pattern.search(text):
                continue
            key = (name, text)
            if key in seen:
                continue
            seen.add(key)
            ready = valid_landing(landing)
            found.append({
                "query": query,
                "group": name,
                "match_type_proposed": "EXACT",
                "traffic_band_from_trends": item.get("traffic", ""),
                "landing": "https://latente.cfd" + landing if landing else None,
                "landing_has_indexable_html_in_repo": ready,
                "review": "REVISAR CONTENIDO, EVENTO Y POLITICAS ANTES DE ANUNCIAR"
                          if ready else "BLOQUEADO: FALTA LANDING INDEXABLE RELEVANTE",
                "status": "SUGERENCIA_NO_PUBLICADA",
                "source": SOURCE,
            })
            break
    return found[:35]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--fixture", type=Path, help="Offline XML fixture for tests")
    parser.add_argument("--output", type=Path, default=Path("reports/google-trends-sports.json"))
    args = parser.parse_args()
    if args.fixture:
        xml = args.fixture.read_bytes()
    else:
        request = Request(SOURCE, headers={"User-Agent": "LatenteEditorialTrendsReview/1.0"})
        with urlopen(request, timeout=20) as response:
            xml = response.read(2_000_000)
    rows = shortlist(parse_feed(xml))
    report = {
        "generated_at": datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).isoformat(),
        "geo": "AR", "source": SOURCE,
        "note": "Solo propuestas. No modificar ni habilitar campañas con rechazos pendientes.",
        "suggestions": rows,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    md = ["# Trends deportivos para Latente", "",
          "Solo revisión editorial. No crea, modifica ni activa anuncios.", "",
          "| Búsqueda | Grupo | Volumen indicativo | Estado |",
          "|---|---|---|---|"]
    md += [f"| {r['query'].replace('|',' ')} | {r['group']} | {r['traffic_band_from_trends']} | {r['review']} |" for r in rows]
    if not rows:
        md.append("| Sin coincidencias relevantes | — | — | No agregar palabras |")
    args.output.with_suffix(".md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"Trends Argentina: {len(rows)} coincidencias revisables; cero cambios en Google Ads.")


if __name__ == "__main__":
    main()
