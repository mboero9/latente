from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from contextlib import asynccontextmanager
from typing import Literal
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, func, and_, or_, text, case
from .config import settings
from .db import session_scope
from .models import (
    League,
    Fixture,
    FixtureStatistics,
    FixtureDetails,
    Team,
    Standing,
    Scorer,
    Membership,
    SyncJob,
    ApiUsage,
    WorkerState,
    utcnow,
)
from .ingest import LIVE
from .live_window import current_live_window, is_current_live_fixture
from .provider import aware, tomorrow
from .partial_standings import partial_standings
from .competition_rules import rule_for, describe, match_resolution, sport_resolution


@asynccontextmanager
async def lifespan(app):
    from .subscriptions import ensure_subscriber_table
    ensure_subscriber_table()
    if settings.mode == "demo":
        from .demo import seed_demo

        with session_scope() as s:
            seed_demo(s)
    yield


app = FastAPI(
    title="Latente API",
    version="1.0.0",
    # Public, read-only API: do not expose an interactive explorer or schema.
    # Enforce this in the application too, independently of the reverse proxy.
    docs_url=None,
    openapi_url=None,
    redoc_url=None,
    lifespan=lifespan,
)
# Resolve publisher photo metadata on demand with a strict source-host allowlist.
# This is a read-only endpoint, not an image proxy or generic URL fetcher.
from .news_photos import router as news_photos_router
app.include_router(news_photos_router)
from .activity_news import router as activity_news_router
app.include_router(activity_news_router)
from .clima import router as clima_router
app.include_router(clima_router)
from .subscriptions import router as subscription_router
app.include_router(subscription_router)
# Public MCP server for AI assistants: read-only tools over the same data.
from .mcp_server import router as mcp_router
app.include_router(mcp_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys((*settings.origins, "https://latente.ar", "https://www.latente.ar"))),
    allow_methods=["GET", "POST"],
    allow_headers=["Accept", "Content-Type"],
    allow_credentials=False,
)


# Only deterministic, read-only sports responses are shared at the Railway edge.
# Browsers always revalidate, and personal / error / health responses stay uncached.
# The upstream s-maxage allows the existing nginx proxy_cache to actually store
# these responses; a blanket "no-store" previously prevented cache hits.
PUBLIC_API_CACHE_SECONDS = {
    "/api/leagues": 300,
    "/api/status": 30,
    "/api/clima": 300,
    "/api/fixtures": 5,
    "/api/fixtures/focus": 5,
    "/api/live/sports": 15,
    "/api/rugby/nations-championship/featured": 10,
    "/api/rugby/nations-championship/fixtures": 15,
    "/api/rugby/nations-championship/match": 10,
    "/api/rugby/nations-championship/standings": 30,
}


@app.middleware("http")
async def cache_policy(request, call_next):
    response = await call_next(request)
    ttl = (PUBLIC_API_CACHE_SECONDS.get(request.url.path)
           if request.method == "GET" and response.status_code == 200 else None)
    response.headers["Cache-Control"] = (
        f"public, max-age=0, s-maxage={ttl}" if ttl else "no-store"
    )
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.get("/api/history/club-crests")
def historic_club_crests():
    """One safe DB query for the archived clubs, no extra provider quota."""
    from .historic_crests import CLUB_ALIASES, resolve_curated_clubs
    names = sorted({alias.lower() for aliases in CLUB_ALIASES.values()
                    for alias in aliases})
    with session_scope() as s:
        rows = list(s.scalars(select(Team).where(
            Team.source == settings.mode,
            func.lower(Team.name).in_(names),
        ).limit(150)))
        return {"data": resolve_curated_clubs(rows),
                "meta": meta(rows, coverage=bool(rows))}


@app.get("/api/visitor/country")
def visitor_country(request: Request):
    """Country from Cloudflare edge hint only. No visitor IP is persisted."""
    code=(request.headers.get("cf-ipcountry") or "").upper()
    if not (len(code)==2 and code.isalpha() and code not in {"XX","T1"}):
        code=None
    return {"data":{"country":code,"source":"cloudflare" if code else "browser-fallback"},
            "meta":meta([])}


def public(row):
    return {
        c.name: getattr(row, c.name)
        for c in row.__table__.columns
        if c.name != "source"
    }


def meta(rows=(), **extra):
    updated = [aware(r.updated_at) for r in rows if getattr(r, "updated_at", None)]
    return dict(
        mode=settings.mode,
        provider="Demostración" if settings.mode == "demo" else "API-Football",
        fetched_at=utcnow(),
        updated_at=max(updated) if updated else None,
        **extra
    )


def league_or_404(s, league_id):
    league = s.get(League, (settings.mode, league_id))
    if not league or (settings.mode == "api" and not settings.accepts_league(league_id)):
        raise HTTPException(404, "Liga no encontrada")
    return league


def match_payload(s, rows):
    if not rows:
        return []
    team_ids = {i for r in rows for i in (r.home_id, r.away_id)}
    league_ids = {r.league_id for r in rows}
    teams = {
        t.id: public(t)
        for t in s.scalars(
            select(Team).where(Team.source == settings.mode, Team.id.in_(team_ids))
        )
    }
    leagues = {
        l.id: public(l)
        for l in s.scalars(
            select(League).where(
                League.source == settings.mode, League.id.in_(league_ids)
            )
        )
    }
    from .aggregate_scores import aggregate_scores
    from .fixture_venue_corrections import verified_venue_fields
    aggregates = aggregate_scores(s, rows, settings.mode)
    now = utcnow()
    return [
        {
            **public(r),
            **verified_venue_fields(r),
            "aggregate": aggregates.get(r.id),
            "score_provider": "AFA" if isinstance(r.score, dict) and r.score.get("_afa_report") else "ESPN" if isinstance(r.score, dict) and isinstance(r.score.get("_latente_backup"), dict) else "API-Football",
            "home": teams[r.home_id],
            "away": teams[r.away_id],
            "league": leagues[r.league_id],
            "stale": settings.mode == "api"
            and r.status in LIVE
            and not is_current_live_fixture(r, now),
            "resolution": _football_match_resolution(r, leagues[r.league_id]),
        }
        for r in rows
    ]



def _football_match_resolution(fixture, league):
    """Interpretación no destructiva, sin consultas al proveedor."""
    from .brackets import classify_round
    title = str(fixture.round or "").lower()
    if classify_round(fixture.round):
        mode = "knockout"
    elif str(league.get("kind", "")).lower() == "league":
        mode = "league"
    elif "group" in title or "grupo" in title or "league stage" in title:
        mode = "groups"
    else:
        mode = "knockout"  # Unknown cup phases receive no league points.
    return match_resolution(fixture, rule_for("football", mode,
                            season=fixture.season, league_id=fixture.league_id),
                            league_kind=league.get("kind", "League"))


def date_window(day: date, tz: str):
    try:
        zone = ZoneInfo(tz)
    except (ZoneInfoNotFoundError, ValueError):
        raise HTTPException(422, "Zona horaria inválida")
    start = datetime.combine(day, time.min, zone)
    return start.astimezone(timezone.utc), (start + timedelta(days=1)).astimezone(
        timezone.utc
    )


@app.get("/api/competition-rules")
def competition_rule_catalog():
    """Catálogo informativo, sin modificar resultados ni puestos oficiales."""
    from .competition_rules import SPORTS
    return {"data": [{"sport": key, "label": label} for key, (label, *_)
                     in SPORTS.items()], "meta": meta([])}


@app.get("/api/competition-rules/{sport}")
def competition_rule_detail(sport: str,
                            format: str = Query("league", pattern="^(league|groups|knockout)$"),
                            model: str = Query("official", pattern="^(official|unified_3210)$"),
                            season: int | None = Query(None, ge=1900, le=2200),
                            league_id: int | None = Query(None, ge=1)):
    try:
        rule = rule_for(sport, format, model, season, league_id)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    return {"data": describe(rule), "meta": meta([], informational=True,
            not_official_standings=True)}


@app.get("/api/health")
def health():
    with session_scope() as s:
        s.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.get("/api/status")
