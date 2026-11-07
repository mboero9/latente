import { useState } from "preact/hooks";
import { useApi } from "./api";
import { uiLocale } from "./ui-locale";
import { NATIONS_FEATURED_KICKOFF, isNationsLiveMatch } from "./nations-featured-match";
import "./nations-championship.css";

export const NATIONS_SLUG = "nations-championship";
const RUGBY_HASH = "#/sport/rugby";
export const NATIONS_HASH = `${RUGBY_HASH}/${NATIONS_SLUG}`;
const API = `/api/rugby/${NATIONS_SLUG}`;
const ART = "/images/rugby-nations";
const WORLD_RUGBY = "https://www.world.rugby/beta/en/match";
const TOURNAMENT = "https://nationschampionshiprugby.com/";
const FEATURED_ID = "1e74b48e-25fe-4ebe-beea-abb6cea010a0";
const TEAM_NAMES: Record<string, string> = {
  ARG: "Argentina", IRE: "Irlanda", ITA: "Italia", RSA: "Sudáfrica", SCO: "Escocia",
  NZL: "Nueva Zelanda", WAL: "Gales", JPN: "Japón", FRA: "Francia",
  FIJ: "Fiyi", ENG: "Inglaterra", AUS: "Australia",
};
// Los Pumas from UAR's identity page. Ireland from the official match centre.
const CRESTS: Record<string, string> = { ARG: "argentina.svg", IRE: "ireland.svg" };
// National flags are used when an official federation crest has not yet been supplied.
// This avoids blank white placeholders without misrepresenting unofficial artwork as a crest.
const TEAM_FLAGS: Record<string, string> = {
  ARG: "🇦🇷", IRE: "🇮🇪", ITA: "🇮🇹", RSA: "🇿🇦", SCO: "🏴󠁧󠁢󠁳󠁣󠁴󠁿",
  NZL: "🇳🇿", WAL: "🏴󠁧󠁢󠁷󠁬󠁳󠁿", JPN: "🇯🇵", FRA: "🇫🇷",
  FIJ: "🇫🇯", ENG: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", AUS: "🇦🇺",
};
const INCIDENT_NAMES = {
  try: "Try", "penalty-try": "Try penal", conversion: "Conversión", penalty: "Penal convertido",
  drop: "Drop goal", yellow: "Tarjeta amarilla", red: "Tarjeta roja",
};
const METRICS = [
  { kind: "try", label: "Tries" },
  { kind: "conversion", label: "Conversiones" },
  { kind: "penalty", label: "Penales convertidos" },
  { kind: "drop", label: "Drop goals" },
  { kind: "yellow", label: "Amarillas" },
  { kind: "red", label: "Rojas" },
] as const;

type Team = { code: string | null; name: string };
type MatchStatus = "scheduled" | "live" | "half-time" | "final" | "unknown";
type Match = {
  id: string; kickoff: string; venue: string | null; home: Team; away: Team;
  status: MatchStatus; home_score: number | null; away_score: number | null;
};
type IncidentKind = keyof typeof INCIDENT_NAMES;
type ScoreboardLayout = "full" | "compact" | "home";
type Incident = { kind: IncidentKind; side: 0 | 1; seconds: number; player: string | null };
type Featured = {
  available: boolean; stale?: boolean; match?: Match; minute?: number | null;
  incidents?: Incident[]; updated_at?: string;
};
type Fixtures = { available: boolean; stale?: boolean; matches?: Match[] };
type Standing = {
  rank: number; team: Team; played: number; won: number; drawn: number; lost: number;
  difference: number; bonus: number; points: number;
};
type Standings = {
  available: boolean; stale?: boolean; groups?: { hemisphere: "north" | "south"; rows: Standing[] }[];
};

const FALLBACK_MATCH: Match = {
  id: FEATURED_ID, kickoff: NATIONS_FEATURED_KICKOFF, venue: "Aviva Stadium",
  home: { code: "IRE", name: "Ireland" }, away: { code: "ARG", name: "Argentina" },
  status: "scheduled", home_score: null, away_score: null,
};

