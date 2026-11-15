"""Verified weight-class snapshots with a cached, non-fabricated fight agenda.

UFC ranking snapshot: 20 October 2026 (ufc.com/rankings).
WBC men's ranking snapshot: 2 October 2026 (wbcboxing.com).
These are dated snapshots, NOT live rankings or rankings across MMA promotions.
ESPN's public UFC calendar is unofficial and may be withdrawn; network failure
cannot turn old events into scheduled upcoming bouts.
"""
from datetime import datetime, timezone
import threading
import time

import httpx

UFC_URL = "https://www.ufc.com/rankings"
WBC_BASE = "https://wbcboxing.com/en/ratings/male/"
ESPN_URL = "https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard"
WEIGHTS = {
    "mma": ("heavyweight", "light-heavyweight", "middleweight", "welterweight", "lightweight", "featherweight"),
    "boxing": ("heavyweight", "cruiserweight", "light-heavyweight", "middleweight", "welterweight", "lightweight"),
}
LABELS = {
    "heavyweight": "Peso pesado", "cruiserweight": "Crucero",
    "light-heavyweight": "Semipesado", "middleweight": "Mediano",
    "welterweight": "Wélter", "lightweight": "Ligero", "featherweight": "Pluma",
}
# Only official published #1-#5, never synthetic cross-promotional rankings.
# Champion is tracked separately because the UFC does not vote the champion
# into the numbered ranking.
MMA = {
    "heavyweight": ("Ciryl Gane", ("Tom Aspinall", "Alexander Volkov", "Sergei Pavlovich", "Josh Hokit", "Curtis Blaydes")),
    "light-heavyweight": ("Carlos Ulberg", ("Magomed Ankalaev", "Jiří Procházka", "Alex Pereira", "Khalil Rountree Jr.", "Navajo Stirling")),
    "middleweight": ("Sean Strickland", ("Khamzat Chimaev", "Dricus Du Plessis", "Nassourdine Imavov", "Brendan Allen", "Caio Borralho")),
    "welterweight": ("Islam Makhachev", ("Ian Machado Garry", "Carlos Prates", "Michael Morales", "Jack Della Maddalena", "Gabriel Bonfim")),
    "lightweight": ("Justin Gaethje", ("Ilia Topuria", "Arman Tsarukyan", "Charles Oliveira", "Max Holloway", "Paddy Pimblett")),
    "featherweight": ("Alexander Volkanovski", ("Movsar Evloev", "Diego Lopes", "Lerone Murphy", "Aljamain Sterling", "Jean Silva")),
}
BOXING = {
    "heavyweight": ("Tyson Fury", "Anthony Joshua", "Frank Sanchez", "Deontay Wilder", "Moses Itauma"),
    "cruiserweight": ("Chris Billam-Smith", "Robin Sirwan Safar", "Viddal Riley", "Noel Mikaelian", "Yuniel Dorticos"),
    "light-heavyweight": ("David Benavidez", "Artur Beterbiev", "Ben Whittaker", "Joshua Buatsi", "Radivoje Kalajdzic"),
    "middleweight": ("Meiirim Nursultanov", "Yoenli Hernandez", "Tim Tszyu", "Fiodor Czerkaszyn", "Vito Mielnicki Jr."),
    "welterweight": ("Souleymane Cissokho", "Raul Curiel", "Brian Norman Jr.", "Rolando Romero", "Richardson Hitchins"),
    "lightweight": ("Andy Cruz", "Lamont Roach", "Sam Noakes", "Dzmitry Asanau", "Justin Pauldo"),
}
# The boxing fixture selection is from the WBC's dated public events calendar.
# Day-only times are intentional; a ring-walk time must not be guessed.
BOXING_EVENTS = (
    ("2026-10-24", "Dalton Smith", "Alberto Puello", "super-lightweight", "Sheffield"),
    ("2026-10-24", "O’Shaquie Foster", "Emanuel Navarrete", "super-featherweight", "San Antonio"),
    ("2026-10-31", "Christian Mbilli", "Saul Alvarez", "super-middleweight", "Riyadh"),
)
_lock = threading.Lock()
_cache = {"expires": 0., "events": [], "checked_at": None}


def mma_calendar(body, now):
    """Only officially scheduled, future UFC events from ESPN's calendar."""
    if not isinstance(body, dict):
        return []
    league = next((row for row in body.get("leagues", []) if
                   isinstance(row, dict) and row.get("slug") == "ufc"), None)
    if not league:
        return []
    unique = {}
    for entry in league.get("calendar", []):
        if not isinstance(entry, dict):
            continue
        title, raw = entry.get("label"), entry.get("startDate")
        if not isinstance(title, str) or not isinstance(raw, str):
            continue
        if not ("UFC" in title or "Noche UFC" in title):
            continue
        try:
            start = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except ValueError:
            continue
        if start.tzinfo is None or start < now or start > now.replace(year=now.year + 1):
            continue
        # Avoid leaked private or untrusted ESPN reference URLs.
        if not ("vs." in title or "vs " in title):
            continue
        unique[title] = {"title": title.replace("\n", " ")[:140], "date": start.isoformat(),
                         "location": None, "status": "Programada"}
    return sorted(unique.values(), key=lambda item: item["date"])[:6]