def status():
    with session_scope() as s:
        state = s.get(WorkerState, settings.mode)
        usage = s.get(ApiUsage, utcnow().date()) if settings.mode == "api" else None
        failures = (
            s.scalar(
                select(func.count()).select_from(SyncJob).where(SyncJob.failures > 0)
            )
            if settings.mode == "api"
            else 0
        )
        success = (
            s.scalar(select(func.max(SyncJob.last_success)))
            if settings.mode == "api"
            else None
        )
        live_job = s.get(SyncJob, "live") if settings.mode == "api" else None
        now = utcnow()
        recent_live = bool(live_job and live_job.last_success and
            (now - aware(live_job.last_success)).total_seconds() <= max(600, settings.live_seconds * 3))
        healthy = bool(
            state
            and (utcnow() - aware(state.heartbeat)).total_seconds()
            < settings.worker_heartbeat_timeout
        )
        fixture_total = s.scalar(
            select(func.count()).select_from(Fixture).where(Fixture.source == settings.mode)
        )
        start, end = date_window(utcnow().astimezone(ZoneInfo("America/Argentina/Buenos_Aires")).date(), "America/Argentina/Buenos_Aires")
        fixture_today = s.scalar(
            select(func.count()).select_from(Fixture).where(
                Fixture.source == settings.mode,
                Fixture.kickoff >= start,
                Fixture.kickoff < end,
            )
        )
        restricted_jobs = s.scalar(
            select(func.count()).select_from(SyncJob).where(
                SyncJob.message.ilike("%plan%")
            )
        ) if settings.mode == "api" else 0
        return {
            "data": {
                "mode": settings.mode,
                "worker_online": healthy,
                "heartbeat": state.heartbeat if state else None,
                "message": (
                    state.message if state else "Esperando primera sincronización"
                ),
                "last_success": success,
                "failed_jobs": failures,
                "requests_today": usage.requests if usage else 0,
                "daily_budget": settings.daily_budget,
                "quota_exhausted": bool(
                    usage
                    and (
                        usage.requests >= settings.daily_budget
                        or usage.provider_remaining == 0
                    )
                ),
                "provider_remaining": usage.provider_remaining if usage else None,
                "quota_reset_at": (
                    tomorrow(now) if usage and
                    (usage.requests >= settings.daily_budget or usage.provider_remaining == 0)
                    else None
                ),
                "live_last_success": live_job.last_success if live_job else None,
                "live_next_run": live_job.next_run if live_job else None,
                "live_data_delayed": bool(settings.mode == "api" and healthy and not recent_live),
                "live_interval_seconds": settings.live_seconds,
                "statistics_interval_seconds": settings.statistics_seconds,
                "display_refresh_seconds": 5,
                "profile": settings.profile,
                "configured": settings.mode == "demo" or bool(settings.api_key),
                "provider_configured": bool(settings.api_key),
                "league_scope": settings.league_scope,
                "leagues_loaded": s.scalar(select(func.count()).select_from(League).where(League.source == settings.mode)),
                "fixtures_loaded": fixture_total,
                "fixtures_today": fixture_today,
                "restricted_jobs": restricted_jobs,
            },
            "meta": meta(),
        }


@app.get("/api/leagues")
def leagues():
    with session_scope() as s:
        q = select(League).where(League.source == settings.mode)
        if settings.mode == "api" and not settings.all_leagues:
            q = q.where(League.id.in_(settings.league_ids))
        rows = list(s.scalars(q))
        order = {id: i for i, id in enumerate(settings.league_ids)}
        rows.sort(key=lambda r: (0 if r.country == "Argentina" else 1, order.get(r.id, 1000), r.country, r.name))
        known = {}
        for league_id, season in s.execute(
            select(Membership.league_id, Membership.season)
            .where(Membership.source == settings.mode)
            .distinct()
        ):
            known.setdefault(league_id, []).append(season)
        return {
            "data": [
                {
                    **public(r),
                    "loaded_seasons": sorted(known.get(r.id, [r.season]), reverse=True),
                }
                for r in rows
            ],
            "meta": meta(rows),
        }


@app.get("/api/fixtures")
def fixtures(
    day: date = Query(alias="date"),
    tz: str = "America/Argentina/Buenos_Aires",
    league_id: int | None = None,
    live: bool = False,
    limit: int = Query(150, ge=1, le=300),
    offset: int = Query(0, ge=0),
):
    start, end = date_window(day, tz)
    with session_scope() as s:
        # El filtro «En vivo» muestra encuentros activos de cualquier zona
        # horaria, aunque su fecha local sea ayer o mañana.
        q = select(Fixture).where(Fixture.source == settings.mode)
        if not live:
            q = q.where(Fixture.kickoff >= start, Fixture.kickoff < end)
        if settings.mode == "api" and not settings.all_leagues:
            q = q.where(Fixture.league_id.in_(settings.league_ids))
        if league_id:
            q = q.where(Fixture.league_id == league_id)
        if live:
            q = q.where(Fixture.status.in_(LIVE), current_live_window())
        total = s.scalar(select(func.count()).select_from(q.subquery()))
        # Rank BEFORE SQL LIMIT/OFFSET; an alphabetical or kickoff-first
        # initial batch could omit Argentina, major Europe and the Americas.
        # This is an editorial schedule order, not an inferred audience metric.
        order={
            # Major senior cups and Argentine Primera precede minor live games.
            128:0,13:1,11:2,130:3,2:4,3:5,5:6,1:7,4:8,9:9,848:10,
            39:10,140:11,135:12,78:13,61:14,71:15,253:16,262:17,
            94:18,88:19,16:20,179:21,144:22,203:23,
            239:24,265:25,268:26,242:27,281:28,250:29,
            129:60,131:61,132:62,133:63,134:64,72:65,45:66,141:67,
        }
        rank=case(order,value=Fixture.league_id,else_=100)
        # Correlated on the indexed league identity; do not promote every
        # Argentine league or a youth competition just because it is live.
        youth_patterns=["%reserve%","%reserva%","%youth%","%juvenil%",
                        "%academy%","%development%","%proyecci%"]
        for age in range(15,24):
            youth_patterns.extend((f"%u{age}%",f"%u-{age}%",f"%u {age}%",
                                   f"%sub{age}%",f"%sub-{age}%",f"%sub {age}%"))
        development=select(League.id).where(
            League.source==Fixture.source, League.id==Fixture.league_id,
            or_(*(func.lower(League.name).like(pattern) for pattern in youth_patterns)),
        ).exists()
        # Rank before pagination: major senior > other live > other senior
        # > reserves/youth, even when a reserve match is in progress.
        major_competitions=Fixture.league_id.in_(
            tuple(league_id for league_id,position in order.items() if position<50))
        priority_bucket=case(
            (development,3),
            (major_competitions,0),
            (Fixture.status.in_(LIVE),1),
            else_=2,
        )
        rows = list(
            s.scalars(q.order_by(priority_bucket,rank,Fixture.kickoff,Fixture.id)
                     .offset(offset).limit(limit))
        )
        return {
            "data": match_payload(s, rows),
            "meta": meta(rows, total=total, offset=offset, limit=limit),
        }


# Más vistos/relevantes editorialmente: el ID lo asigna API-Football.
# El orden del feed se usa solo para recuperar candidatos; la selección final
# considera clubes conocidos, estado y competición desde el frontend.
# Pedido editorial del 22/12/2026: fútbol argentino y europeo, luego
# Sudamérica, selecciones, MLS y el resto (igual que frontend/src/main.tsx).
FOCUS_LEAGUE_ORDER = (
    128, 2, 3, 39, 140, 135, 78, 61, 848, 94, 88, 45,
    130, 129, 131, 132, 133, 134,
    179, 144, 203,
    13, 11, 71, 72, 239, 265, 268, 242, 281, 250,
    1, 9, 4, 34, 32, 5, 10, 6, 29, 30, 31, 33,
    253,
    16, 262,
)


