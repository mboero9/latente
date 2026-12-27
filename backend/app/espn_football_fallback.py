"""ESPN respaldo acotado de marcadores para fixtures ya identificados por API-Football.

Solo el worker consulta ESPN, nunca un visitante. No inventa encuentros, IDs,
goles, cronologías o resultados; no altera posiciones ni estadísticas oficiales.
ESPN publica un feed no documentado: cualquier error conserva el último dato
con la señal de antigüedad existente en Latente.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import logging
import re
import unicodedata

import httpx
from sqlalchemy import and_, case, select, or_

from .config import settings
from .db import session_scope
from .ingest import LIVE, FINISHED
from .models import ApiUsage, Fixture, SyncJob, Team, utcnow
from .provider import aware

LOG = logging.getLogger("latente.espn_football")

# IDs de API-Football -> slug de ESPN. No intercambiar IDs entre proveedores.
LEAGUES = {
    5: "uefa.nations",             # UEFA Nations League (API-Football id 5)
    128: "arg.1",                 # Primera División argentina
    129: "arg.2",                 # Primera Nacional
    131: "arg.3",                 # Primera B Metropolitana
    132: "arg.4",                 # Primera C
    130: "arg.copa",              # Copa Argentina
    13: "conmebol.libertadores",
    11: "conmebol.sudamericana",
    2: "uefa.champions",
    3: "uefa.europa",
    39: "eng.1",
    140: "esp.1",
    135: "ita.1",
    78: "ger.1",
    61: "fra.1",
    71: "bra.1",
    253: "usa.1",
}
SITE = "https://site.api.espn.com/apis/site/v2/sports/soccer"
MAX_LEAGUES = 6
MAX_MATCHES = 120
FALLBACK_STATES = LIVE | {"NS", "TBD"}
ALIASES = {
    "paris sg": "paris saint germain",
    "psg": "paris saint germain",
    "inter miami cf": "inter miami",
    "internazionale": "inter milan",
    "inter": "inter milan",
    "coventry city": "coventry",
    "manchester utd": "manchester united",
    "boca": "boca juniors",
    "ca banfield": "banfield",
    "river": "river plate",
    "godoy cruz antonio tomba": "godoy cruz",
    "turkey": "turkiye",
    "czech republic": "czechia",
    "czech rep": "czechia",
}


def normalized_team(name: str) -> str:
    text = unicodedata.normalize("NFKD", name or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch)).lower()
    text = re.sub(r"[^a-z0-9]+", " ", text).strip()
    text = re.sub(r"^(club atletico|ca|fc|cf) ", "", text)
    text = re.sub(r" (fc|cf)$", "", text).strip()
    return ALIASES.get(text, text)


def _integer(value):
    if isinstance(value, bool) or value is None:
        return None
    text = str(value).strip()
    return int(text) if text.isdecimal() and int(text) <= 50 else None


def _date(value):
    try:
        when = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return aware(when) if when.tzinfo else when.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        return None


def parsed_espn_event(raw):
    """Aceptar solo resultados verificables de partidos en curso o finalizados."""
    if not isinstance(raw, dict):
        return None
    competitions = raw.get("competitions") or []
    if not competitions or not isinstance(competitions[0], dict):
        return None
    contest = competitions[0]
    participants = contest.get("competitors") or []
    home = next((p for p in participants if p.get("homeAway") == "home"), None)
    away = next((p for p in participants if p.get("homeAway") == "away"), None)
    if not home or not away:
        return None
    info = contest.get("status") or raw.get("status") or {}
    type_info = info.get("type") or {}
    state = str(type_info.get("state") or "").lower()
    name = str(type_info.get("name") or "").upper()
    if state == "in":
        if "PENAL" in name:
            return None  # Sin separación fiable de goles y tanda.
        if "HALFTIME" in name:
            status = "HT"
        elif "EXTRA" in name:
            status = "ET"
        elif "SECOND" in name or info.get("period") == 2:
            status = "2H"
        elif "FIRST" in name or info.get("period") == 1:
            status = "1H"
        else:
            status = "LIVE"
    elif state == "post" and type_info.get("completed") is True:
        if any(token in name for token in ("PENALT", "CANCEL", "POSTPON", "ABANDON")):
            return None
        status = "AET" if "EXTRA" in name else "FT"
    else:
        return None
    home_name = (home.get("team") or {}).get("displayName") or (home.get("team") or {}).get("name")
    away_name = (away.get("team") or {}).get("displayName") or (away.get("team") or {}).get("name")
    when = _date(raw.get("date") or contest.get("date"))
    scores = (_integer(home.get("score")), _integer(away.get("score")))
    if not home_name or not away_name or not when or None in scores:
        return None
    clock = str(info.get("displayClock") or "").strip()
    minute = re.match(r"^(\d{1,3})(?:\D|$)", clock)
    elapsed = int(minute.group(1)) if minute and int(minute.group(1)) <= 130 else None
    return {
        "id": str(raw.get("id") or ""),
        "home": normalized_team(home_name),
        "away": normalized_team(away_name),
        "kickoff": when,
        "status": status,
        "elapsed": elapsed,
        "home_goals": scores[0],
        "away_goals": scores[1],
    }


def find_unique_event(fixture, events):
    """Evitar cruces de IDs o nombres similares en partidos repetidos."""
    home, away = normalized_team(fixture["home"]), normalized_team(fixture["away"])
    found = [
        event for event in events
        if event["home"] == home and event["away"] == away
        and abs((event["kickoff"] - fixture["kickoff"]).total_seconds()) <= 90 * 60
    ]
    return found[0] if len(found) == 1 else None


def _quota_or_delayed(db, now):
    if settings.mode != "api":
        return False
    usage = db.get(ApiUsage, now.date())
    if usage and (usage.requests >= settings.daily_budget or usage.provider_remaining == 0):
        return True
    live = db.get(SyncJob, "live")
    # Respaldo también ante pausa/error de proveedor prolongado.
    return bool(live and live.last_success and
                now - aware(live.last_success) > timedelta(minutes=10))


def _candidates(now, *, mobile_leagues=()):
    with session_scope() as db:
        if settings.mode != "api":
            return []
        delayed = _quota_or_delayed(db, now)
        query = select(Fixture).where(
            Fixture.source == "api",
            Fixture.league_id.in_(tuple(mobile_leagues or LEAGUES)),
            or_(Fixture.status.in_(tuple(FALLBACK_STATES)),
                and_(Fixture.league_id.in_((5, 129, 131, 132)),
                     Fixture.status.in_(tuple(FINISHED)))), 
            Fixture.kickoff >= now - timedelta(hours=36 if mobile_leagues else 7),
            Fixture.kickoff <= now + timedelta(hours=2),
        )
        if mobile_leagues:
            # A successful global poll is not proof of coverage for each game.
            query = query.where(
                Fixture.status.in_(("NS", "TBD", "1H", "HT", "2H", "LIVE")),
                Fixture.kickoff <= now + timedelta(minutes=5),
                or_(Fixture.status.in_(("NS", "TBD")),
                    Fixture.updated_at <= now - timedelta(seconds=90)),
            )
        elif not delayed:
            # Nations League fixtures can remain NS long after kickoff, even
            # while the global API-Football worker is nominally healthy.
            # Poll only already-started matches with missing or aged scores;
            # never label an upcoming fixture LIVE based on its kickoff.
            query = query.where(
                Fixture.league_id.in_((128, 5, 129, 131, 132)),
                Fixture.kickoff <= now - timedelta(minutes=5),
                or_(
                    Fixture.status.in_(("NS", "TBD")),
                    Fixture.updated_at <= now - timedelta(seconds=90),
                ),
            )
        fixtures = list(db.scalars(
            query.order_by(
                case(
                    (Fixture.league_id == 128, 0),
                    (Fixture.league_id == 5, 1),
                    (Fixture.league_id.in_((129, 131, 132)), 2),
                    else_=3,
                ),
                Fixture.kickoff.desc(), Fixture.id,
            ).limit(MAX_MATCHES)
        ))
        ids = {team_id for row in fixtures for team_id in (row.home_id, row.away_id)}
        teams = {row.id: row.name for row in db.scalars(
            select(Team).where(Team.source == "api", Team.id.in_(ids))
        )}
        return [
            {
                "id": f.id, "league_id": f.league_id, "kickoff": aware(f.kickoff),
                "home": teams[f.home_id], "away": teams[f.away_id],
                "updated_at": aware(f.updated_at),
                "status": f.status, "home_goals": f.home_goals, "away_goals": f.away_goals,
                "backup_provider": ((f.score or {}).get("_latente_backup") or {}).get("provider"),
            }
            for f in fixtures if f.home_id in teams and f.away_id in teams
        ]


def _apply_match(fixture, event, now, provider="ESPN"):
    with session_scope() as db:
        row = db.get(Fixture, ("api", fixture["id"]))
        if not row or row.league_id != fixture["league_id"] or row.status in FINISHED:
            return False
        # Si API-Football volvió y refrescó el partido durante el GET a ESPN,
        # no reemplazar esa actualización por una fuente secundaria.
        saved_score = row.score if isinstance(row.score, dict) else {}
        if aware(row.updated_at) > fixture["updated_at"] and "_latente_backup" not in saved_score:
            return False
        if row.status == "2H" and event["status"] in ("1H", "HT"):
            return False
        if (row.home_goals is not None and event["home_goals"] < row.home_goals
                and now - aware(row.updated_at) < timedelta(minutes=10)):
            return False
        if (row.away_goals is not None and event["away_goals"] < row.away_goals
                and now - aware(row.updated_at) < timedelta(minutes=10)):
            return False
        previous_backup = saved_score.get("_latente_backup") or {}
        if provider == "Flashscore.mobi":
            if row.status not in ("NS", "TBD", "1H", "HT", "2H", "LIVE"):
                return False
            if row.status == "HT" and event["status"] == "1H":
                return False
            if event["status"] in LIVE and row.elapsed and event["elapsed"] < row.elapsed:
                return False
            if aware(row.updated_at) != fixture["updated_at"]:
                return False
        elif (previous_backup.get("provider") == "Flashscore.mobi" and provider != "LPF"
              and event["status"] in LIVE and now - aware(row.updated_at) < timedelta(seconds=90)):
            return False
        if provider != "LPF" and previous_backup.get("provider") == "LPF" and now - aware(row.updated_at) < timedelta(minutes=10):
            return False
        if (provider == "ESPN" and previous_backup.get("provider") in ("SportScore", "TheSportsDB")
                and row.league_id != 5 and now - aware(row.updated_at) < timedelta(minutes=10)):
            return False
        # An ESPN minute-accurate Nations League snapshot takes precedence
        # over a score-only backup from less detailed scoreboard providers.
        if (provider != "ESPN" and previous_backup.get("provider") == "ESPN"
                and row.league_id == 5 and now - aware(row.updated_at) < timedelta(minutes=10)):
            return False
        score = dict(saved_score)
        if event["status"] in FINISHED:
            score["fulltime"] = {"home": event["home_goals"],
                                 "away": event["away_goals"]}
        score["_latente_backup"] = {
            "provider": {"sportscore": "SportScore", "sportsdb": "TheSportsDB"}.get(provider, provider), "event_id": event["id"],
            "checked_at": now.isoformat(),
        }
        row.status = event["status"]
        row.home_goals = event["home_goals"]
        row.away_goals = event["away_goals"]
        row.elapsed = event["elapsed"] if event["status"] not in FINISHED else None
        row.extra = None
        row.score = score
        row.updated_at = now
        return True


def refresh_espn_fallback():
    """Actualizar competiciones verificadas, incluyendo Nations League al iniciar."""
    now = utcnow()
    fixtures = _candidates(now)
    if not fixtures:
        return {"enabled": False, "leagues": 0, "updated": 0, "errors": 0}
    # Nations League stays first; reserve slots for Argentine ascenso before
    # other competitions so a six-league cap cannot starve its scoreboards.
    # Temporary MLS playoff spotlight, without increasing the six-league cap.
    miami_kickoff = datetime(2026, 11, 21, 23, tzinfo=timezone.utc)
    miami_spotlight = (miami_kickoff - timedelta(minutes=30) <= now <= miami_kickoff + timedelta(hours=3)
        and any(f["league_id"] == 253
                and abs((f["kickoff"] - miami_kickoff).total_seconds()) <= 3600
                and {normalized_team(f["home"]), normalized_team(f["away"])} &
                    {"inter miami"}
                and any(normalized_team(n).startswith("columbus crew") for n in (f["home"], f["away"]))
                for f in fixtures))
    selected = sorted(
        {f["league_id"] for f in fixtures},
        key=lambda lid: (
            -1 if lid == 253 and miami_spotlight else 0 if lid == 5 else 1 if lid in (129, 131, 132) else 2,
            tuple(LEAGUES).index(lid),
        ),
    )[:MAX_LEAGUES]
    updated = errors = 0
    # ESPN summary calls are capped across *all* leagues, not per league.
    from .espn_nations_details import MAX_SUMMARIES_PER_RUN, enrich_espn_match, should_fetch_summary
    enriched = 0
    # Las vistas siguen consultando únicamente la base de datos.
    with httpx.Client(timeout=httpx.Timeout(8, connect=4), trust_env=False,
                      headers={"User-Agent": "Latente/1.0 (sports-scoreboard)"}) as client:
        for league_id in selected:
            try:
                # Request each relevant UTC date separately: ESPN can reject
                # date ranges with HTTP 400. A failed day must not block the other.
                league_fixtures = [f for f in fixtures if f["league_id"] == league_id]
                days = sorted({f["kickoff"].strftime("%Y%m%d") for f in league_fixtures})
                by_id = {}
                for day in days:
                    try:
                        response = client.get(f"{SITE}/{LEAGUES[league_id]}/scoreboard",
                                              params={"dates": day})
                        response.raise_for_status()
                        payload = response.json()
                        if not isinstance(payload, dict):
                            raise ValueError("ESPN scoreboard inválido")
                        for raw in (payload.get("events") or []):
                            if isinstance(raw, dict) and raw.get("id"):
                                by_id[str(raw["id"])] = raw
                    except (httpx.HTTPError, ValueError, TypeError, KeyError) as exc:
                        errors += 1
                        LOG.warning("espn_backup_day_failed league=%s day=%s error_type=%s",
                                    LEAGUES[league_id], day, type(exc).__name__)
                events = [item for raw in by_id.values()
                          if (item := parsed_espn_event(raw)) is not None]
                for fixture in (f for f in fixtures if f["league_id"] == league_id):
                    event = find_unique_event(fixture, events)
                    if event is None:
                        continue
                    if _apply_match(fixture, event, utcnow()):
                        updated += 1
                    # Confirmed ESPN scoreboard -> matching summary only.
                    # No invented goals/cards/lineups and no extra viewer calls.
                    if league_id in (5, 129, 131, 132) and enriched < MAX_SUMMARIES_PER_RUN and event["id"] in by_id:
                        with session_scope() as db:
                            if not should_fetch_summary(db, fixture["id"], utcnow()):
                                continue
                        enriched += 1
                        try:
                            if enrich_espn_match(client, fixture, by_id[event["id"]], utcnow()):
                                LOG.info("%s_details fixture=%s event=%s saved=1",
                                         "nations" if league_id == 5 else "argentina",
                                         fixture["id"], event["id"])
                        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
                            LOG.warning("espn_detail_unavailable fixture=%s league=%s type=%s",
                                        fixture["id"], league_id, type(exc).__name__)
            except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
                errors += 1
                LOG.warning("espn_backup_failed league=%s error_type=%s",
                            LEAGUES[league_id], type(exc).__name__)
    return {"enabled": True, "leagues": len(selected), "updated": updated, "errors": errors}