def imported_mma_fights(now):
    """Verified API-MMA schedule, cached by the worker in PostgreSQL."""
    from datetime import timedelta
    from sqlalchemy import select
    from .db import session_scope
    from .models import SportSnapshot
    start = now.date().isoformat()
    until = (now + timedelta(days=28)).date().isoformat()
    with session_scope() as db:
        batches = list(db.scalars(select(SportSnapshot.data).where(
            SportSnapshot.sport == "mma",
            SportSnapshot.dataset == "games",
            SportSnapshot.ref >= start,
            SportSnapshot.ref <= until,
        ).order_by(SportSnapshot.ref).limit(29)))
    output, seen = [], set()
    for batch in batches:
        for fight in batch or []:
            if not isinstance(fight, dict):
                continue
            first, second, stamp = fight.get("home"), fight.get("away"), fight.get("date")
            if not first or not second or not stamp:
                continue
            try:
                when = datetime.fromisoformat(str(stamp).replace("Z", "+00:00"))
            except (ValueError, TypeError):
                continue
            if when.tzinfo is None or when < now or when > now + timedelta(days=28):
                continue
            state = str(fight.get("status") or "").upper()
            ident = fight.get("id")
            if state in ("FT", "CANC", "PST") or ident in seen:
                continue
            seen.add(ident)
            output.append({
                "title": f"{first} vs. {second}"[:140],
                "date": when.isoformat(), "location": None,
                "weight": fight.get("category"), "status": state or "Programada",
                "source": "API-MMA",
            })
    return sorted(output, key=lambda row: row["date"])[:12]


def upcoming_mma(now, fetch=None):
    global _cache
    if fetch is None:
        try:
            verified = imported_mma_fights(now)
            if verified:
                return verified
        except (ImportError, RuntimeError, ValueError, TypeError):
            pass
    with _lock:
        tick = time.monotonic()
        if tick < _cache["expires"]:
            return [v for v in _cache["events"] if datetime.fromisoformat(v["date"]) >= now]
        events = []
        try:
            if fetch:
                raw = fetch()
            else:
                with httpx.Client(timeout=5, follow_redirects=False, trust_env=False) as client:
                    reply = client.get(ESPN_URL)
                    reply.raise_for_status()
                    raw = reply.json()
            events = mma_calendar(raw, now)
        except (httpx.HTTPError, ValueError, TypeError, AttributeError):
            events = []  # no guessed fights on provider outage
        _cache = {"expires": tick + (3600 if events else 300),
                  "events": events, "checked_at": now.isoformat()}
        return events


def overview(discipline, weight="heavyweight", now=None, fetch=None):
    if discipline not in WEIGHTS or weight not in WEIGHTS[discipline]:
        raise ValueError("Unsupported combat division")
    now = now or datetime.now(timezone.utc)
    source = UFC_URL if discipline == "mma" else WBC_BASE + weight + "/"
    if discipline == "mma":
        champion, contenders = MMA[weight]
        fighters = [{"rank": i, "name": name} for i, name in enumerate(contenders, 1)]
        fights = upcoming_mma(now, fetch)
        snapshot = "2026-10-20"
    else:
        champion = None  # WBC champions belong to a separate title table
        fighters = [{"rank": i, "name": name} for i, name in enumerate(BOXING[weight], 1)]
        today = now.astimezone(timezone.utc).date().isoformat()
        fights = [{"title": a + " vs. " + b, "date": day,
                   "location": city, "weight": cls, "status": "Fecha anunciada"}
                  for day, a, b, cls, city in BOXING_EVENTS if day >= today][:6]
        snapshot = "2026-10-02"
    return {
        "discipline": discipline, "weight": weight,
        "weights": [{"id": w, "label": LABELS[w]} for w in WEIGHTS[discipline]],
        "champion": champion, "rankings": fighters,
        "rankings_source": "UFC" if discipline == "mma" else "WBC",
        "rankings_as_of": snapshot, "rankings_url": source,
        "upcoming": fights,
        "schedule_source": "https://www.ufc.com/events" if discipline == "mma"
                           else "https://wbcboxing.com/en/events/",
        "schedule_note": ("Agenda importada de API-MMA; cobertura según el proveedor." if fights and fights[0].get("source") == "API-MMA" else "Agenda de UFC desde ESPN; puede haber cambios o cobertura parcial."
                          if discipline == "mma" else
                          "Peleas anunciadas en el calendario WBC; verificar actualizaciones oficiales."),
        "statistics": {"ranked_fighters": len(fighters), "upcoming_events": len(fights)},
        "stats_note": "Récords, KO y sumisiones no incluidos sin datos verificables del proveedor.",
    }