@app.get("/api/fixtures/focus")
def fixture_focus_candidates():
    """Priority leagues from the *entire* live pool, regardless of date/pagination.

    One bounded DB read for each state; no external provider requests.
    Filtering happens before LIMIT, unlike the former global first-300 query.
    """
    now = utcnow()
    # Mantener el fixture de Miami disponible durante demoras del proveedor.
    # Su club no altera el orden permanente de competiciones antes del LIMIT.
    miami_match = (
        select(Team.id)
        .where(
            Team.source == Fixture.source,
            Team.id.in_((Fixture.home_id, Fixture.away_id)),
            func.lower(Team.name).like("inter miami%"),
        )
        .correlate(Fixture)
        .exists()
    )
    # Cuando Boca o River están por jugar o el proveedor mantiene NS tras
    # el inicio, no excluirlos del lote previo al ranking del frontend.
    argentine_marquee = (
        select(Team.id)
        .where(
            Team.source == Fixture.source,
            Team.id.in_((Fixture.home_id, Fixture.away_id)),
            func.lower(Team.name).in_(("boca juniors", "boca", "river plate", "river")),
        )
        .correlate(Fixture)
        .exists()
    )
    argentine_marquee = and_(Fixture.league_id == 128, argentine_marquee)
    argentina_national_match = and_(
        Fixture.source == "api",
        or_(Fixture.home_id == 26, Fixture.away_id == 26),  # API-Football senior men's team
    )
    # El mismo orden de competiciones que En foco se aplica ANTES del LIMIT.
    # Así selecciones o MLS no ocultan fútbol argentino ni las ligas europeas.
    priority = case(
        *((Fixture.league_id == league_id, i)
          for i, league_id in enumerate(FOCUS_LEAGUE_ORDER)),
        else_=len(FOCUS_LEAGUE_ORDER),
    )
    with session_scope() as s:
        base = select(Fixture).where(Fixture.source == settings.mode)
        if settings.mode == "api" and not settings.all_leagues:
            base = base.where(Fixture.league_id.in_(settings.league_ids))
        live_rows = list(s.scalars(
            base.where(Fixture.status.in_(LIVE), current_live_window(now))
                .order_by(priority, Fixture.kickoff.desc(), Fixture.id)
                .limit(160)
        ))
        upcoming_rows = list(s.scalars(
            base.where(
                Fixture.status.in_(("NS", "TBD")),
                # El estado NS puede seguir varios minutos atrasado tras
                # el saque inicial. Conservamos los partidos prioritarios
                # hasta tres horas después para mostrar que faltan datos.
                or_(
                    Fixture.kickoff >= now - timedelta(minutes=5),
                    and_(
                        or_(argentina_national_match, miami_match, argentine_marquee,
                            Fixture.league_id == 5),
                        Fixture.kickoff >= now - timedelta(hours=3),
                    ),
                ),
                Fixture.kickoff <= now + timedelta(hours=36),
            )
            .order_by(priority, Fixture.kickoff, Fixture.id)
            .limit(80)
        ))
        return {
            "data": {
                "live": match_payload(s, live_rows),
                "upcoming": match_payload(s, upcoming_rows),
            },
            "meta": meta(live_rows, coverage=bool(live_rows or upcoming_rows)),
        }


@app.get("/api/history/cup-champions/{league_id}")
def historical_cup_champions(league_id: int):
    from .cup_title_history import CUPS, cup_titles
    if league_id not in CUPS:
        raise HTTPException(404, "Copa sin adaptador de final única verificado")
    with session_scope() as db:
        data = cup_titles(db, league_id) if settings.mode == "api" else []
    return {"data": data, "meta": meta([], source="api_football_persisted_finals")}


@app.get("/api/history/scorer-leagues")
def historical_leagues_with_loaded_scorers():
    from .historical_scorers import available_scorer_leagues
    data=available_scorer_leagues()
    return {"data":data,"meta":meta([],coverage=bool(data),partial=True)}


@app.get("/api/history/scorer-leagues/{league_id}")
def historical_league_loaded_scorers(league_id:int):
    from .historical_scorers import loaded_scorers
    data=loaded_scorers(league_id)
    if data is None:raise HTTPException(404,"Liga no encontrada")
    return {"data":data,"meta":meta([],coverage=bool(data["rows"]),
                                   partial=True)}


@app.get("/api/players/messi/goals")
def messi_goals(season: int = Query(2026, ge=2020, le=2100)):
    """Verified league tally and incomplete event subtotal, served from
    PostgreSQL without provider queries per user or repeated refresh."""
    from .messi_tracker import messi_mls_goals
    with session_scope() as db:
        data = messi_mls_goals(db, settings.mode, season)
        return {"data": data, "meta": meta([],
            coverage=data["official_goals"] is not None,
            provisional=not data["complete"],
        )}


@app.get("/api/fixtures/incidents")
def matchday_incident_summaries(ids: str = Query("", max_length=3600)):
    """Verified scorers and cards for the visible live/finished fixtures.

    The client supplies only fixture IDs already visible on the page. This is
    one bounded PostgreSQL read and never spends API-Football requests per view.
    Missing snapshots are not interpreted as zero goals or zero cards.
    """
    from .live_incidents import compact_live_incidents

    parts = ids.split(",") if ids else []
    if len(parts) > 350 or any(not value.isdecimal() or int(value) <= 0 for value in parts):
        raise HTTPException(422, "Lista de partidos inválida")
    requested = list(dict.fromkeys(int(value) for value in parts))
    if not requested:
        return {"data": [], "meta": meta([], coverage=False)}
    with session_scope() as s:
        query = (
            select(FixtureDetails, Fixture)
            .join(Fixture, (FixtureDetails.source == Fixture.source) &
                  (FixtureDetails.fixture_id == Fixture.id))
            .where(Fixture.source == settings.mode, Fixture.id.in_(requested),
                   Fixture.status.in_(tuple(sorted(set(LIVE) | {"FT", "AET", "PEN"}))))
        )
        if settings.mode == "api" and not settings.all_leagues:
            query = query.where(Fixture.league_id.in_(settings.league_ids))
        pairs = s.execute(query.limit(350)).all()
        result = [{
            "fixture_id": fixture.id,
            "events": compact_live_incidents(snapshot.events),
            "checked_at": snapshot.events_checked_at,
        } for snapshot, fixture in pairs]
        return {"data": result, "meta": meta([snap for snap, _ in pairs],
                                               coverage=bool(result))}


@app.get("/api/fixtures/live/incidents")
def live_incident_summary():
    """Single bounded PostgreSQL read, no vendor API calls per page refresh.

    Events for live matches only. Empty/missing snapshots remain unknown, never
    inferred from the scoreline (which is a separate provider datum).
    """
    from .live_incidents import compact_live_incidents, compact_live_penalties
    with session_scope() as s:
        query = (
            select(FixtureDetails, Fixture)
            .join(Fixture, (FixtureDetails.source == Fixture.source) &
                  (FixtureDetails.fixture_id == Fixture.id))
            .where(Fixture.source == settings.mode, Fixture.status.in_(LIVE),
                   current_live_window())
        )
        if settings.mode == "api" and not settings.all_leagues:
            query = query.where(Fixture.league_id.in_(settings.league_ids))
        pairs = s.execute(query.order_by(Fixture.updated_at.desc()).limit(300)).all()
        result = [{
            "fixture_id": fixture.id,
            "events": compact_live_incidents(snapshot.events),
            "penalties": compact_live_penalties(snapshot.events),
            "checked_at": snapshot.events_checked_at,
        } for snapshot, fixture in pairs]
        return {"data": result, "meta": meta([snap for snap, _ in pairs],
                                               coverage=bool(result))}


@app.get("/api/fixtures/live/form")
def live_match_recent_form():
    """Real five-match club form for all current live fixtures, one database batch."""
    from .live_form import live_form_summaries
    with session_scope() as s:
        result = live_form_summaries(s, settings.mode)
        return {"data": result, "meta": meta([], coverage=bool(result),
                                               basis="last_five_finished_games")}


@app.get("/api/leagues/{league_id}/bracket")
def league_bracket(league_id: int, season: int | None = None, edition: str = "clausura"):
    """Bracket de encuentros realmente importados, no un fixture inventado."""
    from .brackets import bracket_rows, filter_argentina_edition
    if league_id == 128 and edition not in {"clausura", "apertura"}:
        raise HTTPException(422, "Edición desconocida")
    with session_scope() as db:
        league = league_or_404(db, league_id)
        year = season or league.season
        fixtures = list(db.scalars(select(Fixture).where(
            Fixture.source == settings.mode,
            Fixture.league_id == league_id,
            Fixture.season == year,
        ).order_by(Fixture.kickoff, Fixture.id)))
        matches = match_payload(db, fixtures)
        if league_id == 128 and year == 2026:
            matches = filter_argentina_edition(matches, edition)
        stages = bracket_rows(matches)
        return {
            "data": {"stages": stages, "season": year, "league": league.name,
                     "edition": edition if league_id == 128 and year == 2026 else None},
            "meta": meta(fixtures, coverage=bool(stages),
                         verified_matches=sum(len(x["matches"]) for x in stages),
                         note="Conexiones verificadas por clubes presentes en rondas consecutivas; sin sorteos futuros inventados"),
        }


@app.get("/api/leagues/{league_id}/recent")
def league_recent(league_id: int, season: int | None = None):
    """Últimos partidos terminados y próximos encuentros de la temporada almacenada."""
    with session_scope() as s:
        league = league_or_404(s, league_id)
        year = season or league.season
        base = (Fixture.source == settings.mode, Fixture.league_id == league_id,
                Fixture.season == year)
        done = list(s.scalars(select(Fixture).where(
            *base, Fixture.status.in_(["FT", "AET", "PEN"]),
        ).order_by(Fixture.kickoff.desc(), Fixture.id.desc()).limit(12)))
        upcoming = list(s.scalars(select(Fixture).where(
            *base, Fixture.kickoff >= utcnow(),
            Fixture.status.in_(["NS", "TBD"]),
        ).order_by(Fixture.kickoff, Fixture.id).limit(12)))
        return {"data": {
            "recent": match_payload(s, done),
            "upcoming": match_payload(s, upcoming),
        }, "meta": meta(done + upcoming, season=year)}