function teamName(team: Team) {
  const slot = team.name.match(/^(NTH|STH) ([1-6])(?:st|nd|rd|th)$/);
  if (slot) return `${slot[2]}° del ${slot[1] === "NTH" ? "Norte" : "Sur"}`;
  return (team.code && TEAM_NAMES[team.code]) || team.name;
}

function kickoffLabel(kickoff: string, tz: string) {
  return new Intl.DateTimeFormat(uiLocale(), {
    timeZone: tz, weekday: "short", day: "numeric", month: "short",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
  }).format(new Date(kickoff));
}

function score(match: Match) {
  return match.home_score != null && match.away_score != null
    ? `${match.home_score} – ${match.away_score}` : null;
}

function statusLabel(status: MatchStatus) {
  switch (status) {
    case "live": return "En vivo";
    case "half-time": return "Entretiempo";
    case "final": return "Final";
    case "scheduled": return "Programado";
    default: return "Pendiente de confirmación";
  }
}

function Crest({ team }: { team: Team }) {
  const src = team.code && CRESTS[team.code];
  return <div class="nations-team">
    <span class={`nations-crest nations-crest-${team.code?.toLowerCase() || "neutral"}`}>
      {src ? <img src={`${ART}/${src}`} alt="" width="74" height="74" /> :
        <span class="nations-crest-flag" role="img" aria-label={`Bandera de ${teamName(team)}`}>{team.code && TEAM_FLAGS[team.code] || "🏉"}</span>}
    </span>
    <strong>{teamName(team)}</strong>
  </div>;
}

function MatchMetrics({ match, incidents, layout }: { match: Match; incidents: Incident[]; layout: ScoreboardLayout }) {
  const metrics = layout === "full" ? METRICS : METRICS.filter(row => ["try", "yellow", "red"].includes(row.kind));
  const rows = metrics.map(({ kind, label }) => {
    const counted = incidents.filter(row => row.kind === kind || (kind === "try" && row.kind === "penalty-try"));
    return { kind, label, home: counted.filter(row => row.side === 0).length, away: counted.filter(row => row.side === 1).length };
  });
  if (layout === "home") return <dl class="nations-home-metrics" aria-label="Incidencias por equipo">
    {rows.map(({ kind, label, home, away }) => <div key={kind}>
      <dt><span class={`nations-incident-mark nations-incident-${kind}`} aria-hidden="true" />{label}</dt>
      <dd aria-label={`${teamName(match.home)} ${home}, ${teamName(match.away)} ${away}`}>{home}–{away}</dd>
    </div>)}
  </dl>;
  return <table class="nations-metrics" aria-label="Estadísticas del partido">
    <thead><tr><th scope="col">{match.home.code}</th><th scope="col">Estadísticas</th><th scope="col">{match.away.code}</th></tr></thead>
    <tbody>{rows.map(({ kind, label, home, away }) => <tr key={kind}>
      <td>{home}</td>
      <th scope="row"><span class={`nations-incident-mark nations-incident-${kind}`} aria-hidden="true" />{label}</th>
      <td>{away}</td>
    </tr>)}</tbody>
  </table>;
}

