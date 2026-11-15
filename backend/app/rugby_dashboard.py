"""Snapshot-only rugby overview across competitions and current seasons.

No visitor-side vendor calls. Group verified imported fixtures, live games,
upcoming matches and published standings from a single bounded PostgreSQL read.
Scores never become a standings table and stale status cannot claim LIVE.
"""
from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from .db import session_scope
from .models import SportSnapshot
from .provider import aware

GAME_DATASETS = ("games", "espn_games", "rugbyapi_games", "thesportsdb_games")
TABLE_DATASETS = ("standings", "espn_standings", "rugbyapi_tables")
PRIORITY = {
    "rugbyapi_games": 4, "games": 3, "espn_games": 2, "thesportsdb_games": 1,
}
TABLE_PRIORITY = {"rugbyapi_tables": 3, "standings": 2, "espn_standings": 1}
LIVE_STATUSES = {
    "live", "in progress", "playing", "in play", "1h", "2h",
    "half time", "halftime", "ht", "et", "in", "break",
}
CLOSED_STATUSES = {"postponed", "cancelled", "canceled", "abandoned", "suspended", "pst", "canc"}

# Popular rugby competitions from the curated catalogue. Discovery remains
# extensible to all source-backed slugs with a season snapshot.
FEATURED = (
    "urba", "championship", "premiership", "top-14", "urc",
    "six-nations", "super-rugby", "super-rugby-americas",
    "champions", "test-matches", "mlr", "currie-cup", "npc-nz",
    "challenge-cup", "autumn-series", "pro-d2",
)


def _date(value):
    try:
        dt = datetime.fromisoformat(str(value or "").replace("Z", "+00:00"))
        return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)
    except (ValueError, TypeError):
        return None


def _category(ref, dataset, ids):
    prefix, sep, ending = str(ref).rpartition(":")
    if not sep or not ending.isdigit():
        return None
    if dataset in ("games", "standings"):
        return ids.get(prefix), int(ending)
    return prefix, int(ending)


def _scored(row):
    return isinstance(row.get("home_score"), (int, float)) and not isinstance(row.get("home_score"), bool) and (
        isinstance(row.get("away_score"), (int, float)) and not isinstance(row.get("away_score"), bool)
    )


def _latest_key(row):
    return (bool(row.get("completed")), row.get("_priority", 0), row.get("_updated", ""))