@app.get("/api/fixtures/{fixture_id}/highlights")
def match_youtube_highlights(fixture_id: int):
    """Embedded summaries only for finished fixtures with verified RSS match."""
    from .youtube_highlights import saved_highlight, FINISHED
    with session_scope() as db:
        fixture=db.get(Fixture,(settings.mode,fixture_id))
        if fixture is None:
            raise HTTPException(404,"Partido no encontrado")
        league_or_404(db,fixture.league_id)
        video=saved_highlight(db,fixture_id) if fixture.status in FINISHED else None
        return {"data":video,"meta":meta([],coverage=bool(video),
                source="youtube_official_channel_rss")}


@app.get("/api/fixtures/{fixture_id}")
def fixture(fixture_id: int):
    with session_scope() as s:
        row = s.get(Fixture, (settings.mode, fixture_id))
        if not row:
            raise HTTPException(404, "Partido no encontrado")
        league_or_404(s, row.league_id)
        return {"data": match_payload(s, [row])[0], "meta": meta([row])}


@app.get("/api/odds/live", include_in_schema=False)
@app.get("/api/fixtures/{fixture_id}/odds", include_in_schema=False)
def retired_odds():
    """Retired for all visitors, including clients with an older frontend."""
    raise HTTPException(410, "Recurso retirado")


@app.get("/api/fixtures/{fixture_id}/details")
def fixture_details(fixture_id: int):
    """Lectura exclusiva de PostgreSQL: abrir la ficha no gasta cuota."""
    with session_scope() as s:
        fixture = s.get(Fixture, (settings.mode, fixture_id))
        if not fixture:
            raise HTTPException(404, "Partido no encontrado")
        league_or_404(s, fixture.league_id)
        snapshot = s.get(FixtureDetails, (settings.mode, fixture_id))
        players = snapshot.player_ratings if snapshot else []
        # "Mejor calificado" solo con valor comunicado por proveedor;
        # nunca confundirlo con un premio MVP oficialmente adjudicado.
        best = max(players, key=lambda x: x.get("rating", 0)) if players else None
        return {
            "data": {
                "events": snapshot.events if snapshot else [],
                "lineups": snapshot.lineups if snapshot else [],
                "best_rated_player": best,
            },
            "meta": meta([snapshot] if snapshot else [], available=bool(snapshot), source="provider_cache"),
        }


@app.get("/api/fixtures/{fixture_id}/statistics")
def fixture_statistics(fixture_id: int):
    with session_scope() as s:
        fixture = s.get(Fixture, (settings.mode, fixture_id))
        if not fixture:
            raise HTTPException(404, "Partido no encontrado")
        league = league_or_404(s, fixture.league_id)
        snapshot = s.get(FixtureStatistics, (settings.mode, fixture_id))
        coverage = (league.coverage.get("fixtures") or {}).get("statistics_fixtures")
        teams = {t.id: public(t) for t in s.scalars(select(Team).where(
            Team.source == settings.mode, Team.id.in_([fixture.home_id, fixture.away_id])
        ))}
        data = [{"team": teams[r["team_id"]], "statistics": r["statistics"]}
                for r in (snapshot.data if snapshot else []) if r["team_id"] in teams]
        stale = bool(snapshot and fixture.status in LIVE and
                     (utcnow() - aware(snapshot.updated_at)).total_seconds() > max(120, settings.statistics_seconds * 2))
        return {"data": data, "meta": meta([snapshot] if snapshot else [], coverage=coverage, stale=stale)}


@app.get("/api/coverage")
def audit_coverage(country: str = Query("Argentina", max_length=60),
                   limit: int = Query(150, ge=1, le=250)):
    """Auditoría agregada: diferencia catálogo de datos realmente importados."""
    with session_scope() as db:
        query = select(League).where(League.source == settings.mode)
        if country:
            query = query.where(League.country.ilike(country))
        leagues = list(db.scalars(query.order_by(League.name).limit(limit)))
        ids = [l.id for l in leagues]
        if not ids:
            return {"data": [], "meta": meta([], scope=country)}
        def counts(model):
            return {(lid, year): count for lid, year, count in db.execute(
                select(model.league_id, model.season, func.count()).where(
                    model.source == settings.mode, model.league_id.in_(ids),
                ).group_by(model.league_id, model.season)
            )}
        matches = counts(Fixture)
        standings = counts(Standing)
        scorers = counts(Scorer)
        memberships = counts(Membership)
        rows = []
        for l in leagues:
            for year in sorted(set(l.seasons or [l.season]), reverse=True):
                key = (l.id, year)
                row = {"league_id": l.id, "league": l.name, "country": l.country,
                       "season": year, "fixtures": matches.get(key, 0),
                       "standings_rows": standings.get(key, 0),
                       "scorers_rows": scorers.get(key, 0),
                       "teams_rows": memberships.get(key, 0)}
                row["missing"] = [name for name, count in (
                    ("fixtures", row["fixtures"]),
                    ("standings", row["standings_rows"]),
                    ("scorers", row["scorers_rows"]),
                    ("teams", row["teams_rows"]),
                ) if not count]
                rows.append(row)
        return {"data": rows, "meta": meta([], scope=country,
            note="Cobertura real importada; cero no significa que el proveedor no cubra ese dato.")}


@app.get("/api/combat/joshua-fury")
async def joshua_fury_status():
    from .joshua_fury import scoreboard
    data = await scoreboard()
    return {"data": data, "meta": {
        **meta([], source="joshua_fury_cardiff"),
        "provider": "Netflix Tudum / CBS Sports / MMA Fighting / The Guardian",
        "updated_at": data.get("checked_at"),
    }}


@app.get("/api/combat/featured")
def featured_combat_status():
    from .featured_ufc import featured_ufc
    return {"data": featured_ufc(), "meta": meta([], source="espn_ufc_featured_status")}


@app.get("/api/combat/overview")
def combat_overview(discipline: str = Query("mma", max_length=12),
                    weight: str = Query("heavyweight", max_length=32)):
    """UFC/WBC dated weight rankings and cached upcoming fight announcements.

    No live false positives and no vendor calls for boxing; UFC calendar is
    fetched at most once per worker per hour.
    """
    from .combat_sports import overview
    try:
        data = overview(discipline, weight)
    except ValueError:
        raise HTTPException(status_code=422, detail="Disciplina o peso no disponible")
    return {"data": data, "meta": meta([], source="official_rankings_snapshot_espn_calendar")}


@app.get("/api/sports/status")
def sports_status():
    from .other_sports import status
    return {"data": status(), "meta": meta([])}


@app.get("/api/sports/{sport}/datasets")
def sport_datasets(sport: str):
    """Lista las temporadas/días disponibles sin consultar al proveedor."""
    from .other_sports import SPORTS
    from .models import SportSnapshot
    if sport not in SPORTS:
        raise HTTPException(404, "Deporte no disponible")
    with session_scope() as s:
        rows = list(s.scalars(select(SportSnapshot).where(
            SportSnapshot.sport == sport
        ).order_by(SportSnapshot.updated_at.desc()).limit(120)))
        return {"data": [{
            "kind": row.dataset, "ref": row.ref, "updated_at": row.updated_at,
            "count": row.source_count, "note": row.note,
        } for row in rows], "meta": meta(rows)}


@app.get("/api/sports/{sport}/competitions")
def sport_country_competitions(sport: str):
    """Country navigation from the persisted API catalogue and federation pages.

    No third-party calls on a visitor request. A catalogue listing is not
    evidence that the subscription includes game scores or standings.
    """
    from .other_sports import SPORTS
    from .models import SportSnapshot
    from .sport_competitions import ARGENTINE_LEAGUES, build_competitions
    if sport not in SPORTS:
        raise HTTPException(404, "Deporte no disponible")
    if sport not in ARGENTINE_LEAGUES:
        return {"data": [], "meta": meta([], coverage=False)}
    with session_scope() as s:
        catalog = s.get(SportSnapshot, (sport, "leagues", "catalog"))
        # Only a few recent snapshots for badges, no invented coverage.
        recent = list(s.scalars(select(SportSnapshot).where(
            SportSnapshot.sport == sport,
            SportSnapshot.dataset.in_(("games", "season_games", "standings")),
        ).order_by(SportSnapshot.updated_at.desc()).limit(550)))
        matches = [game for snap in recent if snap.dataset in ("games","season_games")
                   for game in (snap.data or []) if isinstance(game, dict)]
        standings_refs = [snap.ref for snap in recent
                          if snap.dataset == "standings" and snap.source_count > 0]
        items = build_competitions(
            sport, (catalog.data if catalog else []) or [],
            matches, standings_refs,
        )
        return {"data": items, "meta": meta(
            ([catalog] if catalog else []) + recent, coverage=bool(catalog),
            note="Las ligas oficiales pueden no tener datos automáticos en API-Sports",
        )}


