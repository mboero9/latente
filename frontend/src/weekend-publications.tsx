import { useState } from "preact/hooks";
import { useApi } from "./api";
import { isNationsLiveMatch } from "./nations-featured-match";
import snapshot from "./weekend-publications-data.json";
import "./weekend-publications.css";

const BRAND = "/images/brand/latente-logo-420.webp";
const NATIONS = "/api/rugby/nations-championship";
const PUMAS_MATCH = "01dcdaf6-4559-45e7-a55c-b50390bafe2a";
const HIGHLIGHTS = "https://gol.conmebol.com/libertadores/es/video/palmeiras-vs-estudiantes-highlights-conmebol-libertadores-2026";
const GOAL = "https://www.youtube.com/watch?v=chuKq0OYKf4";
const TEAM_NAMES: Record<string, string> = {
  FRA: "Francia", ENG: "Inglaterra", IRE: "Irlanda", SCO: "Escocia", WAL: "Gales", ITA: "Italia",
  RSA: "Sudáfrica", NZL: "Nueva Zelanda", AUS: "Australia", ARG: "Argentina", JPN: "Japón", FIJ: "Fiyi",
};
type Team = { code: string | null; name: string };
type RugbyMatch = {
  id: string; kickoff: string; venue: string | null; home: Team; away: Team;
  status: string; home_score: number | null; away_score: number | null;
};
type Fixtures = { available: boolean; stale?: boolean; matches?: RugbyMatch[] };
type Group = typeof snapshot.standings[number];
type Standings = { available: boolean; stale?: boolean; groups?: Group[] };

function PublicationBrand() {
  return <a class="weekend-brand" href="#/" aria-label="Latente, inicio">
    <img src={BRAND} width="150" height="50" alt="Logo original de Latente" />
  </a>;
}

function TeamBadge({ src, name }: { src: string; name: string }) {
  return <div class="weekend-team">
    <span class="weekend-crest"><img src={src} width="92" height="92" alt={`Escudo de ${name}`} loading="lazy" /></span>
    <strong>{name}</strong>
  </div>;
}

export function PalmeirasFinalPublication() {
  const [playing, setPlaying] = useState(false);
  return <article class="weekend-publication weekend-football" id="palmeiras-campeon-2026" aria-labelledby="palmeiras-champion-title">
    <div class="weekend-hero">
      <div class="weekend-publication-heading">
        <span class="weekend-kicker">CONMEBOL LIBERTADORES<br /><b>FINAL 2026 · MONTEVIDEO</b></span>
        <PublicationBrand />
      </div>
      <span class="weekend-edition">28 NOVIEMBRE 2026 · FINALIZADO</span>
      <h2 id="palmeiras-champion-title">Palmeiras, campeón de América</h2>
      <p class="weekend-deck">La cuarta estrella del Verdão</p>
      <div class="weekend-scoreline">
        <TeamBadge src="/images/clubs/palmeiras.webp" name="Palmeiras" />
        <div class="weekend-score"><span>RESULTADO FINAL</span><strong>1 <i>–</i> 0</strong><small>ESTADIO CENTENARIO</small></div>
        <TeamBadge src="/images/clubs/estudiantes-de-la-plata.webp" name="Estudiantes" />
      </div>
      <p class="weekend-goal"><b>52′ · Ramón Sosa</b><span>Asistencia de Jhon Arias</span></p>
      <div class="weekend-stars" aria-label="Cuatro títulos de Copa Libertadores">★ ★ ★ ★ <span>1999 · 2020 · 2021 · 2026</span></div>
    </div>
    <div class="weekend-football-body">
      <div class="weekend-recap">
        <span class="weekend-section-label">EL GOL QUE DECIDIÓ LA COPA</span>
        <h3>Sosa apareció y el título viaja a Brasil</h3>
        <p>Palmeiras venció 1–0 a Estudiantes en el Centenario. Tras un primer tiempo sin goles, Jhon Arias asistió de cabeza a Ramón Sosa, que definió en el área al comienzo del complemento. El equipo de Abel Ferreira sostuvo la ventaja y conquistó su cuarta Libertadores.</p>
        <div class="weekend-actions">
          <a class="weekend-action-primary" href={GOAL} target="_blank" rel="noopener noreferrer">▶ Ver el gol de Sosa ↗</a>
          <a href={HIGHLIGHTS} target="_blank" rel="noopener noreferrer">Resumen oficial ↗</a>
        </div>
      </div>
      <div class="weekend-video-block">
        <div class="weekend-video">
          {playing ? <iframe src="https://www.youtube-nocookie.com/embed/NO-36T-l0Bk?autoplay=1&rel=0"
            title="Resumen oficial: Palmeiras 1–0 Estudiantes · Final Libertadores 2026"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            : <button type="button" onClick={() => setPlaying(true)} aria-label="Reproducir el resumen oficial de la final de Libertadores 2026">
              <img src="/images/publications/palmeiras-final-official.jpg" width="480" height="360" alt="Resumen oficial de CONMEBOL: Palmeiras 1–0 Estudiantes" loading="lazy" />
              <span class="weekend-play" aria-hidden="true">▶</span>
            </button>}
        </div>
        <p>Video oficial de CONMEBOL · <a href={HIGHLIGHTS} target="_blank" rel="noopener noreferrer">Abrir resumen ↗</a></p>
      </div>
    </div>
  </article>;
}

