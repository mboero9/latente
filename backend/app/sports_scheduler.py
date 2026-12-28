"""Railway cron ingests snapshots once; never per website visit.

The persisted quota is independent per sport. Empty or rejected source
responses never wipe older snapshots. Standings targets require verified
league IDs and season numbers in SPORTS_TARGETS_JSON.
"""
import json
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from sqlalchemy import select
from .db import session_scope
from .models import SportSnapshot, SportQuota, utcnow
from .ingest import upsert
from .provider import aware
from .other_sports import SPORTS
from .sports_sources import extract, normalize_games, normalize_standings, SourceUnavailable

logger = logging.getLogger("latente.multisport")
FAIL_TTL = timedelta(hours=1)


def nba_season(day):
    """API-NBA seasons use the start year; Jan-June belongs to the prior season."""
    return day.year - (day.month <= 6)


def job_priority(kind, ref, today_ref):
    if kind == "games" and ref == today_ref:
        return 0
    if kind in {"standings", "drivers", "constructors"}:
        return 1
    if kind == "leagues":
        return 2
    return 3
DONE_TTL = {"games": timedelta(hours=6), "season_games": timedelta(days=3), "leagues": timedelta(days=1), "standings": timedelta(days=1),
            "drivers": timedelta(days=1), "constructors": timedelta(days=1)}



# IDs MUST come from the provider /leagues catalogue. Never hardcode
# unrelated league IDs from other sports.
AUTO_LEAGUES = {
    "nhl": ("nhl",),
    "mlb": ("mlb",),
    "nfl": ("nfl",),
    "basketball": ("nba", "liga nacional", "liga argentina", "euroleague", "liga acb",
                   "basketball champions league americas"),
    "handball": ("nacional de clubes adultos a", "nacional de clubes a",
                 "liga de honor", "bundesliga", "champions league", "liga asobal"),
    "volleyball": ("superliga argentina", "liga de voleibol argentina",
                   "liga argentina femenina", "liga nacional masculina",
                   "superlega", "plusliga", "champions league"),
}
COUNTRY_PREFERENCE = {
    "nhl": ("usa", "world"), "mlb": ("usa", "world"),
    "nfl": ("usa", "world"), "basketball": ("world", "europe", "argentina", "spain"),
    "handball": ("argentina", "germany", "europe", "spain", "world"),
    "volleyball": ("argentina", "italy", "poland", "europe", "world"),
}


def provider_season(raw, year):
    """Keep the provider's year or cross-year ID; never coerce 2026-2027 to 2026."""
    value = str(raw)
    if re.fullmatch(r"\d{4}", value) and 2000 <= int(value) <= year + 1:
        return int(value)
    if re.fullmatch(r"\d{4}-\d{4}", value):
        first, last = map(int, value.split("-"))
        if 2000 <= first <= year + 1 and last == first + 1:
            return value
    raise ValueError("Invalid provider season")


def catalogue_seasons(row, year, *, standings=False):
    found = []
    for entry in row.get("seasons") or []:
        raw = entry.get("season", entry.get("year")) if isinstance(entry, dict) else entry
        if standings and isinstance(entry, dict) and (entry.get("coverage") or {}).get("standings") is False:
            continue
        try:
            value = provider_season(raw, year)
            if int(str(value)[:4]) <= year:
                found.append(value)
        except (TypeError, ValueError):
            pass
    return found


def automatic_targets(sport, catalogue, year):
    """Return up to three verified league-season pairs per supported sport."""
    goals = AUTO_LEAGUES.get(sport, ())
    pref = COUNTRY_PREFERENCE.get(sport, ())
    options = []
    for row in catalogue:
        if not isinstance(row, dict) or not isinstance(row.get("id"), int):
            continue
        title = str(row.get("name") or "").casefold().strip()
        country = str(row.get("country") or "").casefold().strip()
        if title not in goals:
            continue
        # "Liga Nacional" and "Liga Argentina" also name tournaments
        # elsewhere; require an Argentine country match, never guess ID.
        if title in {"liga nacional", "liga argentina", "liga de honor",
                     "liga argentina femenina", "liga nacional masculina",
                     "liga de voleibol argentina", "superliga argentina",
                     "nacional de clubes adultos a", "nacional de clubes a",
                     "basketball champions league americas"}:
            if title != "basketball champions league americas" and country != "argentina":
                continue
        years = catalogue_seasons(row, year, standings=True)
        current = max(years, key=lambda v: int(str(v)[:4]), default=None)
        if current is None:
            continue
        score = (goals.index(title), pref.index(country) if country in pref else len(pref))
        options.append((score, {"league": row["id"], "season": current, "country": row.get("country") or ""}))
    options.sort(key=lambda x: (x[0], x[1]["league"]))
    out = []
    seen = set()
    for _, candidate in options:
        if candidate["league"] in seen:
            continue
        seen.add(candidate["league"])
        out.append(candidate)
        if len(out) == (1 if sport in {"nhl", "mlb", "nfl"} else 3):
            break
    return out