@app.get("/api/sports/{sport}/league")
def sport_verified_league(sport:str,league_id:int=Query(...,gt=0),
                          season:int=Query(...,ge=2000,le=2100)):
    """True per-league season data, no calls to providers from page views."""
    from .sport_league_records import SPORTS,league_records
    if sport not in SPORTS:
        raise HTTPException(404,"Deporte no disponible")
    with session_scope() as db:
        data=league_records(db,sport,league_id,season)
        return {"data":data,"meta":meta([],source="postgresql_api_sports",
            coverage=data["data_available"],partial=True)}


@app.get("/api/rugby/dashboard")
def rugby_dashboard_summary():
    """Snapshot-only near-future rugby across competitions, without provider calls."""
    from .rugby_dashboard import rugby_dashboard
    data = rugby_dashboard()
    return {"data": data, "meta": meta([], coverage=data["available"],
                                       source="rugby_postgresql_aggregated")}


@app.get("/api/rugby/nations-championship/{section}")
def rugby_nations_championship(
    section: Literal["featured", "fixtures", "standings", "match"],
    match_id: str | None = Query(None, max_length=36),
):
    from .nations_championship import nations_championship

    data = nations_championship(section, match_id) if settings.mode == "api" else {"available": False}
    return {"data": data, "meta": {**meta([], coverage=data["available"]), "provider": "World Rugby"}}


@app.get("/api/sports/{sport}/overview")
def sport_overview(sport: str):
    """Calendario de 15 días desde PostgreSQL, sin consultas por visitante."""
    from .other_sports import SPORTS
    from .models import SportSnapshot
    from datetime import timedelta
    from zoneinfo import ZoneInfo
    if sport not in SPORTS:
        raise HTTPException(404, "Deporte no disponible")
    today = utcnow().astimezone(ZoneInfo("America/Argentina/Buenos_Aires")).date()
    from_date = (today - timedelta(days=7)).isoformat()
    # Include four weeks of real upcoming games, not just the next seven days.
    to_date = (today + timedelta(days=28)).isoformat()
    with session_scope() as s:
        records = list(s.scalars(select(SportSnapshot).where(
            SportSnapshot.sport == sport,
            SportSnapshot.dataset == "games",
            SportSnapshot.ref >= from_date,
            SportSnapshot.ref <= to_date,
        ).order_by(SportSnapshot.ref)))
        # En F1 el calendario del año se consulta de una sola vez.
        if sport == "f1":
            records = list(s.scalars(select(SportSnapshot).where(
                SportSnapshot.sport == sport,
                SportSnapshot.dataset == "games",
                SportSnapshot.ref.like(f"{today.year}%"),
            ).order_by(SportSnapshot.ref)))
        matches = []
        seen = set()
        for record in records:
            for item in record.data or []:
                if not isinstance(item, dict):
                    continue
                match_id = item.get("id")
                identity = match_id if match_id is not None else (record.ref, item.get("home"), item.get("away"))
                if identity in seen:
                    continue
                seen.add(identity)
                matches.append({**item, "queried_date": record.ref})
        return {"data": {
            "matches": matches,
            "dates_checked": [r.ref for r in records],
            "snapshot_count": len(records),
            "period": {"from": from_date, "to": to_date},
        }, "meta": meta(records, coverage=bool(records))}


@app.get("/api/sports/{sport}/analytics")
def sport_analytics(sport: str, league_id: str | None = Query(None, max_length=40)):
    from .other_sports import SPORTS
    from .models import SportSnapshot
    from .sports_metrics import compute_rates
    if sport not in SPORTS:
        raise HTTPException(404, "Deporte no disponible")
    with session_scope() as s:
        snapshots = list(s.scalars(select(SportSnapshot).where(
            SportSnapshot.sport == sport, SportSnapshot.dataset == "games"
        ).order_by(SportSnapshot.updated_at.desc()).limit(10)))
        games = {}
        for snap in snapshots:
            for game in snap.data:
                if isinstance(game, dict) and game.get("id") is not None:
                    games[str(game["id"])] = game
        data = compute_rates(games.values(), sport, league_id)
        data["snapshots_used"] = len(snapshots)
        return {"data": data, "meta": meta(snapshots, coverage=bool(snapshots),
                                           provisional=True)}


@app.get("/api/sports/{sport}/dataset")
def sport_dataset(sport: str, kind: str = Query(..., pattern="^(games|standings|drivers|leagues)$"),
                  ref: str = Query(..., max_length=90)):
    """El cliente lee SOLO PostgreSQL, no consume cuota de API-Sports."""
    from .other_sports import SPORTS
    from .models import SportSnapshot
    if sport not in SPORTS:
        raise HTTPException(404, "Deporte no disponible")
    with session_scope() as s:
        row = s.get(SportSnapshot, (sport, kind, ref))
        if not row:
            return {"data": [], "meta": meta([], coverage=False,
                note="Importación pendiente o endpoint no cubierto")}
        return {"data": row.data, "meta": meta([row], coverage=True,
            count=row.source_count, source="api_sports_snapshot",
            note=row.note, ref=ref)}


@app.get("/api/sports/{sport}/games")
def sport_games(sport: str, date: str = Query(..., pattern=r"^\d{4}-\d{2}-\d{2}$")):
    from .other_sports import SPORTS, games
    if sport not in SPORTS:
        raise HTTPException(404, "Deporte no disponible")
    try:
        return {"data": games(sport, date), "meta": meta([])}
    except ValueError:
        raise HTTPException(422, "Fecha inválida")


@app.get("/api/leagues/{league_id}/history/stats")
def league_imported_history_stats(league_id: int):
    """Bounded source-backed multi-season records, explicitly not all-time."""
    from .league_history_stats import imported_history
    with session_scope() as db:
        league_or_404(db, league_id)
        stats = imported_history(db, league_id, settings.mode)
        return {"data": stats, "meta": meta([], archived=True, partial=True,
                source="latente_postgresql_imports")}


@app.get("/api/leagues/{league_id}/history")
def league_history(league_id: int):
    """Resumen histórico solo a partir de temporadas verificadas en DB."""
    with session_scope() as s:
        league = league_or_404(s, league_id)
        years = list(sorted(set(league.seasons or [league.season]), reverse=True))
        history = []
        for year in years:
            fixtures = list(s.scalars(select(Fixture).where(
                Fixture.source == settings.mode,
                Fixture.league_id == league_id,
                Fixture.season == year,
                Fixture.status.in_(["FT", "AET", "PEN"]),
            )))
            official = s.scalar(select(Standing).where(
                Standing.source == settings.mode,
                Standing.league_id == league_id,
                Standing.season == year,
                Standing.rank == 1,
            ).order_by(Standing.group))
            top = s.scalar(select(Scorer).where(
                Scorer.source == settings.mode, Scorer.league_id == league_id,
                Scorer.season == year,
            ).order_by(Scorer.rank))
            official_team = s.get(Team, (settings.mode, official.team_id)) if official else None
            top_team = s.get(Team, (settings.mode, top.team_id)) if top else None
            if not fixtures and not official and not top:
                continue
            history.append({
                "season": year, "matches_loaded": len(fixtures),
                "official_leader": {"team": public(official_team), "group": official.group} if official_team else None,
                "leading_scorer": {"name": top.name, "goals": top.goals, "team": public(top_team)} if top and top_team else None,
                "complete": bool(official and top and fixtures),
            })
        return {"data": history, "meta": meta([], archived=True, seasons_known=len(years))}


