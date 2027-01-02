import "./style.css";
import { SubscriptionButton } from "./subscription";
import "./focus-card.css";
import { ARGENTINA_URUGUAY_FIXTURE_ID, TELEFE_ARGENTINA_URUGUAY, TELEFE_ARGENTINA_COSTA_RICA } from "./confirmed-match-transmissions";
import { liveSnapshotExpiresAt, newestFootballFixtures } from "./football-live";
import { MobileHomeShortcuts } from "./mobile-home-shortcuts";
import { CLAUSURA_PLAYOFFS } from "./clausura-2026";
import { ClausuraShortcut } from "./clausura-shortcut";
import { MlsMessiFeature } from "./mls-messi-feature";
import { uiLocale } from "./ui-locale";
import { InstagramChannel, WhatsAppChannel } from "./whatsapp-channel";
import { OrganicDiscovery, ShareActions } from "./share-actions";
import { render, type ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { lazy, Suspense } from "preact/compat";
import { routeOrigin, restoreRouteScroll, trackHashNavigation } from "./scroll-preservation";
import { DISPLAY_REFRESH_MS, useApi } from "./api";
import type {
  League,
  Match,
  MatchStatistics,
  Standing,
  Scorer,
  Team,
  TeamDetail,
  Status,
  Meta,
} from "./types";
import type { Language } from "./i18n";
import { useLanguage } from "./use-language";
import { DeferredSection } from "./deferred-section";
import { MatchMediaTabs } from "./match-media-tabs";
import { MatchHighlightsLink } from "./match-highlights-link";
import { LiveRecentForm, type LiveTeamForm } from "./live-form";
import { PenaltyIncidentLine, type PenaltySnapshot } from "./penalty-incidents";
import { LiveIncidentStrip, type LiveIncidentSnapshot } from "./live-incidents";
import { verifiedShootout } from "./penalty-score";
import {CompetitionRulesPanel,MatchDecisionNote} from "./competition-rules";

import {InternationalCupOverview, INTERNATIONAL_CUP_IDS} from "./international-cups";
const WatchGuide = lazy(() => import("./watch-guide").then(m => ({ default: m.WatchGuide })));
import { LeagueRecent } from "./league-recent";


import { argentinePositionZone, ZoneTag, ZoneLegend } from "./argentina-table-zones";
import { lowerLeagueCode, LowerLeaguePromedios } from "./lower-league-promedios";
import { ArgentinaAnnual } from "./argentina-annual";

import { BocaChampionHome } from "./boca-champion";
import { WeekendPublications } from "./weekend-publications";
import { JoshuaFury } from "./joshua-fury";
import { F1LiveTiming } from "./f1-live-timing";
import "./f1-race-home.css";


import { MessiGoalTracker } from "./messi-goal-tracker";


import { sports } from "./sport-catalog";
import { NavRail } from "./nav-rail";
import { sidebarLeagueSections } from "./sidebar-featured-leagues";
import { SportNavLogo } from "./sport-nav-logo";
// Only the HEADER order changes. Keep the sport catalog and its routes intact.
// Editorial prominence is not claimed to be a measured global audience ranking.
const SPORT_NAV_ORDER: string[] = [
  "nba", "f1", "nfl", "mlb", "nhl", "hockey", "rugby", "mma", "boxing",
  "wnba", "basketball", "tennis", "padel", "motogp", "golf", "badminton", "cricket",
];
import { AdPlacement, AdsterraDisplayBanner } from "./ads";
import { SponsorBanners } from "./sponsor-banners";
import { HeardNotHurtPromo } from "./heard-not-hurt-promo";
const WorldScorersPage = lazy(() => import("./world-scorers").then(m => ({ default: m.WorldScorersPage })));
const WorldScorersSection = lazy(() => import("./world-scorers").then(m => ({ default: m.WorldScorersSection })));
import { editorialLeagueRank, isTopFlightLeague, isFeaturedLeague, isDevelopmentLeague } from "./league-editorial";
const ClubHonours = lazy(() => import("./historical-honours").then(m => ({ default: m.ClubHonours })));
const NationalHonours = lazy(() => import("./historical-honours").then(m => ({ default: m.NationalHonours })));
const MessiCareerPage = lazy(() => import("./messi-career").then(m => ({ default: m.MessiCareerPage })));
const FootballLegendsCompare = lazy(() => import("./football-legends").then(m => ({ default: m.FootballLegendsCompare })));
const MultisportHome = lazy(() => import("./multisport-home").then(m => ({ default: m.MultisportHome })));
import { LivePriorityWidget, useLivePriorityGames, statusText } from "./live-priority-widget";
import { TeamMark } from "./team-mark";
import type { Pick as LiveSportPick } from "./live-priority-model";
import { NBA_EVENT_ID, NBAPeriodScores, NBAScoringLeaders } from "./nba-boxscore";


// Route-only or below-the-fold features load on demand, keeping the initial
// match list and the live F1 timing card in the main JavaScript bundle.
const PokerPage = lazy(() => import("./poker-hub").then(m => ({ default: m.PokerPage })));
const SportPage = lazy(() => import("./other-sports").then(m => ({ default: m.SportPage })));
const LatenteNews = lazy(() => import("./latente-news").then(m => ({ default: m.LatenteNews })));
// Notas propias: el sitio y las páginas /noticias/ comparten el idioma elegido.
const LatenteNotas = lazy(() => import("./latente-notas").then(m => ({ default: m.LatenteNotas })));
const SeatflipPromo = lazy(() => import("./seatflip-promo").then(m => ({ default: m.SeatflipPromo })));
const NEWS_PATH: Record<Language, string> = { es: "/noticias/", en: "/en/news/", pt: "/pt/noticias/" };
const NationsLiveHome = lazy(() => import("./nations-championship").then(m => ({ default: m.NationsLiveHome })));
const HistoryPage = lazy(() => import("./other-sports").then(m => ({ default: m.HistoryPage })));
const CupBracket = lazy(() => import("./cup-bracket").then(m => ({ default: m.CupBracket })));
const WatchView = lazy(() => import("./watch-options").then(m => ({ default: m.WatchView })));
const PromediosPage = lazy(() => import("./argentina-promedios").then(m => ({ default: m.PromediosPage })));
const ArgentinaAlltime = lazy(() => import("./reference-sports").then(m => ({ default: m.ArgentinaAlltime })));
const FootballAnalytics = lazy(() => import("./football-analytics").then(m => ({ default: m.FootballAnalytics })));
const F1Champions = lazy(() => import("./f1-champions").then(m => ({ default: m.F1Champions })));
const ColapintoPanel = lazy(() => import("./f1-colapinto").then(m => ({ default: m.ColapintoPanel })));
const FootballLeagueDashboard = lazy(() => import("./football-league-dashboard")
  .then(m => ({ default: m.FootballLeagueDashboard })));
const CombatSportsPanel = lazy(() => import("./combat-sports").then(m => ({ default: m.CombatSportsPanel })));

// The major senior cups and Argentine Primera lead the home and shortcuts.
const CURRENT_CLAUSURA_2026 = new Date().getFullYear() === 2026 &&
  new Date().getMonth() >= 6;
const argentinaLeagueName = (l:League) =>
  l.id === 128 && l.season === 2026 && CURRENT_CLAUSURA_2026
    ? "Torneo Clausura 2026 · Liga Profesional"
    : l.name;
const LATENTE_PRIMARY_LEAGUES = [
  {id:13,label:"🏆 Libertadores"},
  {id:11,label:"🏆 Sudamericana"},
  {id:130,label:"🏆 Copa Argentina"},
  {id:2,label:"🏆 Champions League"},
  {id:3,label:"🏆 Europa League"},
  {id:848,label:"🏆 UEFA Conference League"},
] as const;
const leaguePriority = (id:number,country?:string|null,name="") =>
  editorialLeagueRank(id,country,name);
const LIVE = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"]);
const labels: Record<string, string> = {
  NS: "Por jugar",
  TBD: "A confirmar",
  FT: "Final",
  AET: "Final · TE",
  PEN: "Final · pen.",
  HT: "Entretiempo",
  ET: "Alargue",
  BT: "Pausa",
  P: "Penales",
  SUSP: "Suspendido",
  PST: "Aplazado",
  CANC: "Cancelado",
  ABD: "Abandonado",
  AWD: "Adjudicado",
  WO: "No presentado",
  INT: "Interrumpido",
  LIVE: "En juego",
};
const countryFlags: Record<string, string> = {
  Argentina: "AR",
  England: "GB",
  Inglaterra: "GB",
  Spain: "ES",
  España: "ES",
  Italy: "IT",
  Italia: "IT",
  Germany: "DE",
  Alemania: "DE",
  France: "FR",
  Francia: "FR",
  Brazil: "BR",
  Brasil: "BR",
  World: "INT",
  Europa: "UE",
  Sudamérica: "SA",
};
const countryNames: Record<string, string> = {
  "El-Salvador": "El Salvador",
  England: "Inglaterra",
  Spain: "España",
  Italy: "Italia",
  Germany: "Alemania",
  France: "Francia",
  Brazil: "Brasil",
  World: "Internacional",
};
const cn = (v: string) => countryNames[v] || v;
const flag = (v: string) => countryFlags[v] || "INT";
const argentina = "America/Argentina/Buenos_Aires";
const systemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const number = (v: number | null | undefined) => (v == null ? "—" : v);
const link = (path: string) => `#${path}`;
function formatDay(value: Date, tz = argentina) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}
function shiftDay(day: string, delta: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}
// Reuse formatters across match cards and live refreshes instead of creating
// dozens of Intl instances on every response.
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
function dateFormatter(tz: string, kind: "hour" | "day") {
  const locale = uiLocale(), key = `${locale}:${tz}:${kind}`;
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, kind === "hour"
      ? {hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz}
      : {day: "numeric", month: "short", timeZone: tz});
    dateFormatters.set(key, formatter);
  }
  return formatter;
}
const hour = (date: string, tz: string) => dateFormatter(tz, "hour").format(new Date(date));
const shortDate = (date: string, tz: string) => dateFormatter(tz, "day").format(new Date(date));

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    sun: "M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10 1.4 1.4M5.6 18.4l1.4-1.4m10-10 1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    moon: "M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z",
    left: "m14 6-6 6 6 6",
    right: "m10 6 6 6-6 6",
    search: "m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    cup: "M8 3h8v7a4 4 0 0 1-8 0V3Zm0 2H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 2v6m-4 1h8",
    calendar: "M4 5h16v16H4V5Zm0 5h16M8 2v6m8-6v6",
    arrow: "m14 6-6 6 6 6",
    refresh:
      "M20 7v5h-5M4 17v-5h5M6 7a7 7 0 0 1 12-2l2 3M4 16l2 3a7 7 0 0 0 12-2",
  };
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.cup} />
    </svg>
  );
}
function Badge({ team, large = false }: { team: Team; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const fallback = team.code || team.name.split(" ").filter((x) => x.length > 2).map((x) => x[0]).slice(0, 3).join("").toUpperCase() || team.name.slice(0, 2);
  return (
    <span aria-hidden="true" class={`team-badge tone-${team.id % 8} ${large ? "large" : ""}`}>
      {!failed && team.id > 0 ? (
        <img loading="lazy" decoding="async" alt="" src={`https://media.api-sports.io/football/teams/${team.id}.png`} onError={() => setFailed(true)} />
      ) : fallback}
    </span>
  );
}
function LeagueLogo({ league }: { league: League }) {
  const [failed, setFailed] = useState(false);
  return (
    <span class="league-flag" aria-hidden="true">
      {!failed && league.id > 0 ? (
        <img loading="lazy" decoding="async" alt="" src={`https://media.api-sports.io/football/leagues/${league.id}.png`} onError={() => setFailed(true)} />
      ) : flag(league.country)}
    </span>
  );
}
function Empty({
  title,
  children,
}: {
  title: string;
  children?: ComponentChildren;
}) {
  return (
    <div class="empty">
      <span class="empty-icon">
        <Icon name="calendar" />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}
function Loading() {
  return (
    <div class="loading" role="status">
      <span class="spinner" />
      Cargando datos…
    </div>
  );
}
function ErrorBox({ error, retry }: { error: string; retry: () => void }) {
  return (
    <div class="error" role="alert">
      <span>
        {error} Si hay datos anteriores, pueden estar desactualizados.
      </span>
      <button onClick={retry}>Reintentar</button>
    </div>
  );
}
function Updated({ meta }: { meta: Meta | undefined }) {
  if (!meta) return null;
  return (
    <span class="updated">
      {meta.mode === "demo"
        ? "Datos ficticios de demostración"
        : meta.updated_at
          ? `Último dato: ${new Date(meta.updated_at).toLocaleString(uiLocale(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`
          : "Esperando datos del proveedor"}
    </span>
  );
}

// Mostrar exclusivamente el minuto confirmado por la fuente, sin extrapolar
// segundos desde el kickoff (entretiempo, suplementario o pausas).
function footballMatchTime(m: Match): string {
  const minute = m.elapsed == null ? null : `${m.elapsed}${m.extra ? "+" + m.extra : ""}′`;
  if (m.status === "HT") return minute ? `Entretiempo · ${minute}` : "Entretiempo";
  if (m.status === "P") return "Penales";
  return minute || labels[m.status] || "En juego";
}

function MatchRow({
  match: m,
  tz,
  withDate = false,
  showWatchLink = true,
}: {
  match: Match;
  tz: string;
  withDate?: boolean;
  showWatchLink?: boolean;
}) {
  const live = LIVE.has(m.status) && !m.stale;
  const inProgress = LIVE.has(m.status);
  return (
    <div class={`match-row ${live ? "is-live" : ""}`} data-scroll-anchor={`fixture-${m.id}`}>
      <div class="match-time">
        {withDate && <span class="match-day">{shortDate(m.kickoff, tz)}</span>}
        <span class={live ? "live-text" : ""}
          title={inProgress && m.stale ? "Minuto del último dato recibido; actualización demorada" : undefined}>
          {inProgress ? footballMatchTime(m)
            : m.status === "NS"
              ? hour(m.kickoff, tz)
              : labels[m.status] || m.status}
        </span>
        {live && showWatchLink && <a class="watch-live-link" href={link(`/tv/${m.id}`)} title="Guía por país para ver este partido" aria-label={`Dónde ver ${m.home.name} contra ${m.away.name}`}>📺 Ver</a>}
      </div>
      <a class="team home" href={link(`/team/${m.home.id}`)}>
        <span data-no-translate>{m.home.name}</span>
        <Badge team={m.home} />
      </a>
      <a
        class={`score ${live ? "live-score" : ""}`}
        href={link(`/match/${m.id}`)}
        aria-label={`Ver ${m.home.name} contra ${m.away.name}, ${number(m.home_goals)} a ${number(m.away_goals)}${m.aggregate ? `, global ${m.aggregate.home} a ${m.aggregate.away}` : ""}`}
      >
        <span class="match-score-line">
          <span>{number(m.home_goals)}</span>
          <span class="score-divider">:</span>
          <span>{number(m.away_goals)}</span>
        </span>
      </a>
      <a class="team away" href={link(`/team/${m.away.id}`)}>
        <Badge team={m.away} />
        <span data-no-translate>{m.away.name}</span>
      </a>
      <a
        class="match-more"
        href={link(`/match/${m.id}`)}
        aria-label={`Abrir detalles de ${m.home.name} contra ${m.away.name}`}
        title="Ver detalles del partido"
      >
        <Icon name="right" />
      </a>
    </div>
  );
}

function LeagueTabs({ league, view }: { league: League; view: string }) {
  return (
    <nav class="subnav" aria-label={`Secciones de ${league.name}`}>
      {[
        ["league", INTERNATIONAL_CUP_IDS.has(league.id) ? "Resumen" : league.kind?.toLowerCase() !== "league" ? "Playoffs" : "Partidos"],
        ...(league.kind?.toLowerCase() !== "league" ? [["fixtures", "Todos los partidos"]] : []),
        ["table", "Posiciones"],
        ["scorers", "Goleadores"],
        ["assists", "Asistencias"],
        ["teams", "Equipos"],
        ...(league.kind?.toLowerCase() !== "league" || league.id===128 ? [["bracket",league.id===128?"Cuadro de playoffs":"Cuadro de copa"]] : []),
        ["history", "Históricos"],
        ["analytics", "Estadísticas"],
        ...(league.id === 128 ? [["promedios", "Promedios"], ["annual", "Tabla anual"], ["alltime", "Tabla histórica"]] : []),
        ...(lowerLeagueCode(league) ? [["promedios", "PTS/PJ · Promedios"]] : []),
      ].map(([key, label]) => (
        <a
          class={view === key ? "active" : ""}
          href={link(`/${key}/${league.id}`)}
          aria-current={view === key ? "page" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

function LeagueHeader({
  league,
  view,
  season,
  setSeason,
}: {
  league: League;
  view: string;
  season?: number;
  setSeason?: (n: number) => void;
}) {
  return (
    <>
      <div class="view-heading">
        <div>
          <span class="eyebrow">
            <LeagueLogo league={league} /> {cn(league.country)}
          </span>
          <h1 data-no-translate>{league.id===128 && (season??league.season)===2026
            ? argentinaLeagueName(league) : league.name}</h1>
        </div>
        {setSeason ? (
          <label class="season-label">
            Temporada
            <select
              value={season}
              onChange={(e) => setSeason(Number(e.currentTarget.value))}
            >
              {(league.loaded_seasons || [league.season]).map((y) => (
                <option value={y}>{y}</option>
              ))}
            </select>
          </label>
        ) : (
          <span class="season-tag">{league.season}</span>
        )}
      </div>
      <LeagueTabs league={league} view={view} />
    </>
  );
}

function DatePicker({
  day,
  setDay,
  tz,
}: {
  day: string;
  setDay: (d: string) => void;
  tz: string;
}) {
  const today = formatDay(new Date(), tz);
  return (
    <div class="date-box">
      <div class="date-top">
        <div>
          <Icon name="calendar" />
          <strong>
            {new Intl.DateTimeFormat(uiLocale(), {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            }).format(new Date(day + "T12:00:00Z"))}
          </strong>
        </div>
        <div>
          <button class="text-button" onClick={() => setDay(today)}>
            Hoy
          </button>
          <input
            type="date"
            aria-label="Elegir fecha de partidos"
            value={day}
            onChange={(e) => {
              if (e.currentTarget.value) setDay(e.currentTarget.value);
            }}
          />
        </div>
      </div>
      <div class="days">
        <button
          class="icon-button"
          aria-label="Día anterior"
          onClick={() => setDay(shiftDay(day, -1))}
        >
          <Icon name="left" />
        </button>
        {[-3, -2, -1, 0, 1, 2, 3].map((delta) => {
          const d = shiftDay(day, delta);
          return (
            <button
              class={`day ${d === day ? "selected" : ""} ${Math.abs(delta) === 3 ? "outer-day" : ""}`}
              aria-pressed={d === day}
              onClick={() => setDay(d)}
            >
              <span>
                {d === today
                  ? "Hoy"
                  : new Intl.DateTimeFormat(uiLocale(), {
                      weekday: "short",
                      timeZone: "UTC",
                    })
                      .format(new Date(d + "T12:00:00Z"))
                      .replace(".", "")}
              </span>
              <strong>{Number(d.slice(-2))}</strong>
            </button>
          );
        })}
        <button
          class="icon-button"
          aria-label="Día siguiente"
          onClick={() => setDay(shiftDay(day, 1))}
        >
          <Icon name="right" />
        </button>
      </div>
    </div>
  );
}

// Selección editorial: prioridad de competición + popularidad aproximada
// de clubes reconocidos. No se interpreta como audiencia medida.
const TOP_LEAGUES: Record<number, number> = {
  // Competición internacional y primeras divisiones de mayor relevancia
  // editorial. Es un ranking editorial, NO tráfico o ventas medidos.
  128: 2400,39: 1760,140: 1750,135: 1740,
  78: 1730,61: 1720,94: 1710,88: 1700,
  2: 1660,13: 2300,1: 1270,11: 2200,5: 1580,
  71: 1080,3: 1140,
  4: 1100, 9: 980, 45: 1020, 253: 1020,
  129: 790, 130: 2100, 262: 910,
};
// Clubes de mayor convocatoria por país. Se comparan nombres completos o alias
// explícitos: "Estudiantes Río Cuarto" no equivale a "Estudiantes (LP)".
// Orden permanente de En foco, independiente del orden de la barra lateral.
// Pedido editorial del 22/12/2026: fútbol argentino y europeo primero
// (Primera A, grandes ligas y copas europeas, resto del fútbol argentino y
// otras ligas europeas); luego Sudamérica, selecciones, MLS y el resto.
// Los bonos de clubes solo desempatan dentro de la misma competición.
const FOCUS_LEAGUE_ORDER = [
  128, 2, 3, 39, 140, 135, 78, 61, 848, 94, 88, 45,
  130, 129, 131, 132, 133, 134,
  179, 144, 203,
  13, 11, 71, 72, 239, 265, 268, 242, 281, 250,
  1, 9, 4, 34, 32, 5, 10, 6, 29, 30, 31, 33,
  253,
  16, 262,
];
const FOCUS_LEAGUE_RANK = new Map(
  FOCUS_LEAGUE_ORDER.map((id, index) => [id, index]),
);
const ELITE_CLUBS = [
  ["river plate", "river"], ["boca juniors", "boca"],
  ["real madrid", "real madrid cf"], ["barcelona", "fc barcelona"],
  ["manchester city", "man city", "manchester city fc"],
  ["manchester united", "man united"], ["liverpool"], ["chelsea"],
  ["arsenal"], ["bayern munich", "bayern", "fc bayern"],
  ["juventus"], ["inter", "inter milan", "internazionale"],
  ["ac milan", "milan"], ["paris saint germain", "paris sg", "psg"],
  ["atletico madrid", "atletico de madrid"],
];
const MAJOR_CLUBS = [
  ["racing club", "racing"], ["independiente"], ["san lorenzo"],
  ["rosario central"], ["newells old boys", "newells"],
  ["estudiantes de la plata", "estudiantes lp", "estudiantes"],
  ["velez sarsfield", "velez"], ["talleres de cordoba", "talleres"],
  ["tottenham", "tottenham hotspur"], ["newcastle", "newcastle united"],
  ["aston villa"], ["napoli"], ["roma", "as roma"], ["lazio"],
  ["borussia dortmund"], ["bayer leverkusen"], ["benfica"], ["porto", "fc porto"],
  ["ajax"], ["feyenoord"], ["psv"], ["sporting", "sporting cp"],
  ["flamengo"], ["palmeiras"], ["corinthians"], ["sao paulo"],
  ["santos"], ["gremio"], ["botafogo"], ["fluminense"],
  ["america", "club america"], ["chivas", "guadalajara"],
  ["tigres uanl"], ["cruz azul"], ["colo colo"], ["universidad de chile"],
  ["galatasaray"], ["fenerbahce"], ["al hilal"], ["al nassr"],
  ["inter miami", "inter miami cf"],
];
const normalizeForFocus = (v: string) =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ").trim();
const matchesClub = (name: string, aliases: string[][]) =>
  aliases.some(group => group.includes(name));
function focusPriority(m: Match): number {
  const league = normalizeForFocus(m.league.name);
  // Los nombres genéricos se repiten en otros países ("Premier League" de
  // Jamaica, "CAF Champions League", "Bundesliga" de Austria): el respaldo por
  // nombre exige también el país o el organizador correcto.
  const country = normalizeForFocus(m.league.country || "");
  let score = TOP_LEAGUES[m.league_id] ?? (
    /^uefa champions league/.test(league) ? 1420 :
    /libertadores/.test(league) ? 1650 :
    /liga profesional argentina|primera division.*argentina/.test(league) ? 1620 :
    /copa argentina/.test(league) && country === "argentina" ? 1560 :
    /premier league/.test(league) && country === "england" ? 1380 :
    /la liga|laliga/.test(league) && country === "spain" ? 1370 :
    (/serie a/.test(league) && country === "italy") ||
      (/bundesliga/.test(league) && country === "germany") ? 1200 :
    /ligue 1/.test(league) && country === "france" ? 1170 :
    /sudamericana/.test(league) ? 1580 :
    /^uefa europa league/.test(league) ? 1220 :
    /world cup|copa america|euro championship/.test(league) && country === "world" ? 1270 :
    70
  );
  // Dar peso real a los clubes grandes sin convertir un encuentro menor
  // en el destacado por encima de un clásico o una competición importante.
  const names = [m.home, m.away].map(team => normalizeForFocus(team.name));
  const elite = names.filter(name => matchesClub(name, ELITE_CLUBS)).length;
  const major = names.filter(name => matchesClub(name, MAJOR_CLUBS)).length;
  score += elite * 900 + major * 260;
  // Dentro de Nations League, preferir cruces de selecciones de Liga A
  // a encuentros de Liga C, pero solo si la API confirma que están en juego.
  if (m.league_id === 5) {
    const nationalPowers = new Set([
      "spain", "england", "france", "italy", "belgium", "germany",
      "portugal", "netherlands", "croatia", "turkiye", "denmark",
      "norway", "serbia", "switzerland",
    ]);
    const strongTeams = names.filter(name => nationalPowers.has(name)).length;
    score += strongTeams * 180 + (strongTeams === 2 ? 420 : 0);
  }
  if (elite === 2) score += 500; // Clásico entre dos grandes.
  if (elite === 1 && major === 1) score += 180;
  // Miami solo recibe prioridad excepcional cuando realmente está en juego.
  if (names.some(name => name === "inter miami" || name === "inter miami cf") &&
      LIVE.has(m.status) && !m.stale) score += 6000;
  const round = normalizeForFocus(m.round || "");
  if (/final|semi.final|quarter.final|octavos|round of 16/.test(round)) score += 180;
  if (m.status === "2H" || m.status === "ET" || m.status === "P") score += 8;
  if (m.stale) score -= 120;
  return score;
}
const isInterMiamiMatch=(m:Match)=>
  [m.home,m.away].some(team=>{
    const name=normalizeForFocus(team.name);
    return name==="inter miami" || name.startsWith("inter miami ");
  });
// Clubes de primera línea argentinos: un NS retrasado por el proveedor puede
// seguir en portada, pero jamás lo etiquetamos como LIVE sin confirmación.
const isArgentineMarquee=(m:Match)=>
  m.league_id===128 && [m.home,m.away].some(team=>
    matchesClub(normalizeForFocus(team.name), ELITE_CLUBS));
function hasCurrentLiveScore(match: Match, now = Date.now()): boolean {
  const kickoff = Date.parse(match.kickoff);
  return LIVE.has(match.status) && match.status !== "INT" && !match.stale &&
    !match.resolution?.completed && kickoff >= now - 4 * 3600_000 &&
    kickoff <= now + 5 * 60_000 && liveSnapshotExpiresAt(match) > now;
}

// Las finales CONMEBOL conservan su destaque durante la previa y el juego.
// La ronda exacta excluye semifinales; la ventana evita destacar finales viejas.
function isContinentalFinalFocus(match: Match, now: number): boolean {
  if (![13, 11].includes(match.league_id) || isDevelopmentLeague(match.league.name) ||
      !/^(final|finals|final unica)$/.test(normalizeForFocus(match.round || "")) ||
      match.resolution?.completed) return false;
  const kickoff = Date.parse(match.kickoff);
  if (!Number.isFinite(kickoff) || now < kickoff - 4 * 3600_000 ||
      now > kickoff + 4 * 3600_000) return false;
  return hasCurrentLiveScore(match, now) ||
    (["NS", "TBD"].includes(match.status) && now <= kickoff + 3 * 3600_000);
}

// API-Football team ID for the senior men's Argentina national team.
const ARGENTINA_NATIONAL_TEAM_ID = 26;
const BANFIELD_BOCA_FIXTURE_ID = 1642329;
const BANFIELD_BOCA_KICKOFF = Date.parse("2026-11-14T22:00:00Z");
const BOCA_FOCUS_WINDOW_MS = 3 * 3600_000;
const withinBocaFocusWindow = (now: number) =>
  Math.abs(now - BANFIELD_BOCA_KICKOFF) < BOCA_FOCUS_WINDOW_MS;
const FINAL_FOOTBALL_STATUSES = new Set(["FT", "AET", "PEN"]);
const ARGENTINA_URUGUAY_ESPN_GAME = "401930876";
const ARGENTINA_URUGUAY_KICKOFF = Date.parse("2026-11-13T23:00:00Z");
const ESPN_SCORE_REFRESH_MS = 25_000;

type EspnFriendlyScore = Pick<Match, "status" | "elapsed" | "home_goals" | "away_goals" | "updated_at">;
type EspnFriendlyCompetition = {
  id?: string;
  date?: string;
  status?: { displayClock?: string; period?: number; type?: { name?: string; state?: string; completed?: boolean } };
  competitors?: Array<{ homeAway?: string; score?: string; team?: { abbreviation?: string } }>;
};

function espnFriendlyScore(game: EspnFriendlyCompetition | undefined): EspnFriendlyScore | null {
  if (game?.id !== ARGENTINA_URUGUAY_ESPN_GAME || Date.parse(game.date ?? "") !== ARGENTINA_URUGUAY_KICKOFF) return null;
  const home = game.competitors?.find(team => team.homeAway === "home" && team.team?.abbreviation === "ARG");
  const away = game.competitors?.find(team => team.homeAway === "away" && team.team?.abbreviation === "URU");
  if (!home?.score || !away?.score || !/^\d+$/.test(home.score) || !/^\d+$/.test(away.score)) return null;
  const statusInfo = game.status?.type;
  const period = game.status?.period;
  const status = statusInfo?.state === "post" && statusInfo.completed && statusInfo.name === "STATUS_FULL_TIME" ? "FT"
    : statusInfo?.state !== "in" ? null
    : statusInfo.name === "STATUS_HALFTIME" ? "HT"
    : period === 1 ? "1H" : period === 2 ? "2H" : null;
  if (!status) return null;
  const clock = /^(\d+)(?:\+\d+)?'$/.exec(game.status?.displayClock ?? "");
  return {
    status,
    elapsed: clock ? Number(clock[1]) : null,
    home_goals: Number(home.score),
    away_goals: Number(away.score),
    updated_at: new Date().toISOString(),
  };
}

function useArgentinaUruguayBackup(enabled: boolean) {
  const [score, setScore] = useState<EspnFriendlyScore | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: number | undefined;
    let request: AbortController | undefined;
    const refresh = async () => {
      let finished = false;
      if (!document.hidden) {
        request = new AbortController();
        const timeout = window.setTimeout(() => request?.abort(), 5000);
        try {
          const response = await fetch(
            "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.friendly/summary?event=" + ARGENTINA_URUGUAY_ESPN_GAME,
            { signal: request.signal },
          );
          if (response.ok) {
            const data: { header?: { competitions?: EspnFriendlyCompetition[] } } = await response.json();
            const next = espnFriendlyScore(data.header?.competitions?.[0]);
            if (next && !stopped) {
              setScore(next);
              finished = next.status === "FT";
            }
          }
        } catch {
          // The stored API-Football result remains available if ESPN is unreachable.
        } finally {
          window.clearTimeout(timeout);
        }
      }
      if (!stopped && !finished) timer = window.setTimeout(refresh, ESPN_SCORE_REFRESH_MS);
    };
    void refresh();
    return () => {
      stopped = true;
      request?.abort();
      window.clearTimeout(timer);
    };
  }, [enabled]);
  return score;
}

const isArgentinaNationalMatch = (m: Match) =>
  m.home.id === ARGENTINA_NATIONAL_TEAM_ID || m.away.id === ARGENTINA_NATIONAL_TEAM_ID;

// Pedido editorial del 15/11: España–Inglaterra en UEFA Nations League.
 // En vivo o por comenzar, sin etiquetar LIVE si el proveedor no lo confirma.
 // La excepción vence después del partido: no se deja una portada congelada.
const isSpainEnglandNationsFocus = (m: Match, now: number): boolean => {
  if (m.league_id !== 5) return false;
  const home = normalizeForFocus(m.home.name);
  const away = normalizeForFocus(m.away.name);
  if (!(home === "spain" || home === "espana") ||
      !(away === "england" || away === "inglaterra")) return false;
  const kickoff = Date.parse(m.kickoff);
  if (!Number.isFinite(kickoff) ||
      kickoff > now + 4 * 3600_000 || now > kickoff + 4 * 3600_000) return false;
  if (FINAL_FOOTBALL_STATUSES.has(m.status)) {
    // Permanecer brevemente después del pitido final con marcador confirmado.
    return now - Date.parse(m.updated_at) <= 30 * 60_000;
  }
  return ["NS", "TBD", ...LIVE].includes(m.status);
};

// Competiciones fuera de la lista: nunca superan a una conocida, pero entre
// ellas se respeta el mismo orden por región (Argentina, Europa, Sudamérica,
// selecciones, Estados Unidos y resto), así En foco nunca queda vacío.
const EUROPE_FOCUS_COUNTRIES = new Set([
  "england", "spain", "italy", "germany", "france", "portugal", "netherlands",
  "belgium", "scotland", "turkey", "greece", "austria", "switzerland", "denmark",
  "sweden", "norway", "poland", "czech republic", "croatia", "serbia", "ukraine",
  "russia", "romania", "hungary", "wales", "ireland", "northern ireland",
  "slovakia", "slovenia", "bulgaria", "cyprus", "israel", "finland", "iceland",
  "bosnia", "albania", "belarus", "georgia", "armenia", "azerbaijan",
  "kazakhstan", "luxembourg", "malta", "moldova", "montenegro",
  "north macedonia", "estonia", "latvia", "lithuania", "faroe islands",
  "andorra", "san marino", "gibraltar", "kosovo", "liechtenstein",
]);
const SOUTH_AMERICA_FOCUS_COUNTRIES = new Set([
  "brazil", "uruguay", "chile", "colombia", "paraguay", "peru", "ecuador",
  "bolivia", "venezuela",
]);
function focusRegionRank(m: Match): number {
  const name = normalizeForFocus(m.league.name);
  const country = normalizeForFocus(m.league.country || "");
  if (country === "argentina") return 0;
  if (EUROPE_FOCUS_COUNTRIES.has(country) || /^uefa\b/.test(name)) return 1;
  if (SOUTH_AMERICA_FOCUS_COUNTRIES.has(country) ||
      /^conmebol\b|libertadores|sudamericana|recopa/.test(name)) return 2;
  if (country === "world" && !/club/.test(name) &&
      /world cup|copa america|euro championship|nations league|friendlies|qualification|olympic/.test(name)) return 3;
  if (country === "usa") return 4;
  return 5;
}

// Respaldo por nombre para feeds con otro ID: los nombres genéricos también
// exigen el país correcto para no confundir, por ejemplo, las distintas Serie A.
function focusLeagueRank(m: Match): number {
  const known = FOCUS_LEAGUE_RANK.get(m.league_id);
  if (known !== undefined) return known;
  const name = normalizeForFocus(m.league.name);
  const country = normalizeForFocus(m.league.country || "");
  const aliases: [number, boolean][] = [
    [128, country === "argentina" && /liga profesional|primera division|apertura|clausura/.test(name)],
    [130, country === "argentina" && /copa argentina/.test(name)],
    [129, country === "argentina" && /primera nacional|primera b nacional/.test(name)],
    [130, country === "argentina" && /trofeo de campeones|supercopa argentina/.test(name)],
    [2, /^uefa champions league\b/.test(name)],
    [3, /^uefa europa league\b/.test(name)],
    [39, country === "england" && /premier league/.test(name)],
    [140, country === "spain" && /la liga|laliga/.test(name)],
    [135, country === "italy" && /serie a/.test(name)],
    [13, /libertadores/.test(name)],
    [11, /sudamericana/.test(name)],
    [78, country === "germany" && /bundesliga/.test(name)],
    [61, country === "france" && /ligue 1/.test(name)],
    [16, /^concacaf champions (cup|league)\b/.test(name)],
    [253, country === "usa" && /major league soccer|^mls$/.test(name)],
    [262, country === "mexico" && /liga mx/.test(name)],
  ];
  const canonical = aliases.find(([, matches]) => matches)?.[0];
  return FOCUS_LEAGUE_RANK.get(canonical ?? m.league_id) ??
    FOCUS_LEAGUE_RANK.size + focusRegionRank(m);
}
const byEditorialPriority = (a: Match, b: Match): number =>
  focusLeagueRank(a) - focusLeagueRank(b) ||
  focusPriority(b) - focusPriority(a) ||
  a.kickoff.localeCompare(b.kickoff) || a.id - b.id;

function selectSpotlight(matches: Match[], _prioritizeArgentina = false, liveOnly = false): Match | undefined {
  const now = Date.now();
  const live = matches.filter(m => hasCurrentLiveScore(m, now) && (!liveOnly || m.status !== "INT"));
  const seniorLive = live.filter(m => !isDevelopmentLeague(m.league.name));
  // Las finales CONMEBOL tienen preferencia sobre el resto de su bloque,
  // pero nunca desplazan a Primera A ni a las grandes competiciones europeas.
  const continentalFinal = seniorLive.filter(m => isContinentalFinalFocus(m, now));
  const continentalFinalCeiling = FOCUS_LEAGUE_RANK.get(130)!;
  if (continentalFinal.length && !seniorLive.some(m => focusLeagueRank(m) < continentalFinalCeiling))
    return continentalFinal.sort(byEditorialPriority)[0];
  // Un programado nunca desplaza a un partido con juego confirmado.
  if (seniorLive.length || live.length)
    return (seniorLive.length ? seniorLive : live).sort(byEditorialPriority)[0];
  if (liveOnly) return undefined;
  const preview = matches.filter(m => isContinentalFinalFocus(m, now));
  if (preview.length) return preview.sort(byEditorialPriority)[0];
  const isUpcoming = (m: Match) => !m.resolution?.completed &&
    ["NS", "TBD"].includes(m.status) &&
    Number.isFinite(new Date(m.kickoff).getTime()) &&
    (new Date(m.kickoff).getTime() >= now - 5 * 60000 ||
      (isArgentineMarquee(m) && new Date(m.kickoff).getTime() >= now - 3 * 3600000)) &&
    new Date(m.kickoff).getTime() <= now + 36 * 3600000;
  const selection = matches.filter(m =>
    !isDevelopmentLeague(m.league.name) && isUpcoming(m) &&
    (focusLeagueRank(m) < FOCUS_LEAGUE_RANK.size || focusPriority(m) >= 900)
  );
  if (selection.length) return selection.sort(byEditorialPriority)[0];
  // Para otras consultas que sí admiten previas, el próximo partido de
  // cualquier competición mayor con el mismo orden por región; y si solo hay
  // juveniles o reservas, el próximo de esos.
  const anySenior = matches.filter(m => !isDevelopmentLeague(m.league.name) && isUpcoming(m));
  if (anySenior.length) return anySenior.sort(byEditorialPriority)[0];
  return matches.filter(isUpcoming).sort(byEditorialPriority)[0];
}

function Focus({ match: m, tz, incidents }: {
  match: Match; tz: string; incidents?: LiveIncidentSnapshot;
}) {
  // Vincular la transmisión solo al amistoso correcto, no a encuentros históricos.
  const focusTeams = [m.home.name, m.away.name].map(normalizeForFocus);
  const kickoff = Date.parse(m.kickoff);
  const argentinaCostaRica = focusTeams.includes("argentina") && focusTeams.includes("costa rica") &&
    Number.isFinite(kickoff) &&
    new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(kickoff)) === "2026-11-17";
  const telefeCostaRica = argentinaCostaRica ? TELEFE_ARGENTINA_COSTA_RICA : null;
  const telefe = m.id === ARGENTINA_URUGUAY_FIXTURE_ID ? TELEFE_ARGENTINA_URUGUAY : telefeCostaRica;
  const ScoreDisplay = telefe ? "a" : "div";
  const shootout = verifiedShootout(m);
  const delayedLive = LIVE.has(m.status) && m.stale;
  const active = LIVE.has(m.status) && !delayedLive;
  const finished = FINAL_FOOTBALL_STATUSES.has(m.status);
  const pendingUpdate = ["NS", "TBD"].includes(m.status) &&
    Date.now() >= new Date(m.kickoff).getTime() + 5 * 60000;
  return (
    <article class="focus-card" data-live={active ? "true" : "false"} aria-label={`En foco: ${m.home.name} contra ${m.away.name}`}>
      <div class="focus-label">
        <span>EN FOCO</span>
        <span class="live-pill" title={delayedLive ? "Minuto del último dato recibido; actualización demorada" : undefined}>{active ? "En juego" : finished ? "Finalizado" : delayedLive ? footballMatchTime(m) : pendingUpdate ? "Datos pendientes" : "Próximamente"}</span>
      </div>
      <a class="focus-competition" href={link(`/league/${m.league.id}`)}>
        <LeagueLogo league={m.league} />
        <span class="focus-competition-copy">
          <strong data-no-translate>{m.league.id === 10 ? "Amistoso internacional" : argentinaLeagueName(m.league)}</strong>
          <span>{cn(m.league.country) || "Competencia internacional"}</span>
        </span>
        <svg class="focus-competition-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
      </a>
      <div class="focus-score">
        <div>
          <Badge team={m.home} large />
          <strong data-no-translate>{m.home.name}</strong>
        </div>
        <ScoreDisplay class="focus-score-display"
          href={telefe ? link(`/match/${m.id}`) : undefined}
          aria-label={`${telefe ? "Abrir ficha del partido. " : ""}Marcador: ${m.home.name} ${number(m.home_goals)} a ${number(m.away_goals)} ${m.away.name}`}>
          {number(m.home_goals)}
          <span>:</span>
          {number(m.away_goals)}
        </ScoreDisplay>
        <div>
          <Badge team={m.away} large />
          <strong data-no-translate>{m.away.name}</strong>
        </div>
      </div>
      {shootout && <p class="focus-penalties">Tanda de penales · {shootout.home}–{shootout.away}</p>}
      {(active || finished) && <>
        <LiveIncidentStrip match={m} snapshot={incidents} compact />
        {!incidents?.events?.length && <div class="focus-incidents-unavailable">
          ⚽ 🟨 🟥 Goles y tarjetas: detalle pendiente de confirmación
          <a href={link(`/match/${m.id}`)}>Ver ficha ↗</a>
        </div>}
      </>}
      <div class="focus-footer">
        <span title={delayedLive ? "Actualización demorada; minuto del último dato recibido" : undefined}>
          {active || delayedLive ? footballMatchTime(m)
          : finished ? "Resultado final"
          : pendingUpdate ? `Inicio previsto ${hour(m.kickoff, tz)} · aguardando actualización`
          : `Comienza ${shortDate(m.kickoff, tz)} · ${hour(m.kickoff, tz)}`}
        </span>
        {telefe ? <a href={telefeCostaRica ? telefe.url : link(`/tv/${m.id}`)} target={telefeCostaRica ? "_blank" : undefined} rel={telefeCostaRica ? "noopener noreferrer" : undefined}>
          <img class="focus-channel-logo" src={telefe.logoSrc} width="24" height="24" alt={telefe.name} />
          {telefeCostaRica ? "Ver gratis en Telefe" : "Dónde verlo"} <span aria-hidden="true">↗</span>
        </a> : <a href={link(`/match/${m.id}`)}>Ver partido <span aria-hidden="true">→</span></a>}
      </div>
    </article>
  );
}

function MatchListing({
  match: m, tz, form, featured = false, penalties, incidents, showWatchLink,
}: {
  match: Match;
  tz: string;
  form?: LiveTeamForm;
  featured?: boolean;
  showWatchLink?: boolean;
  penalties?: PenaltySnapshot;
  incidents?: LiveIncidentSnapshot;
}) {
  const active = LIVE.has(m.status);
  const shootout = verifiedShootout(m);
  return <div class={`match-row-container${featured ? " featured-live-match" : ""}`}>
    <MatchRow match={m} tz={tz} showWatchLink={showWatchLink} />
    {m.aggregate && <a class="match-aggregate-band" href={link(`/match/${m.id}`)}
      aria-label={`Resultado global: ${m.aggregate.home} a ${m.aggregate.away}`}>
      Global: {m.aggregate.home}–{m.aggregate.away}
    </a>}
    {shootout && <a class="match-aggregate-band match-penalty-band"
      href={link(`/match/${m.id}`)}
      aria-label={`Tanda de penales: ${shootout.home} a ${shootout.away}`}>
      Tanda de penales: {shootout.home}–{shootout.away}
    </a>}
    {active && penalties?.penalties?.length ? <PenaltyIncidentLine match={m} snapshot={penalties} /> : null}
    {(active || ["FT", "AET", "PEN"].includes(m.status)) &&
      <LiveIncidentStrip match={m} snapshot={incidents} compact />}
    <MatchHighlightsLink match={m} />
    {active && <LiveRecentForm match={m} entry={form} />}
  </div>;
}

function MiniTable({ league }: { league: League | undefined }) {
  const { result } = useApi<Standing[]>(
    league ? `/api/leagues/${league.id}/standings` : null,
    60000,
  );
  if (!league || !result?.data.length) return null;
  const group = result.data[0].group;
  return (
    <article class="mini-table panel">
      <div class="panel-top">
        <h2>Posiciones</h2>
        <Icon name="cup" />
      </div>
      <div class="mini-caption">
        <strong data-no-translate>{league.name}</strong>
        <span>{group}</span>
      </div>
      <div class="mini-head">
        <span>Equipo</span>
        <span>PTS</span>
      </div>
      {result.data
        .filter((r) => r.group === group)
        .slice(0, 5)
        .map((r) => (
          <a class="mini-row" href={link(`/team/${r.team.id}`)}>
            <span class="rank">{r.rank}</span>
            <Badge team={r.team} />
            <span data-no-translate>{r.team.name}</span>
            <strong>{r.points}</strong>
          </a>
        ))}
      <a class="panel-link" href={link(`/table/${league.id}`)}>
        Ver tabla completa
      </a>
    </article>
  );
}

function MultiSportFocus({pick}:{pick:LiveSportPick}) {
  const {league,game}=pick;
  const nba = league.slug === "nba";
  const stamp = game.observed_at || game.updated_at;
  return <article class="focus-card" data-sport={league.slug} data-live="true" aria-label={`En foco: ${game.home} contra ${game.away}`}>
    <div class="focus-label"><span>EN FOCO</span><span class="live-pill">En juego</span></div>
    <a class="focus-competition" href={"#/sport/"+league.slug}>
      <span class="league-flag"><SportNavLogo slug={league.slug} fallback={league.symbol}/></span>
      <span class="focus-competition-copy">
        <strong data-no-translate>{nba ? league.name : game.league || league.name}</strong>
        {nba ? <span>{statusText(league.slug,game)}</span> : <span>{league.name}</span>}
      </span>
    </a>
    <div class="focus-score">
      <div><span class="team-badge"><TeamMark key={game.home+":"+(game.home_logo||"")} name={game.home} logo={game.home_logo} sport={league.slug} fallback={league.symbol}/></span><strong data-no-translate>{game.home}</strong></div>
      <div class="focus-score-display">{game.home_score??"—"}<span>:</span>{game.away_score??"—"}</div>
      <div><span class="team-badge"><TeamMark key={game.away+":"+(game.away_logo||"")} name={game.away} logo={game.away_logo} sport={league.slug} fallback={league.symbol}/></span><strong data-no-translate>{game.away}</strong></div>
    </div>
    {nba && game.nba && <div class="focus-nba-stats">
      <NBAPeriodScores game={game}/>
      <NBAScoringLeaders game={game}/>
    </div>}
    <div class="focus-footer">
      {nba && stamp && Number.isFinite(Date.parse(stamp))
        ? <span>Actualizado <time dateTime={stamp}>{hour(stamp,argentina)} (ARG)</time></span>
        : !nba && <span>{statusText(league.slug,game)}</span>}
      {nba && NBA_EVENT_ID.test(game.id) && <a href={`#/sport/nba/game-${game.id}`}>Estadísticas</a>}
      <a href={"#/tv/"+league.slug+"/"+encodeURIComponent(game.home)+"/"+encodeURIComponent(game.away)}>Dónde ver ↗</a>
    </div>
  </article>;
}

function FixturesView({
  league,
  leagues,
  tz,
  day,
  setDay,
}: {
  league?: League;
  leagues: League[];
  tz: string;
  day: string;
  setDay: (d: string) => void;
}) {
  // Show the entire matchday by default; Live stays as an optional filter.
  const [live, setLive] = useState(false),
    [page, setPage] = useState(0);
  // When entering another league, restore the all-matches default.
  useEffect(() => setLive(false), [league?.id]);
  useEffect(() => {
    setPage(0);
  }, [day, league?.id, live]);
  // Home must include the entire normal matchday (often 200+ games), not
  // silently hide Argentine / international fixtures behind a 35-game page.
  // Keep league-specific pages small for fast navigation on mobile.
  // API endpoint still caps each DB response at 300 and supports pagination.
  const pageSize = league ? 35 : 300;
  const { result, loading, error, retry } = useApi<Match[]>(
    `/api/fixtures?date=${day}&tz=${encodeURIComponent(tz)}&offset=${page * pageSize}&limit=${pageSize}${league ? `&league_id=${league.id}` : ""}${live ? "&live=true" : ""}`,
    live ? DISPLAY_REFRESH_MS : 10000,
  );
  // En foco usa los candidatos globales priorizados desde PostgreSQL,
  // no los primeros 300 por kickoff. Independiente de fecha, liga y página.
  const { result: focusCandidates } = useApi<{
    live: Match[]; upcoming: Match[];
  }>("/api/fixtures/focus", DISPLAY_REFRESH_MS);
  const { result: bocaResult } = useApi<Match>(
    !league && withinBocaFocusWindow(Date.now()) ? `/api/fixtures/${BANFIELD_BOCA_FIXTURE_ID}` : null,
    DISPLAY_REFRESH_MS,
  );
  const {result: liveForms} = useApi<LiveTeamForm[]>("/api/fixtures/live/form", 60000);
  const {result: livePenalties} = useApi<PenaltySnapshot[]>("/api/fixtures/live/incidents", 30000);
  const storedMatches = result?.data || [];
  const storedFocusFixtures = newestFootballFixtures([
    ...(focusCandidates?.data?.upcoming || []),
    ...(focusCandidates?.data?.live || []),
    ...storedMatches,
    ...(bocaResult?.data ? [bocaResult.data] : []),
  ]);
  const storedFriendly = storedFocusFixtures.find(m => m.id === ARGENTINA_URUGUAY_FIXTURE_ID);
  const now = Date.now();
  const providerDelayed = !!storedFriendly && !storedFriendly.resolution?.completed &&
    !FINAL_FOOTBALL_STATUSES.has(storedFriendly.status) &&
    (!LIVE.has(storedFriendly.status) || now - Date.parse(storedFriendly.updated_at) > 90_000);
  const friendlyBackup = useArgentinaUruguayBackup(
    !league && providerDelayed && now >= ARGENTINA_URUGUAY_KICKOFF &&
    now < ARGENTINA_URUGUAY_KICKOFF + 3 * 3600_000,
  );
  const backedUpFriendly = providerDelayed && storedFriendly && friendlyBackup &&
    (friendlyBackup.status === "FT" || now - Date.parse(friendlyBackup.updated_at) < 90_000) &&
    (friendlyBackup.status === "FT" || (friendlyBackup.elapsed ?? 0) >= (storedFriendly.elapsed ?? 0)) &&
    Date.parse(friendlyBackup.updated_at) > Date.parse(storedFriendly.updated_at)
    ? { ...storedFriendly, ...friendlyBackup, stale: false }
    : null;
  const matches = backedUpFriendly
    ? storedMatches.map(m => m.id === backedUpFriendly.id ? backedUpFriendly : m)
    : storedMatches;
  const focusFixtures = backedUpFriendly
    ? storedFocusFixtures.map(m => m.id === backedUpFriendly.id ? backedUpFriendly : m)
    : storedFocusFixtures;
  // Reserve the focus game once. Only the remaining games rotate in the widget.
  const liveSportGames = useLivePriorityGames(!league).slice();
  const focusIncidentMatch = selectSpotlight(focusFixtures, !league, true);
  // Senior football follows the permanent editorial order. If none is live,
  // use a confirmed game from another sport before considering youth football.
  const multiSportFocus = !league && (!focusIncidentMatch ||
    isDevelopmentLeague(focusIncidentMatch.league.name)) ? liveSportGames.shift() : undefined;
  const focusedNBA = multiSportFocus?.league.slug === "nba" ? multiSportFocus.game : undefined;
  const [, refreshSpotlight] = useState(0);
  const expiresAt = focusIncidentMatch && LIVE.has(focusIncidentMatch.status)
    ? liveSnapshotExpiresAt(focusIncidentMatch) : null;
  useEffect(() => {
    if (expiresAt === null) return;
    const timer = window.setTimeout(
      () => refreshSpotlight(value => value + 1), Math.max(0, expiresAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [expiresAt]);
  // Read stored incidents in one bounded batch.
  const incidentMatchIds = [...new Set([
    ...matches.map(m=>m.id),
    ...(focusIncidentMatch ? [focusIncidentMatch.id] : []),
    ...focusFixtures.filter(m => hasCurrentLiveScore(m)).slice(0,12).map(m=>m.id),
  ])].slice(0,350).sort((a,b)=>a-b);
  const {result:matchdayIncidents} = useApi<LiveIncidentSnapshot[]>(
    incidentMatchIds.length ? `/api/fixtures/incidents?ids=${incidentMatchIds.join(",")}` : null, 30000);
  const incidentsByFixture = new Map((matchdayIncidents?.data || []).map(row=>[row.fixture_id,row]));
  const penaltiesByFixture = new Map((livePenalties?.data || []).map(row=>[row.fixture_id,row]));
  const formByFixture = new Map((liveForms?.data || []).map(row => [row.fixture_id, row]));
  const spotlight = multiSportFocus ? undefined : focusIncidentMatch,
    interMiamiFocus = spotlight && isInterMiamiMatch(spotlight) ? spotlight : undefined,
    // Este orden es editorial (torneos y popularidad aproximada), no
    // una estimación de ventas ni una medición de audiencia.
    // Show important matches already in progress ABOVE all the scheduled
    // matches even when 'Todos' is selected. Include global live candidates
    // so timezone / date-window pagination cannot hide marquee games.
    featuredLive = (() => {
      if(league || page!==0 || live) return [] as Match[];
      return focusFixtures
        .filter(m=>hasCurrentLiveScore(m) && isFeaturedLeague(m.league_id,m.league.name))
        .sort((a,b)=>leaguePriority(a.league_id,a.league.country,a.league.name) -
                      leaguePriority(b.league_id,b.league.country,b.league.name)
          || focusPriority(b)-focusPriority(a)
          || a.kickoff.localeCompare(b.kickoff) || a.id-b.id)
        .slice(0,12);
    })(),
    featuredIds = new Set(featuredLive.map(m=>m.id)),
    groups = new Map<number, Match[]>();
  for (const m of matches.filter(m => !featuredIds.has(m.id)))
    groups.set(m.league_id, [...(groups.get(m.league_id) || []), m]);
  const leagueOrder = (id: number) => {
    const leagueRow=groups.get(id)?.[0]?.league || leagues.find(l=>l.id===id);
    return leaguePriority(id,leagueRow?.country,leagueRow?.name);
  };
  const sorted = [...groups].sort((a, b) => live
    ? leagueOrder(a[0]) - leagueOrder(b[0])
      || Math.max(...b[1].map(focusPriority)) - Math.max(...a[1].map(focusPriority))
    : leagueOrder(a[0]) - leagueOrder(b[0])
      || Number(b[1].some(m=>LIVE.has(m.status))) -
        Number(a[1].some(m=>LIVE.has(m.status)))
      || a[1][0].league.name.localeCompare(b[1][0].league.name,"es"));
  return (
    <>
      <div class={"content-columns" + (!league ? " home-content-columns" : "")}>
        <section class="main-column">
          {/* F1 encabeza la portada durante cada sesión; En foco conserva su lugar al finalizar. */}
          {!league && <div class="mobile-home-focus">
            {spotlight ? <Focus match={spotlight} tz={tz} incidents={incidentsByFixture.get(spotlight.id)} /> : multiSportFocus ? <MultiSportFocus pick={multiSportFocus}/> : <div class="focus-placeholder panel" role="status"><strong>En foco</strong><p>{loading ? "Buscando partidos en vivo…" : "No hay partidos en vivo confirmados en este momento."}</p>{!loading && <a class="panel-link" href="/partidos-hoy/">Ver los partidos de hoy ↗</a>}</div>}
          </div>}
          {league ? (
            <LeagueHeader league={league} view="league" />
          ) : (
            <div class="home-match-heading">
              <div class="view-heading home-match-title">
                <div>
                  <span class="eyebrow">{live ? "EN VIVO AHORA" : "LA JORNADA"}</span>
                  <h1>{live ? "Partidos en vivo" : "Resultados Deportivos en Vivo y Marcadores en Directo"}</h1>
                </div>
                <span class="today-label">
                  {shortDate(day + "T12:00:00Z", tz)}
                </span>
              </div>
              <LivePriorityWidget games={liveSportGames} />
            </div>
          )}
          {league?.id === 128 && league.season === 2026 && <a class="panel clausura-league-link" href={CLAUSURA_PLAYOFFS}>
            Cuadro de playoffs del Torneo Clausura 2026 <span aria-hidden="true">↗</span>
          </a>}
           {league && <LeagueRecent id={league.id} season={league.season} />}
          {!league && <nav class="clausura-shortcuts-nav" aria-label="Competiciones principales">
            <ClausuraShortcut />
            <div class="argentina-conmebol-shortcuts">
              {LATENTE_PRIMARY_LEAGUES.filter(item=>leagues.some(l=>l.id===item.id))
                .map(item=><a href={link(`/league/${item.id}`)} key={item.id}>
                  {item.label}
                </a>)}
            </div>
          </nav>}
          {!league && !loading && matches.length === 0 && <DeferredSection minHeight={420} label="Resultados multideporte"><MultisportHome focusedNBA={focusedNBA} /></DeferredSection>}
          <div class="match-controls" aria-label="Filtrar partidos">
            <div class="segmented">
              <button aria-pressed={live} class={live ? "active" : ""}
                onClick={() => setLive(true)}>
                <span class="live-dot" />
                En vivo {live && <span>{result?.meta.total ?? "—"}</span>}
              </button>
              <button aria-pressed={!live} class={!live ? "active" : ""}
                onClick={() => setLive(false)}>
                Todos los partidos
              </button>
            </div>
            <span class="zone-note">{tz === argentina ? "Hora argentina" : "Tu hora local"}</span>
          </div>
          {!live && <DatePicker day={day} setDay={setDay} tz={tz} />}
          {featuredLive.length > 0 && <section class="live-highlights live-major-first"
             aria-label="Partidos importantes en vivo">
            <div class="live-highlights-heading">
              <h2><span aria-hidden="true">🔴</span> En vivo · competiciones principales</h2>
              <span>Copas internacionales y ligas principales</span>
            </div>
            <div class="match-group panel">
              {featuredLive.map(m => <MatchListing key={m.id}
                match={m} tz={tz} featured
                showWatchLink={m.id !== ARGENTINA_URUGUAY_FIXTURE_ID || m.id !== spotlight?.id}
                form={formByFixture.get(m.id)}
                penalties={penaltiesByFixture.get(m.id)}
                incidents={incidentsByFixture.get(m.id)} />)}
            </div>
          </section>}
          {!league && interMiamiFocus && LIVE.has(interMiamiFocus.status) && <section
            class="inter-miami-live-focus" aria-label="Inter Miami destacado en vivo">
            <MessiGoalTracker match={interMiamiFocus}/>
          </section>}

          {error && <ErrorBox error={error} retry={retry} />}
          {loading && <Loading />}
          {!loading && !error && matches.length === 0 && (
            <Empty
              title={
                live
                  ? "No hay partidos en juego"
                  : "Sin partidos para esta fecha"
              }
            >
              {result?.meta.mode === "demo"
                ? "La demostración incluye ayer, hoy y los próximos dos días."
                : "Probá otra fecha o liga. Solo se muestran las temporadas y partidos ya sincronizados."}
            </Empty>
          )}

          {sorted.map(([id, rows]) => (
            <article class="match-group panel">
              <header class="league-bar">
                <LeagueLogo league={rows[0].league} />
                <a href={link(`/league/${id}`)}>
                  <strong>{argentinaLeagueName(rows[0].league)}</strong>
                  {isTopFlightLeague(id)&&<small class="elite-league-label">Primera división destacada</small>}
                  <span>
                    {cn(rows[0].league.country)} · {rows.length} partidos
                  </span>
                </a>
                <a class="table-link" href={link(`/table/${id}`)}>
                  Tabla
                  <Icon name="right" />
                </a>
              </header>
              {[...rows].sort((a,b) =>
                Number(LIVE.has(b.status))-Number(LIVE.has(a.status)) ||
                (LIVE.has(a.status)&&LIVE.has(b.status) ?
                   focusPriority(b)-focusPriority(a) : 0) ||
                a.kickoff.localeCompare(b.kickoff) || a.id-b.id)
                .map(m => <MatchListing key={m.id}
                  match={m} tz={tz}
                  showWatchLink={!!league || m.id !== ARGENTINA_URUGUAY_FIXTURE_ID || m.id !== spotlight?.id}
                  form={formByFixture.get(m.id)}
                  penalties={penaltiesByFixture.get(m.id)}
                  incidents={incidentsByFixture.get(m.id)} />)}
            </article>
          ))}
          {(result?.meta.total || 0) > pageSize && (
            <div class="pagination">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                Anterior
              </button>
              <span>Página {page + 1}</span>
              <button
                disabled={(page + 1) * pageSize >= (result?.meta.total || 0)}
                onClick={() => setPage((p) => p + 1)}
              >
                Siguiente
              </button>
            </div>
          )}
          {!league && matches.length > 0 && <DeferredSection minHeight={420} label="Resultados multideporte"><MultisportHome focusedNBA={focusedNBA} /></DeferredSection>}
          <Updated meta={result?.meta} />
          {!league && <small class="home-score-attribution">Fuentes complementarias: <a href="https://sportscore.com/" target="_blank" rel="noopener noreferrer">Powered by SportScore</a> · <a href="https://www.thesportsdb.com/" target="_blank" rel="noopener noreferrer">TheSportsDB</a></small>}
        </section>
        <aside class={"right-column" + (!league ? " home-right-column" : "")} aria-label="Resumen de la jornada e históricos">
          {!league && <F1LiveTiming compact homePlacement="desktop"/>}
          {league?.id !== 253 && spotlight && <Focus match={spotlight} tz={tz} incidents={incidentsByFixture.get(spotlight.id)} />}
          {!league && multiSportFocus && <MultiSportFocus pick={multiSportFocus}/>}
          {!league && !spotlight && !multiSportFocus && !loading && <div class="focus-placeholder panel" role="status"><strong>En foco</strong><p>No hay partidos en vivo confirmados en este momento.</p><a class="panel-link" href="/partidos-hoy/">Ver los partidos de hoy ↗</a></div>}
          {!league && <Suspense fallback={null}><LatenteNotas /></Suspense>}
          {!league && <Suspense fallback={null}><SeatflipPromo /></Suspense>}
          {!league && <HeardNotHurtPromo />}
          {!league && <AdsterraDisplayBanner viewport="desktop" />}
          {!league && <AdsterraDisplayBanner viewport="mobile" />}
          {league && <MiniTable league={league} />}
          {league && <Suspense fallback={null}><LatenteNotas sport={league.id === 253 ? "mls" : "futbol"} fallback={<LatenteNews sport="futbol" compact vertical />} /></Suspense>}
          {!league && <AdPlacement placement="side" />}
          {!league && <a class="f1-home-feature panel" href={link("/sport/f1")}
            aria-label="Abrir Fórmula 1, campeonato 2026 y campeones históricos">
            <span class="f1-home-icon" aria-hidden="true"><SportNavLogo slug="f1" fallback="F1"/></span>
            <span class="f1-home-copy">
              <span class="eyebrow">LATENTE · AUTOMOVILISMO</span>
              <strong>Fórmula 1 · Pilotos y constructores</strong>
              <small>Clasificaciones 2026, fotos, calendario y campeones históricos</small>
            </span>
            <span class="f1-home-arrow" aria-hidden="true">↗</span>
          </a>}
          {!league && <a class="f1-home-mobile-link" href={link("/sport/f1")}>
            <SportNavLogo slug="f1" fallback="F1"/>
            <span class="f1-home-mobile-copy">F1 · Posiciones, fotos y campeones históricos</span>
            <span class="f1-home-mobile-arrow" aria-hidden="true">↗</span>
          </a>}
          {!league && <DeferredSection minHeight={500} label="Campeones de Fórmula 1"><F1Champions compact/></DeferredSection>}
          {!league && <DeferredSection minHeight={360} label="Deportes de combate"><CombatSportsPanel compact/></DeferredSection>}
          {!league && (
            <DeferredSection minHeight={1200} label="Históricos del fútbol">
            <div class="home-historics" aria-label="Tablas históricas del fútbol">
              <div class="view-heading home-historics-heading">
                <div><span class="eyebrow">EL ARCHIVO DE LATENTE</span><h2>Históricos del fútbol</h2></div>
              </div>
              <nav class="home-historics-jumps" aria-label="Ir a una tabla histórica">
                <a class="legends-nav-shortcut" href="#/legends">⚽ Ficha de Messi y comparación de leyendas ↗</a>
                <button type="button" onClick={() => document.getElementById("goleadores-historicos")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Goleadores</button>
                <button type="button" onClick={() => document.getElementById("copas-clubes")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Copas internacionales</button>
                <button type="button" onClick={() => document.getElementById("copas-selecciones")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Selecciones</button>
              </nav>
              <WorldScorersSection/>
              <ClubHonours/>
              <NationalHonours/>
            </div>
            </DeferredSection>
          )}
          <div class="quiet-note">
            <Icon name="refresh" />
            <div>
              <strong>Los resultados se actualizan solos</strong>
              <p>
                Los marcadores se consultan automáticamente. La frescura depende
                de la cobertura y del plan de datos.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

function ActivityNewsLayout({sport,children}:{sport:string;children:ComponentChildren}) {
  return <div class="activity-news-layout">
    <div class="activity-news-main">{children}</div>
    <aside class="activity-news-rail" aria-label="Noticias Latente de la actividad">
      <Suspense fallback={null}><LatenteNotas key={sport} sport={sport} fallback={<LatenteNews key={sport} sport={sport} compact vertical />} /></Suspense>
    </aside>
  </div>;
}

function Form({ value }: { value: string | null }) {
  return (
    <span
      class="form"
      aria-label={
        value
          ? `Últimos resultados: ${value
              .split("")
              .map(
                (c) => ({ W: "ganado", D: "empatado", L: "perdido" })[c] || c,
              )
              .join(", ")}`
          : "Sin datos"
      }
    >
      {value
        ? value
            .slice(-5)
            .split("")
            .map((c) => (
              <i class={`form-${c}`}>
                {({ W: "G", D: "E", L: "P" } as Record<string, string>)[c] || c}
              </i>
            ))
        : "—"}
    </span>
  );
}
function TableView({ league }: { league: League }) {
  const [season, setSeason] = useState(league.season);
  const { result, loading, error, retry } = useApi<Standing[]>(
    `/api/leagues/${league.id}/standings?season=${season}`,
    DISPLAY_REFRESH_MS,
  );
  // Current Clausura and prior Apertura need explicit ordering. A generic
  // "Group A" without phase cannot be confirmed as current Clausura; disclose.
  const argentina2026=league.id===128 && season===2026;
  const groups = [...new Set(result?.data.map((r) => r.group) || [])]
    .sort((a,b)=>a.localeCompare(b,"es"));
  const stages=argentina2026 ? [
    {key:"clausura",title:"Torneo Clausura 2026 · actual",
     groups:groups.filter(g=>!/apertura/i.test(g)),
     official:"https://www.ligaprofesional.ar/torneo-clausura-mercado-libre-2026/"},
    {key:"apertura",title:"Torneo Apertura 2026 · archivo",
     groups:groups.filter(g=>/apertura/i.test(g)),
     official:"https://www.ligaprofesional.ar/torneo-apertura-2026/"},
  ] : [{key:"general",title:"",groups,official:""}];
  const ascensoAverage = lowerLeagueCode(league);
  return (
    <>
      <LeagueHeader
        league={league}
        view="table"
        season={season}
        setSeason={setSeason}
      />
      {argentina2026 && <p class="coverage-notice" role="note">
        <strong>Clausura 2026 primero, Apertura 2026 debajo.</strong> La etapa se
        distingue cuando está identificada por el proveedor. Si devuelve
        solo «Grupo A/B», esa tabla se muestra con advertencia y no se
        atribuye oficialmente al Clausura.
      </p>}
      {league.id===128 && <a class="argentina-cup-zone-link" href={link("/annual/128")}>
        <span>🏆 Libertadores y Sudamericana · ver tabla anual 2026</span>
        <small>Las copas no se asignan por la Zona A/B del Clausura. Ver las posiciones orientativas de la tabla anual.</small>
      </a>}
      {ascensoAverage && <a class="ascenso-promedios-quick-link" href={link(`/promedios/${league.id}`)}>
        <span>📊 Ver promedios PTS/PJ</span>
        <small>{ascensoAverage==="d"
          ? "Primera D · archivo hasta 2023"
          : "Puntos por partido · indicador estadístico (no descenso oficial)"}</small>
      </a>}
      {error && <ErrorBox error={error} retry={retry} />}
      {result?.meta.recent_results_pending && !result.meta.provisional && (
        <div class="coverage-notice" role="status">
          <strong>Resultado reciente pendiente de reflejarse.</strong>
          El marcador ya fue importado, pero el último dato de posiciones
          es anterior. La clasificación oficial se vuelve a consultar en
          el próximo turno disponible del cron de 10 minutos.
        </div>
      )}
      {result?.meta.provisional && (
        <div class="coverage-notice" role="note">
          <strong>Tabla parcial, no oficial.</strong> Calculada con {result.meta.matches_used ?? 0} partidos terminados disponibles en Latente. Puede faltar gran parte de la temporada, equipos y descuentos de puntos.
        </div>
      )}
      {league.country==="Argentina" && result?.data.length ? <ZoneLegend
        note="Los colores indican zonas según el reglamento y la clasificación recibida; no implican ascensos, clasificación o descensos definitivos antes del cierre oficial."/> : null}
      {loading ? (
        <Loading />
      ) : !result?.data.length ? (
        <Empty title="Todavía no hay una tabla disponible">
          {result?.meta.coverage === false
            ? "El proveedor no ofrece posiciones para esta competición."
            : "Puede tratarse de una copa eliminatoria o de datos pendientes de sincronización."}
        </Empty>
      ) : (
        stages.map((stage) => (
          <section class="argentina-standings-stage" key={stage.key}>
            {argentina2026 && <div class="argentina-standings-stage-heading">
              <h2>{stage.title}</h2>
              <a href={stage.official} target="_blank" rel="noopener noreferrer">
                Consultar Liga Profesional ↗
              </a>
            </div>}
            {stage.groups.length===0 && argentina2026 && <p class="coverage-notice">
              No hay posiciones de esta etapa identificadas por el proveedor.
              Consultá la clasificación oficial de la Liga Profesional.
            </p>}
            {stage.groups.map((group) => (
          <article class="panel standings-panel">
            {argentina2026 && !/clausura|apertura/i.test(group) &&
              <p class="coverage-notice">Etapa no identificada por la fuente:
                las posiciones de este grupo requieren verificación en LPF.</p>}
            <div class="panel-top">
              <h2>{group}</h2>
              <span>{season}</span>
            </div>
            <div
              class="table-scroll"
              tabIndex={0}
              role="region"
              aria-label={`Tabla ${group}`}
            >
              <table>
                <caption class="sr-only">
                  Posiciones de {league.name}, {group}, temporada {season}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col" class="club-cell">
                      Equipo
                    </th>
                    {[
                      "PTS",
                      "PJ",
                      ...(ascensoAverage ? ["PTS/PJ"] : []),
                      "G",
                      "E",
                      "P",
                      "GF",
                      "GC",
                      "DIF",
                      "Últimos 5",
                    ].map((x) => (
                      <th scope="col">{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.data
                    .filter((r) => r.group === group)
                    .map((r) => {
                      const zone=argentinePositionZone(league,season,r,
                        result.data.filter(x=>x.group===group),Boolean(result.meta.provisional));
                      return <tr key={r.team.id} class={zone?`table-zone-row table-zone-row--${zone.tone}`:undefined}>
                        <td class="rank">{r.rank}</td>
                        <th scope="row" class="club-cell">
                          <a href={link(`/team/${r.team.id}`)}>
                            <Badge team={r.team} />
                            <span data-no-translate>{r.team.name}</span>
                          </a>
                          <ZoneTag zone={zone}/>
                          {r.description && <small>{r.description}</small>}
                        </th>
                        <td class="points">{r.points}</td>
                        <td>{r.played}</td>
                        {ascensoAverage && <td class="ascenso-ppg-cell"
                          title="Puntos divididos por partidos jugados; no es un promedio oficial de descenso">
                          {r.played>0 && Number.isFinite(r.points)
                            ? (r.points/r.played).toLocaleString(uiLocale(),
                                {minimumFractionDigits:3,maximumFractionDigits:3})
                            : "—"}
                        </td>}
                        <td>{r.won}</td>
                        <td>{r.drawn}</td>
                        <td>{r.lost}</td>
                        <td>{r.goals_for}</td>
                        <td>{r.goals_against}</td>
                        <td>
                          {r.difference > 0 ? "+" : ""}
                          {r.difference}
                        </td>
                        <td>
                          <Form value={r.form} />
                        </td>
                      </tr>;
                    })}
                </tbody>
              </table>
            </div>
          </article>
            ))}
          </section>
        ))
      )}
      {argentina2026 && <div class="argentina-annual-inline">
        <ArgentinaAnnual/>
      </div>}
      <CompetitionRulesPanel sport="football" format={league.kind?.toLowerCase()==="league"?"league":"groups"}
        season={season} leagueId={league.id}/>
      <p class="table-key">
        PTS: puntos · PJ: jugados · {ascensoAverage
          ? "PTS/PJ: puntos por partido, estadística informativa (no determina descensos) · "
          : ""}G/E/P: ganados, empatados y perdidos ·
        GF/GC: goles a favor y en contra · DIF: diferencia.
      </p>
      <Updated meta={result?.meta} />
    </>
  );
}

function ScorersView({ league }: { league: League }) {
  const [season, setSeason] = useState(league.season);
  const { result, loading, error, retry } = useApi<Scorer[]>(
    `/api/leagues/${league.id}/scorers?season=${season}`,
    DISPLAY_REFRESH_MS,
  );
  return (
    <>
      <LeagueHeader
        league={league}
        view="scorers"
        season={season}
        setSeason={setSeason}
      />
      {result?.meta.quality_issue && <div class="coverage-notice" role="alert">
        <strong>Ranking temporalmente oculto.</strong> El proveedor devolvió datos inconsistentes:
        {" "}{result.meta.quality_issue}. Se mostrará cuando exista una tabla confiable.
      </div>}
      {result?.meta.provisional && <div class="coverage-notice" role="note">
        <strong>Goleadores parciales, no oficiales.</strong> Solo se contabilizan los autores
        verificados en {result.meta.matches_used ?? 0} partidos con eventos importados.
        Pueden faltar encuentros y jugadores; los autogoles no suman al ranking.
      </div>}
      {error && <ErrorBox error={error} retry={retry} />}
      {loading ? (
        <Loading />
      ) : !result?.data.length ? (
        <Empty title="Sin goleadores disponibles">
          {result?.meta.quality_issue
            ? "La tabla recibida no pasó los controles de integridad; no se publican cifras incompletas como oficiales."
            : result?.meta.coverage === false
              ? "Esta competición no tiene cobertura de goleadores."
              : "Las estadísticas aparecerán al completar la sincronización."}
        </Empty>
      ) : (
        <article class="panel">
          <div class="panel-top">
            <h2>La carrera por el gol</h2>
            <span>{season}</span>
          </div>
          <div
            class="table-scroll"
            role="region"
            tabIndex={0}
            aria-label="Tabla de goleadores"
          >
            <table class="scorers-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col" class="club-cell">
                    Jugador
                  </th>
                  <th scope="col">Goles</th>
                  <th scope="col">Asist.</th>
                  <th scope="col">PJ</th>
                  <th scope="col">Penales</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((r) => (
                  <tr key={`${r.player_id}-${r.team.id}`}>
                    <td class="rank">{r.rank}</td>
                    <th scope="row" class="club-cell">
                      <div class="player">
                        <Badge team={r.team} />
                        <div>
                          <span data-no-translate>{r.name}</span>
                          <a
                            class="player-team"
                            href={link(`/team/${r.team.id}`)}
                          >
                            <span data-no-translate>{r.team.name}</span>
                          </a>
                        </div>
                      </div>
                    </th>
                    <td class="goal-count">{r.goals}</td>
                    <td>{number(r.assists)}</td>
                    <td>{number(r.appearances)}</td>
                    <td>{number(r.penalties)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      )}
      <p class="table-key">
        Ranking y estadísticas informados por el proveedor. Un jugador
        transferido puede tener registros por equipo.
      </p>
      <Updated meta={result?.meta} />
    </>
  );
}


type AssistLeader = {
  player_id:number; name:string; team_id:number; team:string;
  assists:number; goals:number|null; appearances:number|null; rank:number;
};
function AssistsView({ league }: {league:League}) {
  const [season,setSeason]=useState(league.season);
  const {result,loading,error,retry}=useApi<AssistLeader[]>(
    `/api/leagues/${league.id}/assists?season=${season}`, DISPLAY_REFRESH_MS);
  return <>
    <LeagueHeader league={league} view="assists" season={season} setSeason={setSeason}/>
    <div class="panel-top"><h2>Máximos asistidores · {league.name}</h2><span>{season}</span></div>
    {error&&<ErrorBox error={error} retry={retry}/>}
    {loading?<Loading/>:!result?.data.length?
      <Empty title="Asistencias no disponibles">API-Football todavía no importó el ranking o la competición no ofrece estos datos.</Empty>:
      <div class="panel table-scroll" tabIndex={0} role="region" aria-label="Tabla de máximos asistidores">
        <table class="scorers-table"><thead><tr>
          <th>#</th><th>Jugador / club</th><th>Asist.</th><th>Goles</th><th>PJ</th>
        </tr></thead><tbody>
          {result.data.map((row)=><tr key={`${row.player_id}-${row.team_id}`}>
            <td class="rank">{row.rank}</td>
            <th scope="row" class="club-cell"><span class="sport-team-inline">
              <img alt="" loading="lazy" src={`https://media.api-sports.io/football/teams/${row.team_id}.png`} onError={e=>{e.currentTarget.style.display="none";}}/>
              <span><span data-no-translate>{row.name}</span><small class="player-team"><span data-no-translate>{row.team}</span></small></span>
            </span></th>
            <td class="goal-count">{row.assists}</td><td>{row.goals??"—"}</td><td>{row.appearances??"—"}</td>
          </tr>)}
        </tbody></table>
      </div>}
    <p class="updated">Asistencias oficiales registradas por API-Football. Los jugadores sin datos de asistencias no se completan con estimaciones.</p>
    <Updated meta={result?.meta}/>
  </>;
}

function TeamsView({ league }: { league: League }) {
  const [query, setQuery] = useState(""),
    [season, setSeason] = useState(league.season);
  const { result, loading, error, retry } = useApi<Team[]>(
    `/api/teams?league_id=${league.id}&season=${season}`,
  );
  const teams = (result?.data || []).filter((t) =>
    t.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .includes(
        query
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase(),
      ),
  );
  return (
    <>
      <LeagueHeader
        league={league}
        view="teams"
        season={season}
        setSeason={setSeason}
      />
      <label class="search team-search">
        <Icon name="search" />
        <input
          placeholder="Buscar equipo"
          aria-label="Buscar equipo"
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
      </label>
      {error && <ErrorBox error={error} retry={retry} />}
      {loading ? (
        <Loading />
      ) : !teams.length ? (
        <Empty title="No encontramos equipos">
          Probá otro nombre o esperá a la primera sincronización.
        </Empty>
      ) : (
        <div class="teams-grid">
          {teams.map((t) => (
            <a class="team-card panel" href={link(`/team/${t.id}`)}>
              <Badge team={t} large />
              <h2><span data-no-translate>{t.name}</span></h2>
              <p>{t.city || cn(t.country || league.country)}</p>
              <span>
                Ver equipo <Icon name="right" />
              </span>
            </a>
          ))}
        </div>
      )}
    </>
  );
}

function TeamView({ id, tz }: { id: number; tz: string }) {
  const { result, loading, error, retry } = useApi<TeamDetail>(
    `/api/teams/${id}`,
    DISPLAY_REFRESH_MS,
  );
  const t = result?.data;
  return (
    <>
      <a class="back-link" href="#/">
        <Icon name="left" />
        Volver a partidos
      </a>
      {error && <ErrorBox error={error} retry={retry} />}
      {loading ? (
        <Loading />
      ) : (
        t && (
          <>
            <div class="team-heading">
              <Badge team={t} large />
              <div>
                <span class="eyebrow">{cn(t.country || "Equipo")}</span>
                <h1><span data-no-translate>{t.name}</span></h1>
              </div>
            </div>
            <div class="team-facts">
              <div>
                <span>Fundación</span>
                <strong>{number(t.founded)}</strong>
              </div>
              <div>
                <span>Estadio</span>
                <strong>{t.venue || "Sin información"}</strong>
              </div>
              <div>
                <span>Ciudad</span>
                <strong>{t.city || "—"}</strong>
              </div>
              <div>
                <span>Capacidad</span>
                <strong>{t.capacity?.toLocaleString(uiLocale()) || "—"}</strong>
              </div>
            </div>
            {[
              ["Próximos partidos", t.upcoming],
              ["Últimos partidos", t.recent],
            ].map(([title, items]) => (
              <section class="team-section">
                <h2>{title as string}</h2>
                {(items as Match[]).length ? (
                  <div class="panel">
                    {(items as Match[]).map((m) => (
                      <MatchRow match={m} tz={tz} withDate />
                    ))}
                  </div>
                ) : (
                  <Empty title="No hay partidos sincronizados" />
                )}
              </section>
            ))}
          </>
        )
      )}
    </>
  );
}

const statisticLabels: Record<string, string> = {
  "Shots on Goal": "Tiros al arco", "Shots off Goal": "Tiros afuera",
  "Total Shots": "Tiros totales", "Blocked Shots": "Tiros bloqueados",
  "Shots insidebox": "Tiros dentro del área", "Shots outsidebox": "Tiros fuera del área",
  "Fouls": "Faltas", "Corner Kicks": "Córners", "Offsides": "Fuera de juego",
  "Ball Possession": "Posesión", "Yellow Cards": "Tarjetas amarillas",
  "Red Cards": "Tarjetas rojas", "Goalkeeper Saves": "Atajadas",
  "Total passes": "Pases", "Passes accurate": "Pases precisos",
  "Passes %": "Precisión de pases", "expected_goals": "Goles esperados (xG)",
  "goals_prevented": "Goles evitados",
};

function MatchStats({ match }: { match: Match }) {
  const { result, loading, error, retry } = useApi<MatchStatistics[]>(
    `/api/fixtures/${match.id}/statistics`,
  );
  const home = result?.data.find((row) => row.team.id === match.home.id)?.statistics || [];
  const away = result?.data.find((row) => row.team.id === match.away.id)?.statistics || [];
  const types = [...new Set([...home, ...away].map((row) => row.type))];
  return (
    <article class="panel match-statistics">
      <h2>Estadísticas del partido</h2>
      <p class="updated">Vista actualizada cada 5 s · disponibilidad según el proveedor</p>
      {error && <ErrorBox error={error} retry={retry} />}
      {loading ? <Loading /> : types.length ? (
        <>
          <table>
            <caption class="sr-only">Comparación de estadísticas entre los dos equipos</caption>
            <thead><tr><th scope="col"><span data-no-translate>{match.home.name}</span></th><th scope="col">Estadística</th><th scope="col"><span data-no-translate>{match.away.name}</span></th></tr></thead>
            <tbody>{types.map((type) => (
              <tr key={type}>
                <td>{home.find((row) => row.type === type)?.value ?? "—"}</td>
                <th scope="row">{statisticLabels[type] || type}</th>
                <td>{away.find((row) => row.type === type)?.value ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
          <Updated meta={result?.meta} />
        </>
      ) : !error && (
        <Empty title={result?.meta.coverage === false ? "Sin cobertura estadística" : "Todavía no hay estadísticas"}>
          {result?.meta.mode === "demo" ? "Las estadísticas reales se habilitarán al conectar el proveedor." : "Aparecerán cuando el proveedor publique datos de este partido. Los valores ausentes no se cuentan como cero."}
        </Empty>
      )}
    </article>
  );
}

function MatchView({ id, tz }: { id: number; tz: string }) {
  const { result, loading, error, retry } = useApi<Match>(
    `/api/fixtures/${id}`,
    DISPLAY_REFRESH_MS,
  );
  const m = result?.data;
  const shootout = m ? verifiedShootout(m) : null;
  const returnTo = location.hash === `#/match/${id}/highlights`
    ? routeOrigin(`/match/${id}/highlights`)
    : routeOrigin(`/match/${id}`);
  return (
    <>
      <a class="back-link" href={link(returnTo)}>
        <Icon name="left" />
        Volver a partidos
      </a>
      {error && <ErrorBox error={error} retry={retry} />}
      {loading ? (
        <Loading />
      ) : (
        m && (
          <>
            <article class="detail-score panel">
              <ShareActions title={`${m.home.name} vs ${m.away.name} · ${m.league.name} · Latente`}
                path={`/#/match/${m.id}`} kind="partido" />
              <a class="eyebrow" href={link(`/league/${m.league_id}`)}>
                <LeagueLogo league={m.league} /> <span data-no-translate>{m.league.name}</span> · {cn(m.league.country)}
              </a>
              <p>
                {m.round || "Partido"} · {shortDate(m.kickoff, tz)} ·{" "}
                {hour(m.kickoff, tz)}
              </p>
              <div class="big-score">
                <a href={link(`/team/${m.home.id}`)}>
                  <Badge team={m.home} large />
                  <h1 data-no-translate>{m.home.name}</h1>
                </a>
                <div>
                  <strong>
                    {number(m.home_goals)} <em>:</em> {number(m.away_goals)}
                  </strong>
                  <span class={LIVE.has(m.status) && !m.stale ? "live-text" : ""}>
                    {LIVE.has(m.status) && m.stale ? "Sin confirmación reciente" :
                      labels[m.status] || `${m.elapsed ?? "—"}′`}
                  </span>
                </div>
                <a href={link(`/team/${m.away.id}`)}>
                  <Badge team={m.away} large />
                  <h1 data-no-translate>{m.away.name}</h1>
                </a>
              </div>
              {LIVE.has(m.status) && m.stale && (
                <div class="notice warning" role="status">
                  <strong>Marcador desactualizado</strong>
                  <span>La última copia recibida es de
                    {" "}{new Date(m.updated_at).toLocaleString(uiLocale(),
                      {day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}.
                    No se puede confirmar el estado actual del encuentro:
                    puede faltar cuota del proveedor o cobertura del partido.
                  </span>
                </div>
              )}
              {shootout && <p class="detail-penalties">Tanda de penales: {shootout.home}–{shootout.away}</p>}
              <MatchDecisionNote match={m}/>
              <a class="watch-detail-link" href={link(`/tv/${m.id}`)}>📺 Dónde ver · Guía por país</a>
              <Updated meta={result.meta} />
            </article>
            <MatchMediaTabs key={m.id} match={m}/>
            <div class="team-facts">
              <div>
                <span>Estadio</span>
                <strong>{m.venue || "Sin información"}</strong>
              </div>
              <div>
                <span>Árbitro</span>
                <strong>{m.referee || "Sin información"}</strong>
              </div>
              <div>
                <span>Temporada</span>
                <strong>{m.season}</strong>
              </div>
            </div>
            {Object.keys(m.score).length > 0 && (
              <article class="panel score-breakdown">
                <h2>Marcador por período</h2>
                {Object.entries(m.score).map(([period, value]) => (
                  <div>
                    <span>
                      {(
                        {
                          halftime: "Entretiempo",
                          fulltime: "Tiempo reglamentario",
                          extratime: "Prórroga",
                          penalty: "Penales",
                        } as Record<string, string>
                      )[period] || period}
                    </span>
                    <strong>
                      {number(value?.home)} : {number(value?.away)}
                    </strong>
                  </div>
                ))}
              </article>
            )}
            <Suspense fallback={<Loading />}><WatchGuide initialSport={/copa argentina|liga profesional/i.test(m.league.name) ? "argentina" : /libertadores|sudamericana/i.test(m.league.name) ? "libertadores" : /champions/i.test(m.league.name) ? "champions" : /la liga|laliga/i.test(m.league.name) ? "laliga" : "argentina"} /></Suspense>
            <CompetitionRulesPanel sport="football"
              format={m.resolution?.standings_effect==="none"?"knockout":"league"}
              season={m.season} leagueId={m.league_id}/>
            <MatchStats match={m} />
          </>
        )
      )}
    </>
  );
}

function LeaguesView({ leagues }: { leagues: League[] }) {
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(35);
  useEffect(() => setVisible(35), [query]);
  const list = leagues.filter((l) =>
    `${l.name} ${cn(l.country)}`.toLowerCase().includes(query.toLowerCase()),
  ).sort((a,b)=>leaguePriority(a.id,a.country)-leaguePriority(b.id,b.country)||
    a.name.localeCompare(b.name,"es"));
  return (
    <>
      <div class="view-heading">
        <div>
          <span class="eyebrow">EL MAPA DEL FÚTBOL</span>
          <h1>Ligas y copas</h1>
        </div>
        <span class="season-tag">{leagues.length} torneos</span>
      </div>
      <label class="search team-search">
        <Icon name="search" />
        <input
          aria-label="Buscar liga"
          placeholder="Buscar una liga o un país"
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
      </label>
      <div class="leagues-grid">
        {list.slice(0, visible).map((l) => (
          <a class="league-card panel" href={link(`/league/${l.id}`)}>
            <LeagueLogo league={l} />
            <div>
              <span class="eyebrow">{cn(l.country)}</span>
              <h2>{l.name}</h2>
              <p>Temporada {l.season}</p>
            </div>
            <Icon name="right" />
          </a>
        ))}
      </div>
      {list.length > visible && (
        <button class="panel-link" onClick={() => setVisible((n) => n + 35)}>
          Mostrar más ligas ({visible} de {list.length})
        </button>
      )}
      {!list.length && (
        <Empty title="No hay ligas disponibles">
          Revisá la búsqueda o el estado de la sincronización.
        </Empty>
      )}
    </>
  );
}

/** Contexto de partido multideporte, sin atribuir derechos de transmisión. */
function tvEventLabel(route:string):string|undefined {
  const parts=route.split("/");
  if(parts[1]!=="tv" || parts.length<5) return undefined;
  try {
    const home=decodeURIComponent(parts[3]);
    const away=decodeURIComponent(parts[4]);
    return home && away ? `${home} vs. ${away}` : undefined;
  } catch { return undefined; }
}

function App() {
  const [route, setRoute] = useState(location.hash.slice(1) || "/"),
    [theme, setTheme] = useState(
      document.documentElement.dataset.theme || "light",
    ),
    [tz, setTz] = useState(argentina),
    [day, setDay] = useState(formatDay(new Date())),
    [leagueSearch, setLeagueSearch] = useState(""),
    [language, setLanguage] = useState<Language>(() => {
      const saved = localStorage.getItem("latente-language");
      return saved === "en" || saved === "pt" ? saved : "es";
    });
  const translateText = useLanguage(language);
  useEffect(() => trackHashNavigation(setRoute), []);
  useEffect(() => restoreRouteScroll(route), [route]);
  const leaguesApi = useApi<League[]>("/api/leagues", 300000),
    statusApi = useApi<Status>("/api/status", 60000);
  const leagues = leaguesApi.result?.data || [],
    status = statusApi.result?.data;
  const mode = status?.mode || leaguesApi.result?.meta.mode;
  const [, routeView = "", rawId = "", sportSection = ""] = route.split("/");
  const view = routeView === "messi" ? "legends" : routeView;
  const id = Number(rawId);
  const isClausuraBracket = view === "bracket" && id === 128 && sportSection === "clausura";
  const league = leagues.find((l) => l.id === id) ?? (isClausuraBracket
    ? { id: 128, name: "Liga Profesional Argentina", country: "Argentina", kind: "League",
        season: 2026, loaded_seasons: [], coverage: {} }
    : undefined);
  const isLeagueView = ["league", "table", "scorers", "assists", "teams", "fixtures", "bracket", "history", "promedios", "annual", "alltime", "analytics"].includes(view);
  useEffect(() => {
    // Per-section metadata improves sharing and browser navigation.
    // Hash routes are not independent crawlable URLs: server-rendered routes
    // are required before exposing them in a search engine sitemap.
    const topics: Record<string,string> = {
      league: "Resultados y fixture", table: "Tabla de posiciones",
      bracket: "Cuadro de playoffs",
      scorers: "Goleadores", assists: "Máximos asistidores",
      teams: "Clubes y equipos", match: "Resultado y estadísticas del partido",
      sport: "Resultados y estadísticas deportivas",
      "world-scorers": "Histórico deportivo",
      legends: "Lionel Messi | Estadísticas y comparación de leyendas",
      leagues: "Ligas y copas", tv: "Dónde ver deportes en vivo",
    };
    const subject = (isClausuraBracket ? "Torneo Clausura 2026" : league?.name) || (view === "sport"
      ? rawId === "rugby" && sportSection === "nations-championship" ? "Nations Championship" : rawId.toUpperCase()
      : view === "world-scorers" ? sports.find(sport => sport.slug === rawId)?.name || "Fútbol" : "Latente");
    const topic = topics[view] || "Deportes";
    const localizedTopic = translateText(topic, language);
    const title = view === ""
      ? language === "en" ? "Latente | Live Results and Sports Statistics"
        : language === "pt" ? "Latente | Resultados ao Vivo e Estatísticas Esportivas"
        : "Latente | Resultados en Vivo y Estadísticas Deportivas"
      : view === "legends" ? `${topic} | Latente`
      : language === "es" ? `${topic} de ${subject} | Latente`
        : `${localizedTopic} · ${subject} | Latente`;
    const description = view === ""
      ? language === "en"
        ? "Live scores, standings, top scorers and statistics for football, MLS, NBA, rugby, volleyball and more."
        : language === "pt"
          ? "Resultados ao vivo, classificações, artilheiros e estatísticas de futebol, MLS, NBA, rúgbi, vôlei e muito mais."
          : "Resultados en vivo, posiciones, goleadores y estadísticas de fútbol, MLS, NBA, rugby, vóley y más. Cobertura deportiva según disponibilidad."
      : language === "en"
        ? `Follow ${localizedTopic.toLowerCase()} for ${subject} on Latente. Updated data according to league coverage.`
        : language === "pt"
          ? `Acompanhe ${localizedTopic.toLowerCase()} de ${subject} no Latente. Dados atualizados conforme a cobertura das ligas.`
          : `Consultá ${topic.toLowerCase()} de ${subject} en Latente. Datos actualizados según disponibilidad de las ligas.`;
    const ogLocale = document.querySelector<HTMLMetaElement>('meta[property="og:locale"]');
    if (ogLocale) ogLocale.content = language === "pt" ? "pt_BR" : language === "en" ? "en_US" : "es_AR";
    document.title = title;
    const metaDescription = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (metaDescription) metaDescription.content = description.slice(0, 155);
    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    if (ogTitle) ogTitle.content = title;
    const ogDesc = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
    if (ogDesc) ogDesc.content = description.slice(0, 155);
    const twitterTitle = document.querySelector<HTMLMetaElement>('meta[name="twitter:title"]');
    if (twitterTitle) twitterTitle.content = title;
  }, [route, league?.name, view, rawId, sportSection, language, translateText]);
  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("latente-theme", next);
    } catch {
      /* navegación privada */
    }
  };
  const warning =
    status?.mode === "api" &&
    (!status.configured ||
      !status.worker_online ||
      (status.fixtures_today === 0 && (status.leagues_loaded ?? 0) > 0));
  // Quota is operational detail. Keep freshness and independent outages
  // visible to every visitor, without a prominent quota banner.
  const topControls = (
    <div class="utility-controls">
      <label class="timezone">
        Horarios
        <select
          aria-label="Zona horaria"
          value={tz}
          onChange={(e) => setTz(e.currentTarget.value)}
        >
          <option value={argentina}>Argentina (UTC−3)</option>
          {systemZone !== argentina && (
            <option value={systemZone}>Mi zona horaria</option>
          )}
          <option value="UTC">UTC</option>
        </select>
      </label>
      <SubscriptionButton />
    </div>
  );
  return (
    <>
      <a
        class="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Saltar al contenido
      </a>
      <header class="header">
        <div class="header-inner">
          <a href="#/" class="brand" aria-label="Latente, inicio">
            <span class="latente-logo"><img class="latente-full-logo" fetchPriority="high" decoding="async" src="/images/brand/latente-logo-420.webp" width="210" height="70" alt="Latente" /></span>
          </a>
          <NavRail activePath={route}>
            {[
              ["/", "Partidos"],
              ["/leagues", "Ligas"],
              ["/football/standings", "Posiciones fútbol"],
              ["/football/scorers", "Goleadores fútbol"],
              ["/tv", "📺 Dónde ver"],
              ["/world-scorers", "✦ HISTÓRICO"],
              ["/news", "Noticias"],
              ...[...sports].sort((a,b) => SPORT_NAV_ORDER.indexOf(a.slug) -
                SPORT_NAV_ORDER.indexOf(b.slug))
                .filter(sport=>!["volleyball","handball"].includes(sport.slug))
                .map(sport => [`/sport/${sport.slug}`, sport.name])
                .flatMap(([path,label])=>path==="/sport/nba"
                  ? [[path,label],["/league/253","MLS"]]
                  : path==="/sport/rugby" ? [[path,label],["/poker","♠ Póker"]] : [[path,label]]),
            ].map(([path, label]) => {
              const navSport = path.startsWith("/sport/")
                ? sports.find(sport => path === `/sport/${sport.slug}`)
                : undefined;
              const active = path.startsWith("/sport/") || path.startsWith("/league/") || path.startsWith("/football/")
                ? route === path
                : ((view === "" && path === "/") || path.split("/")[1] === view);
              return <a key={path} class={(active ? "active " : "") +
                  (path==="/world-scorers"?"nav-history-feature":"") + (path==="/tv"?" nav-watch-feature":"")+(path==="/news"?" nav-news-feature":"")}
                aria-current={active ? "page" : undefined} href={path==="/news" ? NEWS_PATH[language] : link(path)}
                title={path==="/world-scorers" ? "Abrir histórico deportivo" : undefined}>
                  {navSport && <SportNavLogo slug={navSport.slug} fallback={navSport.emoji}/>}
                  {path==="/league/253" && <SportNavLogo slug="mls" fallback="⚽"/>}
                  <span>{translateText(label, language)}</span>
                </a>;
            })}
          </NavRail>
          <div class="header-actions">
            <WhatsAppChannel language={language}/>
            <InstagramChannel language={language}/>
            <select class="language-toggle" data-no-translate
              aria-label="Idioma / Language / Idioma" title="Idioma / Language / Idioma"
              value={language} onChange={(event) => {
                const next = event.currentTarget.value as Language;
                localStorage.setItem("latente-language", next);
                setLanguage(next);
              }}>
              <option value="es">🇦🇷 ES</option>
              <option value="en">🇺🇸 EN</option>
              <option value="pt">🇧🇷 PT</option>
            </select>
            {mode === "demo" && <span class="demo-badge">DEMO</span>}
            <button
              class="icon-button theme-button"
              aria-label={`Activar modo ${theme === "light" ? "oscuro" : "claro"}`}
              onClick={toggleTheme}
            >
              <Icon name={theme === "light" ? "moon" : "sun"} />
            </button>
          </div>
        </div>
      </header>
      {/* Vertical inventory is responsive and opt-in. On mobile and while
          AdSense approval is pending, these produce no visible advertisements. */}
      {view !== "bet" && view !== "match" && <>
        <AdPlacement placement="rail-left"/>
        <AdPlacement placement="rail-right"/>
      </>}
      <div class="app-shell">
        <aside class="sidebar">
          <div class="sidebar-heading">
            COMPETICIONES <Icon name="cup" />
          </div>
          <label class="search">
            <Icon name="search" />
            <input
              aria-label="Filtrar competiciones"
              placeholder="Buscar liga"
              value={leagueSearch}
              onInput={(e) => setLeagueSearch(e.currentTarget.value)}
            />
          </label>
          <a class={`all-matches ${!view ? "selected" : ""}`} href="#/">
            <Icon name="calendar" />
            Todos los partidos
          </a>
          {sidebarLeagueSections(leagues,leagueSearch).map((section) => (
            <div class="league-nav-group" key={section.title}>
              <h2>{section.title}</h2>
              {section.items.map(({league:l,label}) => (
                <div class="league-nav-item" key={l.id}>
                  <a class={l.id === id && isLeagueView ? "selected" : ""}
                    href={link(`/league/${l.id}`)}
                    title={`${l.name} · ${cn(l.country)}`}>
                    <LeagueLogo league={l} />
                    <span class="featured-league-name">{l.id===128
                      ? argentinaLeagueName(l) : label}</span>
                  </a>
                  {lowerLeagueCode(l) && <a class="league-nav-average"
                    href={link(`/promedios/${l.id}`)}
                    aria-label={`Promedios de puntos por partido: ${l.name}`}
                    title={lowerLeagueCode(l)==="d"
                      ? "PTS/PJ · Primera D histórica (hasta 2023)"
                      : "PTS/PJ · Promedios estadísticos (no oficiales de descenso)"}>
                    PTS/PJ
                  </a>}
                </div>
              ))}
            </div>
          ))}
          {leagueSearch.trim() && !sidebarLeagueSections(leagues,leagueSearch).length &&
            <p class="sidebar-no-results" role="status">No hay ligas con ese nombre en el catálogo disponible.</p>}
          <a class="panel-link" href={link("/leagues")}>
            Explorar todas las ligas ({leagues.length})
          </a>
          <a class="panel-link" href="/guias-de-futbol.html">Guías para entender cada torneo ↗</a>
          <a class="panel-link" href="/partidos-hoy/">{language === "en" ? "Today's fixtures ↗" : language === "pt" ? "Jogos de hoje ↗" : "Partidos de hoy ↗"}</a>
          <div class="sidebar-bottom">
            <span class="latente-logo"><img class="source-logo latente-source-full-logo" src="/images/brand/latente-logo-420.webp" width="120" height="40" alt="Latente" /></span>
            <div>
              <strong>© {new Date().getFullYear()} Latente</strong>
              <p>Todos los derechos reservados.</p>
            </div>
          </div>
        </aside>
        <main id="main" tabIndex={-1}>
          {mode !== "demo" && view === "sport" && rawId === "boxing" &&
            <JoshuaFury language={language}/>}
          {!view && <F1LiveTiming compact homePlacement="mobile"/>}
          {!view && <MobileHomeShortcuts language={language}/>}
          {/* Desktop: sponsors on the left; timezone and subscription on the right. */}
          {!view ? (
            <div class="latente-home-top-row">
              <SponsorBanners />
              {topControls}
            </div>
          ) : (
            <div class="utility-bar">{topControls}</div>
          )}
          {/* Keep the same sponsor placement on sport and league pages. */}
          {view !== "" && view !== "bet" && view !== "match" && <SponsorBanners />}
          {!view && <OrganicDiscovery language={language} />}
          {view === "league" && id === 11 && <BocaChampionHome />}
          {mode !== "demo" && (!view || (view === "league" && id === 13) || (view === "sport" && rawId === "rugby")) &&
            <WeekendPublications section={!view ? "home" : view === "league" ? "libertadores" : "rugby"} />}
          {!view && mode !== "demo" &&
            <Suspense fallback={null}><NationsLiveHome tz={tz} /></Suspense>}

          {view && view !== "bet" && view !== "match" &&
            <ShareActions title={`${league?.name || (view === "sport" ? rawId.toUpperCase() : language === "en" ? "Sports results and statistics" : language === "pt" ? "Resultados e estatísticas esportivas" : "Resultados y estadísticas deportivas")} · Latente`}
              path={`/#${route}`} kind="seccion" language={language} />}
          {view === "league" && id === 253 && <MlsMessiFeature />}
          {mode === "demo" && (
            <div class="notice demo-notice">
              <strong>Modo demostración</strong>
              <span>
                Marcadores, fechas, tablas y jugadores ficticios. No son
                resultados reales.
              </span>
            </div>
          )}
          {warning && (
            <div class="notice warning" role="status">
              <strong>
                {!status.configured
                  ? "Falta activar la fuente de datos"
                  : !status.worker_online
                      ? "Actualización automática detenida"
                      : (status.restricted_jobs ?? 0) > 0
                        ? "Algunas fechas o temporadas no están disponibles"
                        : status.fixtures_today === 0
                          ? "No hay partidos disponibles para hoy"
                          : "Información deportiva no disponible"}
              </strong>
              <span>
                {!status.configured
                  ? "Configurá la clave de API en el servidor."
                  : (status.restricted_jobs ?? 0) > 0
                      ? "Algunos datos están restringidos por el plan de cobertura contratado."
                      : status.fixtures_today === 0
                        ? "Las ligas están disponibles, pero todavía no hay partidos recibidos para esta fecha."
                        : "Mostramos los últimos datos recibidos. Revisá la hora de actualización."}
              </span>
            </div>
          )}
          {leaguesApi.error && (
            <ErrorBox error={leaguesApi.error} retry={leaguesApi.retry} />
          )}
          {statusApi.error && !leaguesApi.error && (
            <div class="notice warning">
              No pudimos verificar el estado de actualización.
            </div>
          )}
          {leaguesApi.loading && (isLeagueView || view === "leagues") && !isClausuraBracket ? (
            <Loading />
          ) : leaguesApi.loading && view === "football" ? (
            <Loading />
          ) : isLeagueView ? (
            league ? (
              <div key={`${view}-${id}${isClausuraBracket ? "-clausura" : ""}`}>
                {view === "league" && INTERNATIONAL_CUP_IDS.has(league.id) ? (
                  <InternationalCupOverview league={league} />
                ) : view === "league" && league.kind?.toLowerCase() !== "league" ? (
                  <Suspense fallback={<Loading />}><CupBracket league={league} /></Suspense>
                ) : view === "league" || view === "fixtures" ? (
                  <FixturesView
                    league={league}
                    leagues={leagues}
                    tz={tz}
                    day={day}
                    setDay={setDay}
                  />
                ) : view === "bracket" ? (
                  <Suspense fallback={<Loading />}><CupBracket league={league} initialSeason={isClausuraBracket ? 2026 : undefined} /></Suspense>
                ) : view === "table" ? (
                  <TableView league={league} />
                ) : view === "analytics" ? (
                  <Suspense fallback={<Loading />}><FootballAnalytics league={league} /></Suspense>
                ) : view === "history" ? (
                  <Suspense fallback={<Loading />}><HistoryPage league={league} /></Suspense>
                ) : view === "promedios" && league.id === 128 ? (
                  <Suspense fallback={<Loading />}><PromediosPage league={league} /></Suspense>
                ) : view === "promedios" && lowerLeagueCode(league) ? (
                  <LowerLeaguePromedios league={league} />
                ) : view === "annual" && league.id === 128 ? (
                  <ArgentinaAnnual />
                ) : view === "alltime" && league.id === 128 ? (
                  <Suspense fallback={<Loading />}><ArgentinaAlltime /></Suspense>
                ) : view === "scorers" ? (
                  <ScorersView league={league} />
                ) : view === "assists" ? (
                  <AssistsView league={league} />
                ) : (
                  <TeamsView league={league} />
                )}
              </div>
            ) : (
              <Empty title="Liga aún no disponible">
                La primera sincronización puede tardar varios minutos.
              </Empty>
            )
          ) : view === "football" && (rawId==="standings"||rawId==="scorers") ? (
            <ActivityNewsLayout sport="futbol">
              <Suspense fallback={<Loading />}>
                <FootballLeagueDashboard key={rawId} leagues={leagues}
                  initialView={rawId==="scorers"?"scorers":"standings"}/>
              </Suspense>
            </ActivityNewsLayout>
          ) : view === "poker" ? (
            <ActivityNewsLayout sport="poker">
              <Suspense fallback={<Loading />}><PokerPage /></Suspense>
            </ActivityNewsLayout>
          ) : view === "sport" ? (
            <ActivityNewsLayout sport={rawId}>
              <Suspense fallback={<Loading />}><SportPage slug={rawId} section={sportSection} tz={tz} /></Suspense>
            </ActivityNewsLayout>
          ) : view === "bet" ? (
            <Empty title="Sección retirada">
              <a href={link("/")}>Ver partidos</a>
            </Empty>
          ) : view === "tv" ? (
            Number.isInteger(id) && id>0 ? <Suspense fallback={<Loading />}><WatchView id={id} /></Suspense> :
              <Suspense fallback={<Loading />}><WatchGuide initialSport={rawId || undefined} fixtureTitle={tvEventLabel(route)} /></Suspense>
          ) : view === "legends" ? (
            <Suspense fallback={<Loading />}>
              <div class="messi-legends-page">
                <MessiCareerPage />
                <div id="comparacion-leyendas" class="messi-legends-comparison" tabIndex={-1}>
                  <FootballLegendsCompare />
                </div>
              </div>
            </Suspense>
          ) : view === "world-scorers" ? (
            <Suspense fallback={<Loading />}><WorldScorersPage sport={rawId} /></Suspense>
          ) : view === "leagues" ? (
            <LeaguesView leagues={leagues} />
          ) : view === "team" ? (
            <TeamView id={id} tz={tz} />
          ) : view === "match" ? (
            <MatchView id={id} tz={tz} />
          ) : view === "watch" ? (
            <Suspense fallback={<Loading />}><WatchView id={id} /></Suspense>
          ) : view === "" ? (
            <FixturesView leagues={leagues} tz={tz} day={day} setDay={setDay} />
          ) : (
            <Empty title="Página no encontrada">
              <a href="#/">Volver a partidos</a>
            </Empty>
          )}
          {view !== "bet" && view !== "match" && <AdPlacement placement="bottom" />}
          <footer>
            <a href="#/" class="footer-brand" aria-label="Latente, inicio">
              <span class="latente-logo"><img class="latente-footer-logo" src="/images/brand/latente-logo-420.webp" width="150" height="50" alt="Latente" loading="lazy"/></span>
            </a>
            <span>
              © {new Date().getFullYear()} Latente. Todos los derechos reservados.
            </span>
            <span class="footer-links">
              <a href="/partidos-hoy/">{language === "en" ? "Today's fixtures" : language === "pt" ? "Jogos de hoje" : "Partidos de hoy"}</a>
              <a href="/guias-de-futbol.html">Guías de fútbol</a>
              <a href={language === "en" ? "/en/sobre-latente.html" : language === "pt" ? "/pt/sobre-latente.html" : "/sobre-latente.html"}>Sobre Latente</a>
              <a href={language === "en" ? "/en/metodologia.html" : language === "pt" ? "/pt/metodologia.html" : "/metodologia.html"}>Fuentes</a>
              <a href="/datos-deportivos.html">{language === "en" ? "Sports data" : language === "pt" ? "Dados esportivos" : "Datos deportivos"}</a>
              <a href={language === "en" ? "/en/publicidad.html" : language === "pt" ? "/pt/publicidad.html" : "/publicidad.html"}>Publicidad</a>
              <a href={language === "en" ? "/en/privacidad.html" : language === "pt" ? "/pt/privacidad.html" : "/privacidad.html"}>{language === "en" ? "Privacy" : language === "pt" ? "Privacidade" : "Privacidad"}</a>
              <a href={language === "en" ? "/en/terminos-condiciones.html" : language === "pt" ? "/pt/terminos-condiciones.html" : "/terminos-condiciones.html"}>{language === "en" ? "Terms and conditions" : language === "pt" ? "Termos e condições" : "Términos y condiciones"}</a>
            </span>
            <span class="footer-tagline">Hecho para seguir el juego.</span>
            <div class="footer-cause">
              <a href="http://heardnothurt.org/" target="_blank" rel="noopener noreferrer"
                aria-label="Heard Not Hurt · Contra el bullying y la discriminación">
                <img src="/heardnothurt-logo.png" width="112" height="27" alt="Heard Not Hurt"
                  loading="lazy" decoding="async" />
                <span>{language === "en" ? "Against bullying and discrimination" :
                  language === "pt" ? "Contra o bullying e a discriminação" :
                  "Contra el bullying y la discriminación"}</span>
              </a>
            </div>
            <div class="footer-developer">
              <span>{language === "en" ? "Developed by" : language === "pt" ? "Desenvolvido por" : "Desarrollado por"}</span>
              <a href="https://mbdevs.xyz" target="_blank" rel="noopener noreferrer" aria-label="MBDevs">
                <img src="/mbdevs-logo.webp" width="70" height="14" alt="MBDevs" loading="lazy" decoding="async" />
              </a>
            </div>
          </footer>
        </main>
      </div>
    </>
  );
}

render(<App />, document.getElementById("app")!);








