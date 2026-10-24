"""Completed Austin 2026 F1 results — optional commercially-authorized Jolpica.

Jolpica's public Terms restrict free API usage to non-commercial projects.
Latente is monetized: never request or re-publish Jolpica results unless the
site operator separately confirms written commercial permission by setting
JOLPICA_COMMERCIAL_APPROVED=true. No flag or token is set by this module.
Result publication is not a live timing signal.
"""
from datetime import datetime, timezone
import os

from .public_sports import F1, _cached, _get

OFFICIAL_URL = "https://www.formula1.com/en/racing/2026/united-states"
QUALIFYING_END = datetime.fromisoformat("2026-10-24T22:00:00+00:00")
RACE_END = datetime.fromisoformat("2026-10-25T22:00:00+00:00")
RESULTS_CUTOFF = datetime.fromisoformat("2026-10-28T23:59:00+00:00")
EXPECTED_DATE = "2026-10-25"
CIRCUIT = "americas"


def _blank(reason="commercial_permission_missing", authorized=False):
    return {"available": False, "authorized": authorized,
            "kind": None, "rows": [], "official_url": OFFICIAL_URL,
            "reason": reason}


def _numeric_position(value):
    try:
        pos = int(value)
        return pos if 1 <= pos <= 30 else None
    except (ValueError, TypeError):
        return None


def normalize_completed_result(payload, kind):
    """Accept only 2026 Austin race records, with a substantial published table."""
    if kind not in {"qualifying", "race"} or not isinstance(payload, dict):
        return _blank("unexpected_provider_data", authorized=True)
    races = (((payload.get("MRData") or {}).get("RaceTable") or {})
             .get("Races") or [])
    if not isinstance(races, list):
        return _blank("unexpected_provider_data", authorized=True)
    for race in races:
        if not isinstance(race, dict):
            continue
        circuit = race.get("Circuit") or {}
        if (race.get("season") != "2026"
                or race.get("date") != EXPECTED_DATE
                or circuit.get("circuitId") != CIRCUIT):
            continue
        raw = race.get("QualifyingResults" if kind == "qualifying" else "Results")
        if not isinstance(raw, list):
            continue
        rows, seen = [], set()
        for result in raw:
            if not isinstance(result, dict):
                continue
            pos = _numeric_position(result.get("position"))
            person = result.get("Driver") or {}
            team = result.get("Constructor") or {}
            if not isinstance(person, dict) or not isinstance(team, dict) or pos is None:
                continue
            name = (str(person.get("givenName") or "").strip() + " " +
                    str(person.get("familyName") or "").strip()).strip()
            if not name or pos in seen:
                continue
            seen.add(pos)
            q1, q2, q3 = (result.get("Q1"), result.get("Q2"), result.get("Q3"))
            if kind == "qualifying" and not any((q1, q2, q3)):
                continue
            elapsed = ((result.get("Time") or {}).get("time")
                       if isinstance(result.get("Time"), dict) else None)
            rows.append({
                "rank": pos, "driver": name[:85],
                "number": str(result.get("number") or "")[:3],
                "team": str(team.get("name") or "")[:65],
                "q1": str(q1)[:18] if q1 else None,
                "q2": str(q2)[:18] if q2 else None,
                "q3": str(q3)[:18] if q3 else None,
                "time": (str(q3 or q2 or q1)[:18] if kind == "qualifying" else
                         str(elapsed or result.get("status") or "—")[:25]),
            })
        # Partial / pagination pages may contain a handful of drivers.
        if len(rows) < 10:
            continue
        rows.sort(key=lambda row: row["rank"])
        return {"available": True, "authorized": True, "kind": kind,
                "event": race.get("raceName") or "United States Grand Prix",
                "rows": rows[:22], "official_url": OFFICIAL_URL,
                "provider": "Jolpica F1 (commercial permission required)"}
    return _blank("results_not_published", authorized=True)


def completed_f1_results(now=None, fetch=None):
    """Cached post-session snapshot. A missing license makes ZERO network calls."""
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("now must have timezone information")
    if os.getenv("JOLPICA_COMMERCIAL_APPROVED", "").strip().lower() != "true":
        return _blank()
    if now < QUALIFYING_END:
        return _blank("session_not_finished", authorized=True)
    if now > RESULTS_CUTOFF:
        return _blank("event_archived", authorized=True)
    # The qualifying table may remain the last confirmed result while the
    # race is underway; never label it a live leaderboard.
    kinds = ("race", "qualifying") if now >= RACE_END else ("qualifying",)
    for kind in kinds:
        def produce():
            suffix = f"/2026/circuits/{CIRCUIT}/{'qualifying' if kind == 'qualifying' else 'results'}.json"
            payload = fetch(suffix) if fetch else _get(F1 + suffix, params={"limit": 100})
            return normalize_completed_result(payload, kind)
        result = _cached(("f1_austin_2026_completed", kind), 900, produce)
        if result.get("available") and result.get("authorized"):
            return result
    return _blank("results_not_published", authorized=True)