@app.get("/api/leagues/{league_id}/standings")
def standings(league_id: int, season: int | None = Query(None, ge=1900, le=2200)):
    with session_scope() as s:
        league = league_or_404(s, league_id)
        rows = list(
            s.scalars(
                select(Standing)
                .where(
                    Standing.source == settings.mode,
                    Standing.league_id == league_id,
                    Standing.season == (season or league.season),
                )
                .order_by(Standing.group, Standing.rank)
            )
        )
        if not rows and league.kind.lower() == "league":
            # Los datos pueden incluir solo una parte de las fechas.
            # Nunca representar este cálculo como una clasificación oficial.
            finals = list(s.scalars(
                select(Fixture).where(
                    Fixture.source == settings.mode,
                    Fixture.league_id == league_id,
                    Fixture.season == (season or league.season),
                    Fixture.status == "FT",
                )
            ))
            ids = {team_id for f in finals for team_id in (f.home_id, f.away_id)}
            partial_teams = {
                t.id: public(t) for t in s.scalars(
                    select(Team).where(Team.source == settings.mode, Team.id.in_(ids))
                )
            } if ids else {}
            provisional, matches_used = partial_standings(finals, partial_teams)
            if provisional:
                return {
                    "data": provisional,
                    "meta": meta(finals, coverage=False, provisional=True, matches_used=matches_used),
                }
        teams = {
            t.id: public(t)
            for t in s.scalars(
                select(Team).where(
                    Team.source == settings.mode, Team.id.in_([r.team_id for r in rows])
                )
            )
        }
        # One lightweight SQL aggregate: show an explicit warning when a
        # recently finalized result reached Latente after the standings.
        # Provider rankings can lag even if /standings returns HTTP 200.
        latest_table = max((aware(r.updated_at) for r in rows), default=None)
        recent_final = s.scalar(select(func.max(Fixture.updated_at)).where(
            Fixture.source == settings.mode,
            Fixture.league_id == league_id,
            Fixture.season == (season or league.season),
            Fixture.status == "FT",
            Fixture.kickoff >= utcnow() - timedelta(hours=18),
            Fixture.kickoff <= utcnow(),
        ))
        pending = bool(rows and recent_final and latest_table
                       and aware(recent_final) > latest_table)
        return {
            "data": [{**public(r), "team": teams[r.team_id]} for r in rows],
            "meta": meta(rows, coverage=league.coverage.get("standings"),
                         provisional=False, recent_results_pending=pending),
        }


@app.get("/api/leagues/128/promedios")
def argentina_promedios_2026(season: int = Query(2026, ge=2026, le=2026)):
    """Promedio propio 2024-26 calculado con fixtures YA en PostgreSQL.

    La referencia de la LPF no se consulta por visitante: únicamente se
    compara con una captura verificada previamente importada como snapshot.
    Los descensos y desempates NO se infieren del puntaje disponible.
    """
    from .promedios import BASE_YEARS, LEAGUE_ID, compute_promedios
    from .models import SportSnapshot
    with session_scope() as s:
        league_or_404(s, LEAGUE_ID)
        fixtures = list(s.scalars(select(Fixture).where(
            Fixture.source == settings.mode,
            Fixture.league_id == LEAGUE_ID,
            Fixture.season.in_(BASE_YEARS),
        ).order_by(Fixture.season, Fixture.kickoff, Fixture.id)))
        current = set(s.scalars(select(Membership.team_id).where(
            Membership.source == settings.mode,
            Membership.league_id == LEAGUE_ID,
            Membership.season == season,
        )))
        if not current:
            current = {team_id for match in fixtures if match.season == season
                       for team_id in (match.home_id, match.away_id)}
        teams = {row.id: public(row) for row in s.scalars(select(Team).where(
            Team.source == settings.mode,
            Team.id.in_(current),
        ))} if current else {}
        official = s.get(SportSnapshot, ("football", "promedios_ref", str(season)))
        reference = official.data if official and official.provider == "lpf_official" else []
        result = compute_promedios(fixtures, teams, teams.keys(), reference)
        return {
            "data": result,
            "meta": meta(fixtures, provisional=True,
                         matches_used=result["matches_used"],
                         coverage=bool(result["rows"]),
                         official_reference_updated_at=official.updated_at if official else None,
                         official_reference_source="Liga Profesional" if reference else None),
        }


@app.get("/api/leagues/{league_id}/points-average")
def lower_league_points_average(league_id: int, season: int | None = Query(None, ge=1900, le=2100)):
    """Season-scoped PTS / PJ, not an AFA relegation-average ranking.

    Read persisted standings only, one group at a time; no API provider
    calls per visitor. For men's Primera D the last edition was 2023.
    """
    from .lower_division_averages import lower_division_key, performance_average
    with session_scope() as s:
        league = league_or_404(s, league_id)
        code = lower_division_key(league.name, league.country)
        if code is None:
            raise HTTPException(404, "Promedios estadísticos no disponibles para esta competición")
        year = season if season is not None else (2023 if code == "d" else league.season)
        records = [] if code == "d" and year > 2023 else list(s.scalars(
            select(Standing).where(
                Standing.source == settings.mode,
                Standing.league_id == league_id,
                Standing.season == year,
            ).order_by(Standing.group, Standing.rank, Standing.team_id)
        ))
        ids = {row.team_id for row in records}
        team_map = {team.id: public(team) for team in s.scalars(
            select(Team).where(Team.source == settings.mode, Team.id.in_(ids))
        )} if ids else {}
        data = performance_average(records, team_map, code, year)
        return {"data": data,
                "meta": meta(records, provisional=True, coverage=bool(data["groups"]),
                             note=data["note"], season=year)}


@app.get("/api/leagues/{league_id}/analytics")
def league_analytics(league_id: int, season: int | None = Query(None, ge=1900, le=2200)):
    """Métricas derivadas reproducibles de partidos realmente importados."""
    from .analytics import summarize
    with session_scope() as s:
        league = league_or_404(s, league_id)
        year = season or league.season
        fixtures = list(s.scalars(select(Fixture).where(
            Fixture.source == settings.mode,
            Fixture.league_id == league_id, Fixture.season == year,
        )))
        standings_rows = list(s.scalars(select(Standing).where(
            Standing.source == settings.mode, Standing.league_id == league_id,
            Standing.season == year,
        )))
        scoring_rows = list(s.scalars(select(Scorer).where(
            Scorer.source == settings.mode, Scorer.league_id == league_id,
            Scorer.season == year,
        )))
        tids = {t for f in fixtures for t in (f.home_id, f.away_id)}
        names = {t.id: t.name for t in s.scalars(select(Team).where(
            Team.source == settings.mode, Team.id.in_(tids),
        ))} if tids else {}
        data = summarize(fixtures, names, standings_rows, scoring_rows, season=year)
        return {"data": data, "meta": meta(fixtures, partial=not (
            data["official_standings_loaded"] and data["official_scorers_loaded"]))}


@app.get("/api/leagues/{league_id}/analytics/history")
def league_analytics_history(league_id: int):
    """Serie por año importado. No implica historia deportiva exhaustiva."""
    from .analytics import summarize
    with session_scope() as s:
        league = league_or_404(s, league_id)
        years = list(dict.fromkeys(sorted(league.seasons or [league.season], reverse=True)))
        output = []
        for year in years:
            fixtures = list(s.scalars(select(Fixture).where(
                Fixture.source == settings.mode, Fixture.league_id == league_id,
                Fixture.season == year,
            )))
            score_count = s.scalar(select(func.count()).select_from(Scorer).where(
                Scorer.source == settings.mode, Scorer.league_id == league_id,
                Scorer.season == year,
            )) or 0
            output.append({
                "season": year,
                "final_matches_loaded": sum(1 for f in fixtures
                    if f.status in {"FT", "AET", "PEN"} and f.home_goals is not None
                    and f.away_goals is not None),
                "official_scorer_records": score_count,
                "champion": None,
                "complete": False,
            })
        return {"data": {
            "seasons": output, "scope": "solo datos importados",
            "champions_note": "Los campeones históricos necesitan una fuente oficial; no se infieren del ranking."
        }, "meta": meta([])}