def rugby_dashboard(now=None, load=None, catalog=None):
    """Past 14/future 42 days, plus up to 8 official competition table snippets."""
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("timezone required")
    if load is None:
        with session_scope() as db:
            rows = list(db.scalars(select(SportSnapshot).where(
                SportSnapshot.sport == "rugby",
                SportSnapshot.dataset.in_(GAME_DATASETS + TABLE_DATASETS),
            )))
            # Materialize inside session to avoid detached/expired rows.
            load = [(r.dataset, r.ref, r.data, aware(r.updated_at)) for r in rows]
    from .rugby_api import BY_SLUG, catalog as rugby_catalog
    if catalog is None:
        catalog = rugby_catalog()
    league_ids = {str(c["league_id"]): c["slug"] for c in catalog
                  if isinstance(c, dict) and c.get("league_id") and c.get("slug")}
    # Many competitions are sourced from ESPN without an API-Rugby catalogue.
    # Preserve their human-readable names instead of showing raw slugs.
    league_names = {slug: entry[0] for slug, entry in BY_SLUG.items()}
    league_names.update({c["slug"]: c.get("name") or c["slug"] for c in catalog
                         if isinstance(c, dict) and c.get("slug")})
    earliest, latest = now - timedelta(days=14), now + timedelta(days=42)
    fixtures = {}
    tables = {}
    for dataset, ref, data, updated in load:
        if dataset not in GAME_DATASETS + TABLE_DATASETS or not isinstance(data, list):
            continue
        category = _category(ref, dataset, league_ids)
        if not category:
            continue
        slug, year = category
        if not slug or not now.year - 1 <= year <= now.year + 1:
            continue
        if dataset in TABLE_DATASETS:
            verified = [x for x in data if isinstance(x, dict) and
                        x.get("team") and x.get("rank") is not None and
                        x.get("points") is not None]
            if verified and (slug, year) not in tables or (verified and
                    TABLE_PRIORITY[dataset] > tables[(slug, year)]["_priority"]):
                tables[(slug, year)] = {
                    "competition": slug, "name": league_names.get(slug, slug),
                    "season": year, "rows": verified[:8], "updated_at": updated.isoformat(),
                    "source": dataset, "_priority": TABLE_PRIORITY[dataset],
                }
            continue
        for row in data:
            if not isinstance(row, dict) or not row.get("home") or not row.get("away"):
                continue
            when = _date(row.get("date"))
            if not when or not earliest <= when <= latest:
                continue
            status = str(row.get("status") or "").casefold().strip()
            if status in CLOSED_STATUSES:
                continue
            home, away = str(row["home"]).strip(), str(row["away"]).strip()
            identity = (slug, when.date().isoformat(), home.casefold(), away.casefold())
            completed = bool(row.get("completed")) or status in {
                "ft", "final", "finished", "completed", "full time", "ended", "post",
            }
            # Provider labels are not sufficient: a status many hours old is stale.
            live = (not completed and status in LIVE_STATUSES and
                    -timedelta(minutes=10) <= now - when <= timedelta(hours=3) and
                    now - updated <= timedelta(minutes=15))
            match = {
                "id": str(row.get("id") or "-".join(identity)),
                "competition": slug, "league": league_names.get(slug, slug),
                "date": when.isoformat(), "home": home, "away": away,
                "home_logo": row.get("home_logo"),
                "away_logo": row.get("away_logo"),
                "home_score": row.get("home_score") if _scored(row) and (completed or live) else None,
                "away_score": row.get("away_score") if _scored(row) and (completed or live) else None,
                "completed": completed, "live": live,
                "status": row.get("status") or "Programado",
                "updated_at": updated.isoformat(),
                "_priority": PRIORITY[dataset], "_updated": updated.isoformat(),
            }
            previous = fixtures.get(identity)
            if previous is None or _latest_key(match) > _latest_key(previous):
                fixtures[identity] = match
    events = sorted(fixtures.values(), key=lambda x: x["date"])
    for event in events:
        event.pop("_priority", None)
        event.pop("_updated", None)
    live = [x for x in events if x["live"]]
    upcoming = [x for x in events if not x["completed"] and not x["live"] and
                _date(x["date"]) > now]
    recent = [x for x in reversed(events) if x["completed"]]
    # Prefer current-year standings; preserve current 2025/26 season source if
    # providers did not publish a new table, without relabelling its year.
    table_rows = sorted(tables.values(), key=lambda t: (
        FEATURED.index(t["competition"]) if t["competition"] in FEATURED else 99,
        -t["season"],
    ))
    seen = set()
    selected_tables = []
    for row in table_rows:
        if row["competition"] not in seen:
            seen.add(row["competition"])
            row.pop("_priority", None)
            selected_tables.append(row)
        if len(selected_tables) >= 12:
            break
    return {
        "available": bool(events or selected_tables), "live": live[:80],
        "upcoming": upcoming[:100], "recent": recent[:40],
        "tables": selected_tables, "checked_at": now.isoformat(),
        "source": "PostgreSQL · API-Rugby / ESPN / TheSportsDB / rugbyAPI.com",
        "coverage": {
            "matches": len(events), "with_upcoming": len(upcoming),
            "with_live": len(live), "with_tables": len(selected_tables),
        },
        "missing_credentials": "Confirmar planes y cobertura de API-Rugby/rugbyAPI.com; fuentes alternativas pueden ser parciales",
    }