export function NationsScoreboard({ tz, layout = "full" }: { tz: string; layout?: ScoreboardLayout }) {
  const home = layout === "home";
  const compact = layout !== "full";
  const now = Date.now();
  const start = Date.parse(NATIONS_FEATURED_KICKOFF);
  const inMatchWindow = now >= start - 30 * 60_000 && now < start + 4 * 60 * 60_000;
  const { result, error } = useApi<Featured>(`${API}/featured`, inMatchWindow ? 25_000 : 300_000);
  const featured = result?.data;
  const match = featured?.match || FALLBACK_MATCH;
  const incidents = featured?.incidents || [];
  const stale = match.status !== "final" && (featured?.stale || Boolean(error));
  const live = !stale && (match.status === "live" || match.status === "half-time");
  const pending = match.status === "scheduled" && Date.parse(match.kickoff) <= now;
  const status = stale && score(match) ? "Último marcador confirmado"
    : pending || stale ? "Marcador pendiente" : statusLabel(match.status);
  const clock = match.status === "live" && featured?.minute != null ? ` · ${featured.minute}′` : "";
  const badge = live
    ? match.status === "half-time" ? "En vivo · Entretiempo" : status + clock
    : status;

  if (home && !live) return null;
  return <>
    <article class={`nations-scoreboard${home ? " nations-scoreboard-home" : ""}`} aria-label="Irlanda vs Argentina · Nations Championship">
      <header class="nations-scoreboard-header">
        <div class="nations-identity">
          <span class="nations-tourney-mark"><img src={`${ART}/nations.svg`} width="30" height="32" alt="" /></span>
          <div><small>Rugby internacional · 2026</small><strong>Nations Championship</strong></div>
        </div>
        <span class={`nations-status${live ? " nations-status-live" : ""}`} role="status">{badge}</span>
      </header>
      <div class="nations-scoreline">
        <Crest team={match.home} />
        <strong class="nations-score" aria-live="polite" aria-atomic="true">{score(match) ?? "vs."}</strong>
        <Crest team={match.away} />
      </div>
      <p class="nations-venue">
        <time dateTime={match.kickoff}>{kickoffLabel(match.kickoff, tz)}</time>
        {match.venue && <> · {match.venue}</>}
      </p>
      {incidents.length > 0 && <MatchMetrics match={match} incidents={incidents} layout={layout} />}
      <footer class="nations-scoreboard-footer">
        {compact
          ? <a class="nations-cta" href={NATIONS_HASH}>{home ? "Ver ficha del partido" : "Ver tabla y calendario"} <span aria-hidden="true">→</span></a>
          : <a href={`${WORLD_RUGBY}/${match.id}`} target="_blank" rel="noopener noreferrer">Centro de partido de World Rugby ↗</a>}
        <img src="/latente-logo-3d.png" alt="Latente" width="88" height="29" />
      </footer>
    </article>
    {!compact && <details class="nations-section nations-incidents" open={live}>
      <summary>Incidencias del partido ({incidents.length})</summary>
      {incidents.length ? <ol class="nations-timeline">
        {incidents.slice().reverse().map((event, index) => <li key={`${event.kind}-${event.seconds}-${event.side}-${index}`}>
          <span class="nations-minute">{Math.floor(event.seconds / 60)}′</span>
          <span class={`nations-incident-mark nations-incident-${event.kind}`} aria-hidden="true" />
          <div><strong>{INCIDENT_NAMES[event.kind]}</strong>{event.player && <span> · {event.player}</span>}</div>
          <span class="nations-incident-team">{(event.side === 0 ? match.home : match.away).code}</span>
        </li>)}
      </ol> : <p class="nations-note">Todavía no hay incidencias confirmadas por la fuente.</p>}
    </details>}
  </>;
}


/** Automatically adds active Nations fixtures to Home and removes each
 * when the provider reports final, the feed becomes stale, or the live
 * window expires. No fixed Ireland/Argentina date gate is used. */