def configured_targets():
    try:
        data = json.loads(os.getenv("SPORTS_TARGETS_JSON", "{}"))
    except ValueError:
        logger.warning("sports_targets_invalid_json")
        return {}
    if not isinstance(data, dict):
        return {}
    allowed = {}
    for sport, rows in data.items():
        if sport not in SPORTS or not isinstance(rows, list):
            continue
        clean = []
        for item in rows[:20]:
            if not isinstance(item, dict):
                continue
            try:
                league = "standard" if sport == "nba" else ("drivers" if sport == "f1" else int(item["league"]))
                season = provider_season(item["season"], utcnow().year)
            except (ValueError, KeyError, TypeError):
                continue
            if league in ("standard", "drivers") or league > 0:
                clean.append({"league": league, "season": season,
                              "country": str(item.get("country") or "")[:40]})
        allowed[sport] = clean
    return allowed


def due_jobs(today=None):
    today = today or datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()
    enabled = [s.strip() for s in os.getenv(
        "SPORTS_AUTOSYNC", "nhl,mlb,nba,basketball,f1,nfl,handball,volleyball"
    ).split(",") if s.strip() in SPORTS and s.strip() != "rugby"]
    # Cover every API-Sports discipline already supported by the application,
    # even when Railway retains an older SPORTS_AUTOSYNC value. Rugby has a
    # dedicated ingestion pipeline and must not be queried twice here.
    # Keep existing user-specified order and the 20-request/sport safety cap.
    enabled = list(dict.fromkeys([*enabled, *(sport for sport in SPORTS if sport != "rugby")]))
    jobs = []
    targets = configured_targets()
    catalogue_rotation = {}
    # Supplement explicit targets using catalogue snapshots already imported.
    # Do not remove caller-configured targets, but do include verified Argentine
    # leagues even when an older Railway SPORTS_TARGETS_JSON has only Euroleague.
    with session_scope() as db:
        for sport in enabled:
            if sport not in AUTO_LEAGUES:
                continue
            snap = db.get(SportSnapshot, (sport, "leagues", "catalog"))
            if not snap or not snap.data:
                continue
            discovered = automatic_targets(sport, snap.data, today.year)
            existing = targets.get(sport, [])
            # Preserve every verified provider competition as a possible
            # rotation target (rather than only 3 popular leagues).
            if sport in {"basketball", "volleyball", "handball"}:
                choices=[]
                for row in snap.data:
                    if not isinstance(row, dict) or type(row.get("id")) is not int:
                        continue
                    years = catalogue_seasons(row, today.year)
                    if years:
                        choices.append({"league":row["id"],"season":max(years, key=lambda v: int(str(v)[:4])),
                                        "country":str(row.get("country") or "")})
                choices.sort(key=lambda x:(0 if x["country"].lower()=="argentina"
                                           else 1,x["league"]))
                if choices:
                    slot=(today.toordinal()*11)%len(choices)
                    catalogue_rotation[sport]=(choices[slot:]+choices[:slot])[:14]
            if sport in {"basketball", "volleyball", "handball"}:
                combined = []
                for candidate in [*discovered, *existing]:
                    if all(str(item["league"]) != str(candidate["league"])
                           for item in combined):
                        combined.append(candidate)
                # Bounded standings calls: 5 + 1 league discovery + <=5 tables
                # each day, still within the conservative 20-call sport cap.
                targets[sport] = combined[:5]
            elif not existing:
                targets[sport] = discovered
    # Estas ligas tienen identificadores oficiales estables. Si el usuario no
    # definió SPORTS_TARGETS_JSON, probar sus posiciones actuales una vez/día.
    # Los errores de cobertura se preservan como no disponibles.
    year = today.year
    if "nba" in enabled and not targets.get("nba"):
        targets["nba"] = [{"league": "standard", "season": nba_season(today), "country": "USA"}]
    if "nfl" in enabled and not targets.get("nfl"):
        targets["nfl"] = [{"league": 1, "season": year, "country": "USA"}]
    if "f1" in enabled and not targets.get("f1"):
        targets["f1"] = [{"league": "drivers", "season": year, "country": "World"}]
    for sport in enabled:
        # Una consulta de catálogo diaria como máximo: las competiciones
        # argentinas (UAR/URBA) se identifican por sus IDs reales.
        if sport in AUTO_LEAGUES:
            jobs.append((sport, "leagues", "catalog", {}))
        # Una ventana de cobertura real, no solo ayer/hoy.
        # Dentro de 20 solicitudes diarias por deporte, recorrer jornadas
        # pasadas y futuras que el plan gratuito realmente permita consultar.
        # Para F1, /races?season=AAAA devuelve el calendario anual: basta un
        # único snapshot por temporada, no 15 consultas idénticas.
        # Sample future matchdays for handball and volleyball so the 28-day
        # panel can gain actual events without increasing the 20-call/day cap.
        # These are real API queries when due, never synthesized fixtures.
        offsets = ((0,) if sport == "f1" else
                   (0, -1, 1, -2, 2, 7, 14, 21, 28)
                   if sport in {"basketball","handball","volleyball"} else
                   (0, -1, 1, -2, 2, 7, 14)
                   if sport in {"nfl","nba","nhl","mlb","afl","mma"} else
                   (0, -1, 1, -2, 2))
        for offset in offsets:
            target = today + timedelta(days=offset)
            jobs.append((sport, "games", target.isoformat(), target))
        if sport in {"basketball", "volleyball", "handball"}:
            # Real season-long fixtures, rather than just a few random dates.
            priority=list(targets.get(sport, []))
            rotation=catalogue_rotation.get(sport, [])
            candidates=[]
            for candidate in [*priority,*rotation]:
                if not any(x["league"]==candidate["league"] and
                           x["season"]==candidate["season"] for x in candidates):
                    candidates.append(candidate)
            for candidate in candidates[:16]:
                key=f"{candidate['league']}:{candidate['season']}"
                jobs.append((sport,"season_games",key,candidate))
            for candidate in candidates[5:10]:
                key=f"{candidate['league']}:{candidate['season']}"
                jobs.append((sport,"standings",key,candidate))
        for config in targets.get(sport, []):
            ref = f"{config['league']}:{config['season']}"
            kind = "drivers" if sport == "f1" else "standings"
            jobs.append((sport, kind, ref, config))
            if sport == "f1":
                jobs.append((sport, "constructors", f"teams:{config['season']}", config))
    return jobs