@app.get("/api/leagues/{league_id}/scorers")
def scorers(league_id: int, season: int | None = Query(None, ge=1900, le=2200)):
    with session_scope() as s:
        league = league_or_404(s, league_id)
        rows = list(
            s.scalars(
                select(Scorer)
                .where(
                    Scorer.source == settings.mode,
                    Scorer.league_id == league_id,
                    Scorer.season == (season or league.season),
                )
                .order_by(Scorer.rank, Scorer.player_id)
            )
        )
        if rows and settings.mode == "api":
            from .ranking_quality import scorer_ranking_issue
            finished = s.scalar(select(func.count()).select_from(Fixture).where(
                Fixture.source == settings.mode,
                Fixture.league_id == league_id,
                Fixture.season == (season or league.season),
                Fixture.status.in_(("FT", "AET", "PEN", "AWD", "WO")),
            )) or 0
            issue = scorer_ranking_issue(rows, finished)
            if issue:
                # Never label corrupted / provider-truncated data as official.
                return {"data": [], "meta": meta(rows, coverage=False,
                    provisional=False, quality_issue=issue)}
        if not rows and settings.mode == "api":
            from .scorer_fallback import partial_scorers
            provisional, checked = partial_scorers(
                s, settings.mode, league_id, (season or league.season), public
            )
            if provisional:
                if league_id==253 and (season or league.season)==2026:
                    from .messi_tracker import is_messi, messi_mls_goals
                    tally=messi_mls_goals(s,settings.mode,2026)
                    corrected=False
                    for scorer in provisional:
                        if is_messi(scorer["name"]) and tally["best_known_goals"] is not None:
                            corrected=scorer["goals"]<tally["best_known_goals"]
                            scorer["goals"]=max(scorer["goals"],tally["best_known_goals"])
                            scorer["reported_adjustment"]=corrected
                    if corrected:
                        provisional.sort(key=lambda r:-r["goals"])
                        for rank,scorer in enumerate(provisional,1):
                            scorer["rank"]=rank
                return {
                    "data": provisional,
                    "meta": meta([], coverage=False, provisional=True, matches_used=checked),
                }
        teams = {
            t.id: public(t)
            for t in s.scalars(
                select(Team).where(
                    Team.source == settings.mode, Team.id.in_([r.team_id for r in rows])
                )
            )
        }
        payload=[{**public(r),"team":teams[r.team_id]} for r in rows]
        adjusted=False
        if league_id==253 and (season or league.season)==2026:
            from .messi_tracker import is_messi, messi_mls_goals
            tally=messi_mls_goals(s,settings.mode,2026)
            for scorer in payload:
                if is_messi(scorer["name"]) and tally["best_known_goals"] is not None:
                    adjusted=scorer["goals"]<tally["best_known_goals"]
                    scorer["goals"]=max(scorer["goals"],tally["best_known_goals"])
                    scorer["reported_adjustment"]=adjusted
                    scorer["reported_source"]=tally["reported_source"] if adjusted else None
            if adjusted:
                payload.sort(key=lambda r:(-r["goals"],r["name"]))
                for rank,scorer in enumerate(payload,1):
                    scorer["rank"]=rank
        return {
            "data":payload,
            "meta":meta(rows,coverage=league.coverage.get("top_scorers"),
                        provisional=adjusted,
                        reported_adjustment="Messi 25 goles MLS 2026 al 17/10, según recuento verificado; aún puede faltar la actualización del proveedor" if adjusted else None),
        }



@app.get("/api/leagues/{league_id}/assists")
def top_assists(league_id: int, season: int | None = Query(None, ge=1900, le=2200)):
    """Top assistants stored from API-Football /players/topassists, not guessed."""
    from .models import SportSnapshot
    with session_scope() as s:
        league = league_or_404(s, league_id)
        year = season or league.season
        row = s.get(SportSnapshot, ("football", "assists", f"{league_id}:{year}"))
        return {"data": row.data if row else [], "meta": meta(
            [row] if row else [], coverage=bool(row), provisional=False,
            note="API-Football topassists, según cobertura de liga y temporada"
        )}


@app.get("/api/teams")
def teams(
    league_id: int,
    season: int | None = Query(None, ge=1900, le=2200),
    q: str = Query("", max_length=80),
):
    with session_scope() as s:
        league = league_or_404(s, league_id)
        query = (
            select(Team)
            .join(
                Membership,
                (Membership.source == Team.source) & (Membership.team_id == Team.id),
            )
            .where(
                Team.source == settings.mode,
                Membership.league_id == league_id,
                Membership.season == (season or league.season),
            )
        )
        if q:
            query = query.where(Team.name.icontains(q, autoescape=True))
        rows = list(s.scalars(query.order_by(Team.name)))
        return {"data": [public(r) for r in rows], "meta": meta()}


@app.get("/api/teams/{team_id}")
def team_detail(team_id: int):
    with session_scope() as s:
        row = s.get(Team, (settings.mode, team_id))
        if not row:
            raise HTTPException(404, "Equipo no encontrado")
        q = select(Fixture).where(
            Fixture.source == settings.mode,
            or_(Fixture.home_id == team_id, Fixture.away_id == team_id),
        )
        if settings.mode == "api" and not settings.all_leagues:
            q = q.where(Fixture.league_id.in_(settings.league_ids))
        recent = list(
            s.scalars(
                q.where(Fixture.kickoff < utcnow())
                .order_by(Fixture.kickoff.desc())
                .limit(8)
            )
        )
        upcoming = list(
            s.scalars(
                q.where(Fixture.kickoff >= utcnow()).order_by(Fixture.kickoff).limit(8)
            )
        )
        comps = s.execute(
            select(Membership.league_id, Membership.season).where(
                Membership.source == settings.mode, Membership.team_id == team_id
            )
        ).all()
        return {
            "data": {
                **public(row),
                "recent": match_payload(s, recent),
                "upcoming": match_payload(s, upcoming),
                "competitions": [{"league_id": l, "season": y} for l, y in comps],
            },
            "meta": meta(),
        }


@app.get("/api/f1/driver-media")
def f1_driver_media_archive(season: int | None = Query(None, ge=1950, le=2100)):
    """Real driver portraits independent of championship standings availability."""
    from .f1_history import f1_driver_gallery
    return {"data":f1_driver_gallery(season),
            "meta":meta([],source="openf1_verified_media")}


@app.get("/api/f1/mexico-qualifying")
def f1_mexico_qualifying_endpoint():
    """Metered, provider-verified Mexico Q1/Q2/Q3 order for the home board."""
    from .f1_mexico_qualifying import mexico_qualifying
    return {"data": mexico_qualifying(),
            "meta": meta([], source="f1_mexico_api_sports_qualifying")}


@app.get("/api/f1/live-timing")
def f1_live_timing_endpoint():
    """Cached provider-confirmed F1 session order and optional detailed timing."""
    from .f1_live_timing import f1_live_timing
    from .f1_session_schedule import austin_weekend
    from .f1_completed_results import completed_f1_results
    from .f1_espn import espn_f1_timing
    from .f1_espn_timing import needs_timing_fallback, choose_timing_feed
    from .f1_race_grid import current_race_grid
    from .f1_official_race_schedule import official_race_window
    from .f1_official_austin import austin_qualifying_snapshot
    # API-Sports schedule and starting grid work across every future round.
    # Austin's verified organizer schedule remains a fallback if the provider
    # does not have a session in its permitted plan.
    grid = current_race_grid() if settings.mode == "api" else {
        "weekend": None, "completed": None}
    live = f1_live_timing()
    if needs_timing_fallback(live):
        fallback = espn_f1_timing()
        live = choose_timing_feed(live, fallback)
    completed = live.pop("completed", None)
    if not (live.get("active") and live.get("drivers")):
        completed = (grid.get("completed") or austin_qualifying_snapshot() or
                     completed or completed_f1_results())
    return {"data": {**live, "race_finished": bool(grid.get("race_finished")), "weekend": austin_weekend() or grid.get("weekend") or official_race_window(),
                     "completed": completed},
            "meta": meta([], source="f1_timing_and_metered_starting_grid")}


@app.get("/api/f1/champions")
def f1_champions_archive():
    """F1 world title winners, all *finished* seasons; cached Jolpica data."""
    from .f1_history import f1_champions
    return {"data": f1_champions(), "meta": meta([], source="jolpica_archive")}


@app.get("/api/reference/{sport}")
def reference_sport(sport: str, season: int | None = Query(None, ge=1949, le=2100),
                    competition: str = Query("ipl", max_length=32)):
    """Cached reference rankings independent of paid API-Sports subscriptions."""
    from .public_sports import formula_one, nba, cricket, us_league
    try:
        if sport == "badminton":
            from .badminton import badminton
            data = badminton()
        elif sport == "tennis":
            from .tennis_rankings import public_rankings
            data = public_rankings()
        elif sport == "motogp":
            from .motogp import motogp
            data = motogp(season)
        elif sport == "f1":
            data = formula_one(season)
        elif sport == "nba":
            data = nba(season)
        elif sport == "cricket":
            data = cricket(competition)
        elif sport in {"nhl", "mlb", "nfl", "wnba"}:
            data = us_league(sport, season)
        else:
            raise HTTPException(404, "Deporte no disponible")
    except ValueError:
        raise HTTPException(422, "Temporada o competición inválida")
    return {"data": data, "meta": meta([], coverage=data.get("available", False))}