export function NationsLiveHome({ tz }: { tz: string }) {
  const { result, error } = useApi<Fixtures>(`${API}/fixtures`, 30_000);
  const data = result?.data;
  const now = Date.now();
  const active = !error && data?.available && !data.stale
    ? (data.matches || [])
        .filter(match => isNationsLiveMatch(match, now))
        .sort((a, b) => {
          const aArgentina = Number(a.home.code === "ARG" || a.away.code === "ARG");
          const bArgentina = Number(b.home.code === "ARG" || b.away.code === "ARG");
          return bArgentina - aArgentina || a.kickoff.localeCompare(b.kickoff);
        })
        .slice(0, 3)
    : [];
  // Fetch extra tries and disciplinary cards only for the supported
  // featured match, and only while the fixture feed says it is live.
  const needsFeatured = active.some(match => match.id === FEATURED_ID);
  const { result: liveDetail } = useApi<Featured>(
    needsFeatured ? `${API}/featured` : null, 25_000,
  );
  const featured = liveDetail?.data;
  const visible = active.filter(match =>
    match.id !== FEATURED_ID || !featured?.match ||
    isNationsLiveMatch(featured.match, now)
  );
  if (!visible.length) return null;

  return <section class="nations-home-live-list" aria-label="Partidos de Nations Championship en vivo">
    {visible.map(match => {
      const detail = match.id === FEATURED_ID &&
        featured?.match?.id === match.id && !featured.stale &&
        isNationsLiveMatch(featured.match, now) ? featured : null;
      const current = detail?.match || match;
      const incidents = detail?.incidents || [];
      const badge = current.status === "half-time"
        ? "En vivo · Entretiempo"
        : `En vivo${detail?.minute != null ? ` · ${detail.minute}′` : ""}`;
      return <article key={match.id} class="nations-scoreboard nations-scoreboard-home"
        aria-label={`${teamName(current.home)} vs ${teamName(current.away)} · Nations Championship en vivo`}>
        <header class="nations-scoreboard-header">
          <div class="nations-identity">
            <span class="nations-tourney-mark"><img src={`${ART}/nations.svg`} width="30" height="32" alt="" /></span>
            <div><small>Rugby internacional · 2026</small><strong>Nations Championship</strong></div>
          </div>
          <span class="nations-status nations-status-live" role="status">{badge}</span>
        </header>
        <div class="nations-scoreline">
          <Crest team={current.home} />
          <strong class="nations-score" aria-live="polite" aria-atomic="true">
            {score(current) ?? "vs."}
          </strong>
          <Crest team={current.away} />
        </div>
        <p class="nations-venue">
          <time dateTime={current.kickoff}>{kickoffLabel(current.kickoff, tz)}</time>
          {current.venue && <> · {current.venue}</>}
        </p>
        {incidents.length > 0 &&
          <MatchMetrics match={current} incidents={incidents} layout="home" />}
        <footer class="nations-scoreboard-footer">
          <a class="nations-cta" href={NATIONS_HASH}>
            Ver tabla y calendario <span aria-hidden="true">→</span>
          </a>
          <img src="/latente-logo-3d.png" alt="Latente" width="88" height="29" />
        </footer>
      </article>;
    })}
  </section>;
}

function TournamentStandings() {
  const { result, loading, retry } = useApi<Standings>(`${API}/standings`, 180_000);
  const data = result?.data;
  return <section class="nations-section" aria-labelledby="nations-standings">
    <h2 id="nations-standings">Tabla por hemisferio</h2>
    {data?.stale && <p class="nations-note">Última tabla disponible de World Rugby.</p>}
    {data?.groups?.length ? <div class="nations-tables">
      {data.groups.map(({ hemisphere, rows }) => {
        const name = hemisphere === "north" ? "Hemisferio Norte" : "Hemisferio Sur";
        return <div class="nations-table-wrap" key={hemisphere} tabIndex={0}>
          <table class="nations-table">
            <caption>{name}</caption>
            <thead><tr><th scope="col">#</th><th scope="col">Selección</th><th scope="col" title="Partidos jugados">PJ</th>
              <th scope="col" title="Ganados">G</th><th scope="col" title="Empatados">E</th><th scope="col" title="Perdidos">P</th>
              <th scope="col" title="Diferencia de puntos">Dif.</th><th scope="col" title="Puntos bonus">PB</th><th scope="col" title="Puntos">Pts</th></tr></thead>
            <tbody>{rows.map(row => <tr key={row.rank} class={row.team.code === "ARG" ? "nations-argentina" : ""}>
              <td>{row.rank}</td><th scope="row">{teamName(row.team)}</th><td>{row.played}</td>
              <td>{row.won}</td><td>{row.drawn}</td><td>{row.lost}</td><td>{row.difference > 0 ? "+" : ""}{row.difference}</td>
              <td>{row.bonus}</td><td><strong>{row.points}</strong></td>
            </tr>)}</tbody>
          </table>
        </div>;
      })}
    </div> : loading ? <p class="nations-note" role="status">Cargando posiciones…</p> :
      <p class="nations-note">Tabla temporalmente no disponible. <button type="button" onClick={retry}>Reintentar</button></p>}
  </section>;
}