function argentinaTime(iso: string) {
  return new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}

function ZoneTable({ group }: { group: Group }) {
  return <div class="weekend-zone">
    <table>
      <caption>Zona {group.hemisphere === "north" ? "Norte" : "Sur"}</caption>
      <thead><tr><th scope="col">#</th><th scope="col">Selección</th><th scope="col">PJ</th><th scope="col">Pts</th></tr></thead>
      <tbody>{group.rows.map(row => <tr key={row.team.code} class={row.team.code === "ARG" || row.team.code === "SCO" ? "weekend-zone-highlight" : ""}>
        <td>{row.rank}</td><th scope="row">{TEAM_NAMES[row.team.code] || row.team.name}</th><td>{row.played}</td><td><b>{row.points}</b></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

export function PumasScotlandPublication() {
  const fixturesApi = useApi<Fixtures>(`${NATIONS}/fixtures`, 30_000);
  const standingsApi = useApi<Standings>(`${NATIONS}/standings`, 60_000);
  const fixtures = fixturesApi.result?.data;
  const standings = standingsApi.result?.data;
  const matches = fixtures?.available && fixtures.matches?.length ? fixtures.matches : snapshot.fixtures;
  const groups = standings?.available && standings.groups?.length === 2 ? standings.groups : snapshot.standings;
  const match = matches.find(row => row.id === PUMAS_MATCH) || snapshot.fixtures.find(row => row.id === PUMAS_MATCH)!;
  const now = Date.now();
  const live = !fixturesApi.error && !fixtures?.stale && isNationsLiveMatch(match, now);
  const final = match.status === "final";
  const hasScore = (final || live) && match.home_score != null && match.away_score != null;
  const argentinaScore = match.home.code === "ARG" ? match.home_score : match.away_score;
  const scotlandScore = match.home.code === "SCO" ? match.home_score : match.away_score;
  const pending = !live && !final && now >= Date.parse(match.kickoff);
  const status = final ? "RESULTADO FINAL" : live ? "EN VIVO" : pending ? "ESPERANDO MARCADOR" : "DOMINGO 29 DE NOVIEMBRE";
  const finals = matches.filter(row => Date.parse(row.kickoff) >= Date.parse("2026-11-27T00:00:00Z"));
  const freshFixtures = fixtures?.available && !fixtures.stale && !fixturesApi.error;
  return <article class="weekend-publication weekend-rugby" id="pumas-escocia-2026" aria-labelledby="pumas-scotland-title">
    <div class="weekend-hero">
      <div class="weekend-publication-heading">
        <span class="weekend-kicker"><img src="/images/rugby-nations/nations.svg" width="26" height="30" alt="" /> <span>NATIONS CHAMPIONSHIP<br /><b>FINALES · TWICKENHAM</b></span></span>
        <PublicationBrand />
      </div>
      <span class="weekend-edition">{status}</span>
      <h2 id="pumas-scotland-title">Los Pumas ante Escocia</h2>
      <p class="weekend-deck">La definición por el séptimo puesto</p>
      <div class="weekend-scoreline">
        <TeamBadge src="/images/rugby-nations/argentina.svg" name="Los Pumas" />
        <div class={`weekend-score${live ? " weekend-score-live" : ""}`} aria-live="polite" aria-atomic="true">
          <span>{hasScore ? final ? "FINAL" : "EN JUEGO" : "HORA ARGENTINA"}</span>
          <strong>{hasScore ? <>{argentinaScore} <i>–</i> {scotlandScore}</> : pending ? "vs." : argentinaTime(match.kickoff)}</strong>
          <small>{hasScore ? "ARGENTINA · ESCOCIA" : "29 NOV · LONDRES"}</small>
        </div>
        <TeamBadge src="/images/rugby-nations/scotland.svg" name="Escocia" />
      </div>
      <p class="weekend-rugby-context">Ambos terminaron cuartos en su hemisferio.<br />El ganador se queda con el 7.º lugar del torneo.</p>
      <a class="weekend-rugby-follow" href="#/sport/rugby/nations-championship">Partido, estadísticas y calendario →</a>
    </div>
    <div class="weekend-rugby-body">
      <div class="weekend-section-heading"><h3>Así terminaron las zonas</h3><span>FASE REGULAR · 6 FECHAS</span></div>
      <div class="weekend-zones">{groups.map(group => <ZoneTable group={group} key={group.hemisphere} />)}</div>
      <div class="weekend-section-heading"><h3>Fin de semana de finales</h3><span>27–29 NOV</span></div>
      <ul class="weekend-finals">{finals.map(row => {
        const done = row.status === "final" && row.home_score != null && row.away_score != null;
        const active = freshFixtures && isNationsLiveMatch(row, now) && row.home_score != null && row.away_score != null;
        return <li key={row.id} class={row.id === PUMAS_MATCH ? "weekend-finals-pumas" : ""}>
          <span>{TEAM_NAMES[row.home.code || ""] || row.home.name}</span>
          <div><strong>{done || active ? `${row.home_score}–${row.away_score}` : "vs."}</strong>
            <small>{done ? "FINAL" : active ? "EN VIVO" : `${new Date(row.kickoff).getUTCDate()}/11 · ${argentinaTime(row.kickoff)} ARG`}</small></div>
          <span>{TEAM_NAMES[row.away.code || ""] || row.away.name}</span>
        </li>;
      })}</ul>
      {(!freshFixtures || !standings?.available || standingsApi.error || standings.stale) &&
        <p class="weekend-snapshot-note">{fixturesApi.error || standingsApi.error ? "Últimos datos disponibles. " : ""}Base verificada el 28/11 a las 19:51 de Argentina.</p>}
      <div class="weekend-actions">
        <a class="weekend-action-primary" href="#/sport/rugby/nations-championship">Ver toda la cobertura →</a>
        <a href="https://uar.com.ar/los-pumas-cerraran-el-ano-ante-escocia-en-twickenham/" target="_blank" rel="noopener noreferrer">Formación de Los Pumas ↗</a>
      </div>
    </div>
  </article>;
}

export function WeekendPublications({ section }: { section: "home" | "libertadores" | "rugby" }) {
  // Finished editorial recaps must not mask the current sports dashboard.
  // Keep the historical rugby publication in source, but do not mount it.
  if (section !== "libertadores") return null;
  if (Date.now() >= Date.parse("2026-12-02T03:00:00Z")) return null;
  return <div class="weekend-publications" aria-label="Publicaciones destacadas de Latente">
    <PalmeirasFinalPublication />
  </div>;
}