def reserve_quota(sport, cap=20):
    today = utcnow().date()
    with session_scope() as db:
        # Avoid using a mutable process-only counter: this lock works across cron runs.
        upsert_no_replace(db, sport, today)
        quota = db.scalar(select(SportQuota).where(
            SportQuota.sport == sport, SportQuota.day == today,
        ).with_for_update())
        if quota.requests >= cap:
            return False
        quota.requests += 1
    return True


def upsert_no_replace(db, sport, day):
    if db.bind.dialect.name == "sqlite":
        from sqlalchemy.dialects.sqlite import insert
    else:
        from sqlalchemy.dialects.postgresql import insert
    db.execute(insert(SportQuota).values(sport=sport, day=day, requests=0)
               .on_conflict_do_nothing(index_elements=["sport", "day"]))


def persist_snapshot(sport, kind, ref, normalized, count, country=""):
    now = utcnow()
    with session_scope() as db:
        previous = db.get(SportSnapshot, (sport, kind, ref))
        if previous and previous.source_count > 0 and not normalized:
            # A transient empty response must not erase a verified nonempty one.
            return False
        upsert(db, SportSnapshot, {
            "sport": sport, "dataset": kind, "ref": ref, "provider": "api_sports",
            "data": normalized, "source_count": count, "updated_at": now,
            "note": ("País: " + country + ". " if country else "") + "Cobertura según competición y temporada.",
        })
    return True