function TournamentFixtures({ tz }: { tz: string }) {
  const { result, loading, retry } = useApi<Fixtures>(`${API}/fixtures`, 180_000);
  const [tab, setTab] = useState<"upcoming" | "results">("upcoming");
  const [pumas, setPumas] = useState(false);
  const data = result?.data;
  const now = Date.now();
  const matches = (data?.matches || []).filter(match => {
    if (pumas && match.home.code !== "ARG" && match.away.code !== "ARG") return false;
    if (tab === "results") return match.status === "final";
    const sinceKickoff = now - Date.parse(match.kickoff);
    return match.status !== "final" && sinceKickoff < 4 * 60 * 60_000;
  });
  if (tab === "results") matches.reverse();

  return <section class="nations-section" aria-labelledby="nations-fixtures">
    <h2 id="nations-fixtures">Calendario del torneo</h2>
    <div class="nations-filters">
      <button type="button" aria-pressed={tab === "upcoming"} onClick={() => setTab("upcoming")}>En juego y próximos</button>
      <button type="button" aria-pressed={tab === "results"} onClick={() => setTab("results")}>Resultados</button>
      <button type="button" aria-pressed={pumas} onClick={() => setPumas(value => !value)}>Solo Los Pumas</button>
    </div>
    {data?.stale && <p class="nations-note">Último calendario disponible de World Rugby.</p>}
    {matches.length ? <ul class="nations-fixture-list">
      {matches.map(match => <li key={match.id} class={match.home.code === "ARG" || match.away.code === "ARG" ? "nations-argentina" : ""}>
        <div class="nations-fixture-teams"><strong>{teamName(match.home)}</strong><span>{score(match) ?? "vs."}</span><strong>{teamName(match.away)}</strong></div>
        <small><time dateTime={match.kickoff}>{kickoffLabel(match.kickoff, tz)}</time>{match.venue && <> · {match.venue}</>}</small>
        <a href={`${WORLD_RUGBY}/${match.id}`} target="_blank" rel="noopener noreferrer">
          {match.status === "scheduled" && Date.parse(match.kickoff) <= now ? "Pendiente de confirmación" : statusLabel(match.status)} ↗
        </a>
      </li>)}
    </ul> : loading ? <p class="nations-note" role="status">Cargando el calendario…</p> :
      !data?.available ? <p class="nations-note">Calendario temporalmente no disponible. <button type="button" onClick={retry}>Reintentar</button></p> :
      <p class="nations-note">No hay partidos confirmados con este filtro.</p>}
  </section>;
}

export function NationsChampionshipPage({ tz }: { tz: string }) {
  return <section class="sport-landing nations-page">
    <a class="nations-back" href={RUGBY_HASH}>← Volver a Rugby</a>
    <div class="view-heading"><div>
      <span class="eyebrow">Latente · Rugby internacional</span>
      <h1>Nations Championship 2026</h1>
      <p>El torneo de doce selecciones de los hemisferios Norte y Sur.</p>
    </div></div>
    <NationsScoreboard tz={tz} />
    <TournamentStandings />
    <TournamentFixtures tz={tz} />
    <p class="nations-note">Datos de World Rugby · <a href={TOURNAMENT} target="_blank" rel="noopener noreferrer">Sitio del campeonato ↗</a></p>
  </section>;
}
