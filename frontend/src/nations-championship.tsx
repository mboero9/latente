import { useRef, useState } from "preact/hooks";
import { useApi } from "./api";
import { uiLocale } from "./ui-locale";
import { isNationsLiveMatch } from "./nations-featured-match";
import "./nations-championship.css";

export const NATIONS_SLUG = "nations-championship";
const RUGBY_HASH = "#/sport/rugby";
export const NATIONS_HASH = `${RUGBY_HASH}/${NATIONS_SLUG}`;
const API = `/api/rugby/${NATIONS_SLUG}`;
const ART = "/images/rugby-nations";
const WORLD_RUGBY = "https://www.world.rugby/beta/en/match";
const TOURNAMENT = "https://nationschampionshiprugby.com/";
const TEAM_NAMES: Record<string, string> = {
  ARG: "Argentina", IRE: "Irlanda", ITA: "Italia", RSA: "Sudáfrica", SCO: "Escocia",
  NZL: "Nueva Zelanda", WAL: "Gales", JPN: "Japón", FRA: "Francia",
  FIJ: "Fiyi", ENG: "Inglaterra", AUS: "Australia",
};
// Los Pumas from UAR's identity page. Ireland from the official match centre.
const CRESTS: Record<string, string> = { ARG: "argentina.svg", IRE: "ireland.svg" };
/* Reliable local national flags when a federation crest is not available. */
const LOCAL_FLAGS: Record<string, string> = {
  SCO: "scotland-flag.svg", AUS: "australia-flag.svg",
};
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
type TeamStat = { key: string; label: string; unit: string; home: number | null; away: number | null };
type Featured = {
  available: boolean; stale?: boolean; match?: Match; minute?: number | null;
  incidents?: Incident[]; stats?: TeamStat[]; updated_at?: string;
};
type Fixtures = { available: boolean; stale?: boolean; matches?: Match[] };
type Standing = {
  rank: number; team: Team; played: number; won: number; drawn: number; lost: number;
  difference: number; bonus: number; points: number;
};
type Standings = {
  available: boolean; stale?: boolean; source?: string; groups?: { hemisphere: "north" | "south"; rows: Standing[] }[];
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
  const [imageFailed,setImageFailed] = useState(false);
  const code=team.code?.toUpperCase()||"";
  const crest=CRESTS[code];
  const localFlag=LOCAL_FLAGS[code];
  const src=crest||localFlag;
  return <div class="nations-team">
    <span class={`nations-crest nations-crest-${code.toLowerCase() || "neutral"}`}>
      {src&&!imageFailed
        ? <img src={`${ART}/${src}`}
            alt={crest?`Escudo de ${teamName(team)}`:`Bandera de ${teamName(team)}`}
            width="74" height="74" onError={()=>setImageFailed(true)}/>
        : <span class="nations-crest-flag" role="img" aria-label={`Identificador de ${teamName(team)}`}>
            {TEAM_FLAGS[code]||code||"🏉"}
          </span>}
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

function MatchTeamStats({ match, stats }: { match: Match; stats: TeamStat[] }) {
  return <table class="nations-metrics" aria-label="Estadísticas de juego">
    <thead><tr><th scope="col">{match.home.code}</th><th scope="col">Estadísticas de juego</th><th scope="col">{match.away.code}</th></tr></thead>
    <tbody>{stats.map(stat => <tr key={stat.key}>
      <td>{stat.home == null ? "—" : `${stat.home}${stat.unit}`}</td><th scope="row">{stat.label}</th><td>{stat.away == null ? "—" : `${stat.away}${stat.unit}`}</td>
    </tr>)}</tbody>
  </table>;
}

export function NationsScoreboard({ tz, layout = "full", matchId, fallback }: {
  tz: string; layout?: ScoreboardLayout; matchId?: string; fallback?: Match;
}) {
  const home = layout === "home";
  const compact = layout !== "full";
  const now = Date.now();
  const path = matchId ? `${API}/match?match_id=${encodeURIComponent(matchId)}` : `${API}/featured`;
  const { result, loading, error, retry } = useApi<Featured>(path, 25_000);
  const featured = result?.data;
  const match = featured?.match || fallback;
  if (!match) return home ? null : <p class="nations-note" role="status">
    {loading ? "Cargando partido…" : <>El marcador todavía no está disponible. <button type="button" onClick={retry}>Reintentar</button></>}
  </p>;
  const incidents = featured?.incidents || [];
  const stats = featured?.stats || [];
  const stale = match.status !== "final" && (featured?.stale || Boolean(error));
  const live = !stale && isNationsLiveMatch(match, now);
  const pending = match.status === "scheduled" && Date.parse(match.kickoff) <= now;
  const status = stale && score(match) ? "Último marcador confirmado"
    : pending || stale ? "Marcador pendiente" : statusLabel(match.status);
  const clock = match.status === "live" && featured?.minute != null ? ` · ${featured?.minute}′` : "";
  const badge = live
    ? match.status === "half-time" ? "En vivo · Entretiempo" : status + clock
    : status;

  if (home && !live) return null;
  return <>
    <article class={`nations-scoreboard${home ? " nations-scoreboard-home" : ""}`} aria-label={`${teamName(match.home)} vs ${teamName(match.away)} · Nations Championship`}>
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
      {!compact && stats.length > 0 && <MatchTeamStats match={match} stats={stats} />}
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
  if (!active.length) return null;

  return <section class="nations-home-live-list" aria-label="Partidos de Nations Championship en vivo">
    {active.map(match => <NationsScoreboard key={match.id} tz={tz} layout="home"
      matchId={match.id} fallback={match} />)}
  </section>;
}

// Historical results of the completed 2026 edition, not a live feed.
// Match-ups: official Nations Championship Finals Weekend format.
// Scores: Sky Sports finals results, cross-checked with UAR for Argentina.
const FINAL_RESULTS_2026 = [
  { place: 1, winner: "FRA", loser: "RSA", won: 40, lost: 34 },
  { place: 3, winner: "NZL", loser: "ENG", won: 26, lost: 8 },
  { place: 5, winner: "IRE", loser: "AUS", won: 38, lost: 14 },
  { place: 7, winner: "ARG", loser: "SCO", won: 34, lost: 26 },
  { place: 9, winner: "WAL", loser: "JPN", won: 40, lost: 10 },
  { place: 11, winner: "ITA", loser: "FIJ", won: 23, lost: 21 },
] as const;

export function NationsFinalRanking({ compact = false }: { compact?: boolean }) {
  if (compact) return <section class="nations-section" aria-label="Resultado final Nations Championship 2026">
    <p><strong>Los Pumas · 7.º puesto final</strong> · Argentina 34–26 Escocia</p>
    <a class="nations-cta" href={NATIONS_HASH}>Clasificación definitiva 2026 →</a>
  </section>;
  return <section class="nations-section" aria-labelledby="nations-final-ranking">
    <h2 id="nations-final-ranking">Clasificación definitiva · 2026</h2>
    <p class="nations-note">Torneo finalizado el 29/11/2026. Puestos definidos por los seis partidos de cierre; no se suman puntos a la tabla de fase regular.</p>
    <div class="nations-table-wrap" tabIndex={0}>
      <table class="nations-table">
        <caption>Posiciones finales de las 12 selecciones</caption>
        <thead><tr><th scope="col">Puesto</th><th scope="col">Selección</th><th scope="col">Marcador final</th></tr></thead>
        <tbody>{FINAL_RESULTS_2026.flatMap(row => [
          { place: row.place, code: row.winner, score: row.won, against: row.lost },
          { place: row.place + 1, code: row.loser, score: row.lost, against: row.won },
        ]).map(row => <tr key={row.place} class={row.code === "ARG" ? "nations-argentina" : ""}>
          <td>{row.place}</td><th scope="row">{TEAM_NAMES[row.code]}</th><td>{row.score}–{row.against}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p class="nations-note">Fuentes: <a href="https://nationschampionshiprugby.com/en/news/explained-how-does-nations-championship-finals-weekend-work" target="_blank" rel="noopener noreferrer">Formato oficial</a> · <a href="https://www.skysports.com/rugby-union/news/13615041/nations-championship-results-france-beat-south-africa-in-final-as-england-lose-to-new-zealand-plus-ireland-topple-australia" target="_blank" rel="noopener noreferrer">Resultados de las finales</a> · <a href="https://uar.com.ar/los-pumas-cerraron-el-2026-con-triunfo/" target="_blank" rel="noopener noreferrer">UAR: séptimo puesto</a>.</p>
  </section>;
}

function TournamentStandings() {
  const { result, loading, retry } = useApi<Standings>(`${API}/standings`, 60_000);
  const data = result?.data;
  return <section class="nations-section" aria-labelledby="nations-standings">
    <h2 id="nations-standings">Fase regular · tabla por hemisferio</h2>
    <p class="nations-note">Seis jornadas, hasta el 21/11/2026. Los puntos de grupos no representan la clasificación definitiva.</p>
    {data?.stale && <p class="nations-note">Última tabla disponible de {data.source || "la fuente oficial"}.</p>}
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

function TournamentFixtures({ tz, selected, onSelect }: {
  tz: string; selected?: string; onSelect: (id: string) => void;
}) {
  const { result, loading, retry } = useApi<Fixtures>(`${API}/fixtures`, 30_000);
  const [tab, setTab] = useState<"upcoming" | "results">("results");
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
        <div class="nations-filters">
          <span>{match.status === "scheduled" && Date.parse(match.kickoff) <= now ? "Pendiente de confirmación" : statusLabel(match.status)}</span>
          {score(match) !== null && <button type="button" aria-pressed={selected === match.id}
            aria-label={`Ver estadísticas de ${teamName(match.home)} vs ${teamName(match.away)}`}
            onClick={() => onSelect(match.id)}>Ver estadísticas</button>}
        </div>
      </li>)}
    </ul> : loading ? <p class="nations-note" role="status">Cargando el calendario…</p> :
      !data?.available ? <p class="nations-note">Calendario temporalmente no disponible. <button type="button" onClick={retry}>Reintentar</button></p> :
      <p class="nations-note">No hay partidos confirmados con este filtro.</p>}
  </section>;
}

export function NationsChampionshipPage({ tz }: { tz: string }) {
  const [selected, setSelected] = useState<string>();
  const scoreboard = useRef<HTMLDivElement>(null);
  function selectMatch(id: string) {
    setSelected(id);
    scoreboard.current?.focus();
    scoreboard.current?.scrollIntoView({ block: "start" });
  }
  return <section class="sport-landing nations-page">
    <a class="nations-back" href={RUGBY_HASH}>← Volver a Rugby</a>
    <div class="view-heading"><div>
      <span class="eyebrow">Latente · Rugby internacional</span>
      <h1>Nations Championship 2026</h1>
      <p>El torneo de doce selecciones de los hemisferios Norte y Sur.</p>
    </div></div>
    <NationsFinalRanking />
    <div ref={scoreboard} tabIndex={-1}>
      {selected && <div class="nations-filters"><button type="button" onClick={() => setSelected(undefined)}>Volver al partido destacado</button></div>}
      {selected && <NationsScoreboard tz={tz} matchId={selected} />}
    </div>
    <TournamentStandings />
    <TournamentFixtures tz={tz} selected={selected} onSelect={selectMatch} />
    <p class="nations-note">Datos de World Rugby y Nations Championship · <a href={TOURNAMENT} target="_blank" rel="noopener noreferrer">Sitio del campeonato ↗</a></p>
  </section>;
}