@app.get("/api/leagues/128/annual")
def argentina_annual_table(season: int = Query(2026, ge=2024, le=2100)):
    """Tabla anual parcial: solo partidos completados e importados de Primera."""
    with session_scope() as s:
        season_games = list(s.scalars(select(Fixture).where(
            Fixture.source == settings.mode,
            Fixture.league_id == 128,
            Fixture.season == season,
            Fixture.status == "FT",
        )))
        ids = {team for game in season_games for team in (game.home_id, game.away_id)}
        club_names = {t.id: public(t) for t in s.scalars(select(Team).where(
            Team.source == settings.mode, Team.id.in_(ids)
        ))} if ids else {}
        result, matches_used = partial_standings(season_games, club_names)
        return {"data": result, "meta": meta(
            season_games, provisional=True, matches_used=matches_used,
            disclaimer="Tabla parcial calculada con partidos almacenados; no equivale a la clasificación anual oficial ni contempla deducciones o reglamentos especiales.",
        )}


@app.get("/api/leagues/128/alltime")
def argentina_historic_table():
    """Historical index from actually imported Argentine Primera fixtures only.

    Uses uniform 3 points per win; never claims complete first division
    history, official adjusted points or regulation-specific points.
    """
    from collections import defaultdict
    from .ingest import FINISHED
    with session_scope() as s:
        matches = s.execute(select(
            Fixture.home_id, Fixture.away_id, Fixture.home_goals,
            Fixture.away_goals, Fixture.season,
        ).where(
            Fixture.source == settings.mode,
            Fixture.league_id == 128,
            Fixture.status.in_(FINISHED),
            Fixture.home_goals.is_not(None),
            Fixture.away_goals.is_not(None),
        )).all()
        ids = {club for match in matches for club in (match[0], match[1])}
        teams = {team.id: team.name for team in s.scalars(select(Team).where(
            Team.source == settings.mode, Team.id.in_(ids)))}
    rows = defaultdict(lambda: dict(pj=0, pg=0, pe=0, pp=0, gf=0, gc=0))
    seasons = set()
    for home, away, gh, ga, season in matches:
        if home not in teams or away not in teams:
            continue
        seasons.add(season)
        for club, scored, conceded in ((home, gh, ga), (away, ga, gh)):
            row = rows[club]
            row["pj"] += 1
            row["gf"] += scored
            row["gc"] += conceded
            row["pg" if scored > conceded else "pe" if scored == conceded else "pp"] += 1
    ranking = sorted(({
        "team": teams[id], "team_id": id,
        **values, "points_3v": 3 * values["pg"] + values["pe"],
        "difference": values["gf"] - values["gc"],
        "win_pct": round(values["pg"] * 100 / values["pj"], 1),
    } for id, values in rows.items()), key=lambda x:
        (-x["points_3v"], -x["difference"], -x["gf"], x["team"]))
    return {"data": {
        "rows": ranking,
        "seasons": sorted(seasons),
        "matches": len(matches), "partial": True,
        "note": "Tabla parcial construida solo con partidos importados en Latente; 3 puntos por victoria. No equivale a la tabla histórica completa desde 1891, ni aplica descuentos o puntajes antiguos.",
    }, "meta": meta([], coverage=bool(ranking), provisional=True)}


@app.get("/api/extended/{sport}/champions")
def extended_sport_champions(sport: str):
    from .extended_champions import historical_champions
    try:
        data=historical_champions(sport)
    except ValueError:
        raise HTTPException(404,"Deporte no disponible")
    return {"data":data,"meta":meta([],coverage=True)}


@app.get("/api/extended/{sport}/upcoming")
def extended_sport_upcoming(sport: str):
    """Calendar from persisted sports data, not a provider call per reader."""
    from .extended_sports import upcoming_and_team_media
    try:
        data=upcoming_and_team_media(sport)
    except ValueError:
        raise HTTPException(404,"Deporte no disponible")
    return {"data":data,"meta":meta([],coverage=bool(data["games"]))}


@app.get("/api/nba/games/{event_id}/boxscore")
def nba_game_boxscore(event_id: str):
    from .nba_boxscore import EVENT_ID, game_boxscore
    if not EVENT_ID.fullmatch(event_id):
        raise HTTPException(404, "Partido NBA no disponible")
    data = game_boxscore(event_id)
    if data is None:
        raise HTTPException(404, "Partido NBA no disponible")
    return {"data": data, "meta": meta([], coverage=data["available"])}


@app.get("/api/nba/history")
def nba_historical_records():
    from .nba import history
    data = history()
    return {"data": data, "meta": meta([], coverage=True)}


@app.get("/api/nba/scorers")
def nba_career_scorers():
    from .nba import scorers
    data = scorers()
    return {"data": data, "meta": meta([], coverage=data["available"])}


@app.get("/api/nba/teams")
def nba_team_catalogue():
    from .nba import teams
    data = teams()
    return {"data": data, "meta": meta([], coverage=data["available"])}


@app.get("/api/nba/teams/{team_id}")
def nba_team_details(team_id: str):
    from .nba import team_profile
    try:
        data = team_profile(team_id)
    except ValueError:
        raise HTTPException(404, "Equipo NBA no disponible")
    return {"data": data, "meta": meta([], coverage=data["available"])}


@app.get("/api/nba/teams/{team_id}/lineup")
def nba_confirmed_lineup(team_id: str):
    from .nba import team_lineup
    try:
        data = team_lineup(team_id)
    except ValueError:
        raise HTTPException(404, "Equipo NBA no disponible")
    return {"data": data, "meta": meta([], coverage=data["available"])}


@app.get("/api/us/{sport}/champions")
def us_historic_champions(sport: str):
    """Officially sourced NBA/NFL championship winners since 2000."""
    from .us_champions import champions
    try:
        data=champions(sport)
    except ValueError:
        raise HTTPException(404,"Liga no disponible")
    return {"data":data,"meta":meta([],coverage=data["available"])}


@app.get("/api/us/{sport}/gallery")
def us_player_portraits(sport: str):
    """ESPN roster headshots: cached, team-scoped and source-validated."""
    from .us_features import player_gallery
    try:
        data=player_gallery(sport)
    except ValueError:
        raise HTTPException(404,"Liga no disponible")
    return {"data":data,"meta":meta([],coverage=data["available"])}


@app.get("/api/us/{sport}/upcoming")
def us_next_28_days(sport: str):
    """Upcoming confirmed games, automatically cached from ESPN."""
    from .us_features import upcoming_games
    try:
        data=upcoming_games(sport)
    except ValueError:
        raise HTTPException(404,"Liga no disponible")
    return {"data":data,"meta":meta([],coverage=data["available"])}


@app.get("/api/highlights/{sport}/{event_id}")
def sport_postmatch_highlights(sport: str, event_id: str):
    """Read only validated video snapshots, never query YouTube on page open."""
    from .multi_highlights import SPORTS, EVENT_ID, verified_snapshot
    if sport not in SPORTS or not EVENT_ID.fullmatch(event_id):
        raise HTTPException(404,"Partido o disciplina no disponible")
    video=verified_snapshot(sport,event_id)
    return {"data":video,"meta":meta([],coverage=bool(video),
            source="youtube_verified_postmatch")}


@app.get("/api/live/sports")
async def live_sports_supplement():
    from .live_sports import SOURCE, live_sports
    feeds = await live_sports()
    return {"data": feeds, "meta": {**meta([], coverage=any(f["available"] for f in feeds.values())),
                                    "provider": SOURCE}}


@app.get("/api/scoreboard/{sport}")
def reference_scoreboard(sport: str, day: date | None = None):
    """ESPN scores are cached server-side; no provider request per site refresh."""
    from .espn_scores import us_scoreboard
    try:
        info = us_scoreboard(sport, day.isoformat() if day else None)
    except ValueError:
        raise HTTPException(422, "Deporte o fecha inválidos")
    # Provider league points remain untouched. This adds only read-only interpretation.
    info = dict(info)
    info["games"] = [
        {**g, "resolution": sport_resolution(g, sport)} for g in info.get("games", [])
    ]
    return {"data": info, "meta": meta([], coverage=info.get("available", False))}


@app.get("/api/rugby/catalog")
def rugby_reference_catalog():
    from .rugby_api import public_catalog
    return {"data": public_catalog(), "meta": meta([])}


@app.get("/api/rugby/available-tables")
def rugby_available_tables():
    """Only rugby competitions with confirmed, cached official standings."""
    from .rugby_api import available_standings
    return {"data":available_standings(),"meta":meta([],coverage=True)}


@app.get("/api/rugby/{competition}")
def rugby_reference_feed(competition: str, season: int | None = Query(None, ge=2018, le=2100)):
    from .rugby_api import read_competition
    try:
        data = read_competition(competition, season)
    except ValueError:
        raise HTTPException(422, "Competición o temporada inválida")
    return {"data": data, "meta": meta([], coverage=data.get("available", False))}