def sync_once(max_calls=3, fetch=extract):
    """Bounded, idempotent, no retry storm. Returns structured audit summary."""
    now = utcnow()
    candidates = []
    with session_scope() as db:
        for sport, kind, ref, config in due_jobs():
            # Current UTC and overnight NBA dates are owned by the dedicated
            # matchday worker, not by the 90-minute historical rotation.
            if sport == "nba" and kind == "games":
                utc_day = now.date()
                if ref == utc_day.isoformat() or (now.hour < 9 and ref == (utc_day - timedelta(days=1)).isoformat()):
                    continue
            previous = db.get(SportSnapshot, (sport, kind, ref))
            offseason = {v.strip() for v in os.getenv("SPORTS_OFFSEASON", "").split(",")}
            today_ref = now.astimezone(ZoneInfo("America/Argentina/Buenos_Aires")).date().isoformat()
            period = timedelta(days=7) if sport in offseason else (
                timedelta(minutes=90) if kind == "games" and ref == today_ref and sport != "f1"
                else timedelta(days=1) if kind == "games" and ref != today_ref
                else DONE_TTL[kind]
            )
            if previous and aware(previous.updated_at) + period > now:
                continue
            failure = db.get(SportSnapshot, (sport, "sync_diagnostic", f"{kind}:{ref}"))
            if failure and aware(failure.updated_at) + FAIL_TTL > now:
                continue
            candidates.append((sport, kind, ref, config))
    # Repartir equitativamente los turnos entre deportes de 100 requests/día.
    # Sin esto, los primeros 3 deportes monopolizan todos los cron.
    with session_scope() as db:
        used = {q.sport: q.requests for q in db.scalars(
            select(SportQuota).where(SportQuota.day == utcnow().date())
        )}
    # Los campeonatos con partidos programados en días aislados necesitan
    # varios días. Mantener prioridad de deporte con menor consumo y día más
    # cercano, sin superar la cuota de 20 consultas por disciplina.
    today_ref = now.astimezone(ZoneInfo("America/Argentina/Buenos_Aires")).date().isoformat()
    candidates.sort(key=lambda item: (
        used.get(item[0], 0),
        job_priority(item[1], item[2], today_ref),
        abs((item[3] - now.astimezone(ZoneInfo("America/Argentina/Buenos_Aires")).date()).days)
            if item[1] == "games" else 99,
    ))
    report = {"updated": [], "unavailable": [], "attempts": 0,
              "due": len(candidates), "budget_skipped": 0}
    for sport, kind, ref, config in candidates:
        if report["attempts"] >= max_calls:
            break
        if not (os.getenv(SPORTS[sport][0]) or os.getenv("API_FOOTBALL_KEY")):
            report["unavailable"].append({"sport": sport, "reason": "not configured"})
            continue
        # Protect the last eight Free requests for today's genuine results.
        # No additional API calls are made by website visitors.
        is_today = kind == "games" and ref == today_ref
        if not is_today and sport != "f1" and used.get(sport, 0) >= 12:
            report["budget_skipped"] += 1
            continue
        if not reserve_quota(sport):
            report["budget_skipped"] += 1
            continue
        used[sport] = used.get(sport, 0) + 1
        report["attempts"] += 1
        endpoint = "fights" if sport == "mma" and kind == "games" else (
            "races" if sport == "f1" and kind == "games" else (
            "rankings/drivers" if kind == "drivers" else (
                "rankings/teams" if kind == "constructors" else "games" if kind == "season_games" else kind)))
        if kind == "leagues":
            params = {}
        elif kind == "season_games":
            params={"league":config["league"],"season":config["season"]}
        elif kind == "games":
            params = ({"season": config.year} if sport == "f1"
                      else {"date": ref})
            if sport == "nba":
                params.update({"league": "standard"})
        else:
            params = {"season": config["season"]}
            if kind == "standings":
                params["league"] = config["league"]
        try:
            rows = fetch(sport, endpoint, params)
            if kind in ("games","season_games"):
                normalized = normalize_games(sport, rows)
            elif kind == "leagues":
                normalized = [
                    {"id": row["id"], "name": row.get("name") or "",
                     "country": ((row.get("country") or {}).get("name") if isinstance(row.get("country"), dict) else row.get("country")) or "",
                     "type": row.get("type") or "",
                     "seasons": row.get("seasons") or []}
                    for row in rows if isinstance(row, dict) and isinstance(row.get("id"), int)
                ]
            elif kind == "standings":
                normalized = normalize_standings(rows, sport=sport)
            else:
                normalized = rows[:200]  # F1 pilotos/constructores, registros originales
            if (rows and not normalized) or (kind != "games" and not normalized):
                raise SourceUnavailable("empty or unrecognized non-calendar response")
            stored = persist_snapshot(sport, kind, ref, normalized, len(rows),
                                      config.get("country", "") if isinstance(config, dict) else "")
            if not stored:
                raise SourceUnavailable("empty response would replace verified data")
            if stored:
                logger.info("sport_snapshot_updated sport=%s kind=%s ref=%s rows=%s",
                            sport, kind, ref, len(normalized))
                report["updated"].append({"sport": sport, "kind": kind,
                                          "ref": ref, "rows": len(normalized)})
        except (SourceUnavailable, ValueError, TypeError) as exc:
            reason = exc.code if isinstance(exc, SourceUnavailable) else "invalid_response"
            # Preserve last good snapshot; errors must not erase prior data.
            with session_scope() as db:
                upsert(db, SportSnapshot, {
                    "sport": sport, "dataset": "sync_diagnostic", "ref": f"{kind}:{ref}",
                    "provider": "api_sports", "data": [{"status": "unavailable", "reason": reason}],
                    "source_count": 1, "updated_at": utcnow(),
                    "note": f"Provider unavailable ({reason}); retry after cooldown.",
                })
            logger.warning("sport_snapshot_unavailable sport=%s kind=%s ref=%s reason=%s",
                           sport, kind, ref, reason)
            report["unavailable"].append({"sport": sport, "kind": kind, "ref": ref,
                                          "reason": reason})
    return report

