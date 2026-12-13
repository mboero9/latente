import { uiLocale } from "./ui-locale";
/** Historical snapshots dated individually, with sourced Messi update 17 Oct 2026.
 * All other retired players retain the IFFHS March 2023 historical cutoff.
 * Career goals include competitive senior clubs and senior international matches;
 * excludes club friendlies, youth matches, and shootout penalties.
 */
import { HistoricalHonours } from "./historical-honours";
import { HistoricalAssists, HistoricalRecords } from "./historical-assists";
import { HistoricalLeagueArchive } from "./historical-leagues";
import { HistoricalConmebolCups } from "./historical-conmebol";
import { HistoricalGoalInvolvements } from "./historical-goal-involvements";
import { InternationalHistoricGoals, ImportedLeagueScorers } from "./historical-international";
import { useApi } from "./api";
import { HistoricFlag } from "./historic-flags";
import { HistoricClubCrest, HistoricPlayerPortrait } from "./historic-media";
import {ACTIVE_CAREER_BASELINES} from "./career-goals";
import {useCareerGoals} from "./use-career-goals";
import { lazy, Suspense } from "preact/compat";
import { SportNavLogo } from "./sport-nav-logo";
import "./history-sports.css";

const HistoricalSportContent = lazy(() => import("./historical-sports")
  .then(module => ({ default: module.HistoricalSportContent })));

const historicalSports = [
  { slug: "football", label: "Fútbol", icon: "⚽" },
  { slug: "basketball", label: "Básquet mundial", icon: "🏀" },
  { slug: "nba", label: "NBA", icon: "🏀" },
  { slug: "f1", label: "Fórmula 1", icon: "🏎️" },
  { slug: "nfl", label: "NFL", icon: "🏈" },
  { slug: "nhl", label: "NHL", icon: "🏒" },
  { slug: "tennis", label: "Tenis", icon: "🎾" },
  { slug: "mlb", label: "MLB", icon: "⚾" },
  { slug: "rugby", label: "Rugby mundial", icon: "🏉" },
  { slug: "boxing", label: "Boxeo", icon: "🥊" },
  { slug: "mma", label: "UFC", icon: "🥋" },
  { slug: "motogp", label: "MotoGP", icon: "🏍️" },
] as const;

type HistoricScorer = {name:string;country:string;flag:string;goals:number;club:string;teamId?:number;playerId?:number;asOf:string;source?:string};
const rows: HistoricScorer[] = [
  { ...ACTIVE_CAREER_BASELINES["Cristiano Ronaldo"], country: "Portugal", flag: "🇵🇹", club: "Al Nassr (2026)", teamId: 2939, playerId: 874 },
  { ...ACTIVE_CAREER_BASELINES["Lionel Messi"], country: "Argentina", flag: "🇦🇷", club: "Inter Miami CF (actual, 2026)", teamId: 9568, playerId: 154 },
  { name: "Pelé", country: "Brasil", flag: "🇧🇷", goals: 762, club: "Santos (histórico)", teamId: 128, asOf: "31/03/2023" },
  { name: "Romário", country: "Brasil", flag: "🇧🇷", goals: 755, club: "Vasco da Gama (histórico)", asOf: "31/03/2023" },
  { name: "Ferenc Puskás", country: "Hungría / España", flag: "🇭🇺", goals: 724, club: "Real Madrid (histórico)", teamId: 541, asOf: "31/03/2023" },
  { name: "Josef Bican", country: "Austria / Checoslovaquia", flag: "🇦🇹", goals: 722, club: "Slavia Praga (histórico)", asOf: "31/03/2023" },
  { name: "Jimmy Jones", country: "Irlanda del Norte", flag: "🇬🇧", goals: 648, club: "Glenavon (histórico)", asOf: "31/03/2023" },
  { name: "Gerd Müller", country: "Alemania", flag: "🇩🇪", goals: 634, club: "Bayern Múnich (histórico)", teamId: 157, asOf: "31/03/2023" },
  { name: "Joe Bambrick", country: "Irlanda del Norte", flag: "🇬🇧", goals: 629, club: "Linfield (histórico)", asOf: "31/03/2023" },
  { name: "Abe Lenstra", country: "Países Bajos", flag: "🇳🇱", goals: 624, club: "SC Heerenveen (histórico)", asOf: "31/03/2023" },
  { name: "Eusébio", country: "Portugal", flag: "🇵🇹", goals: 619, club: "Benfica (histórico)", teamId: 211, asOf: "31/03/2023" },
];
function useVerifiedWorldRows(){
  const goals=useCareerGoals();
  return rows.map(row=>goals[row.name]?{...row,...goals[row.name]}:row);
}
function ReferenceBadge({ name, playerId, country }: {
  name:string; playerId?:number; country:string;
}) {
  return <span class="historic-teaser-identity">
    <HistoricPlayerPortrait name={name} playerId={playerId}/>
    <HistoricFlag country={country} compact/>
  </span>;
}
export function WorldScorersTeaser() {
  const liveRows=useVerifiedWorldRows();
  return <section class="panel world-scorers-teaser">
    <span class="eyebrow">ARCHIVO DEL FÚTBOL</span>
    <h2>Goleadores históricos del mundo</h2>
    <p class="updated">Messi: al menos {liveRows.find(p=>p.name==="Lionel Messi")?.goals} goles (corte 17/10/2026 o dato posterior verificado); Ronaldo: {liveRows.find(p=>p.name==="Cristiano Ronaldo")?.goals} goles al {liveRows.find(p=>p.name==="Cristiano Ronaldo")?.asOf}. Otros registros: IFFHS.</p>
    {liveRows.slice(0,2).map((p,i)=><div class="world-scorer-line" key={p.name}>
      <span>{i+1}.</span><ReferenceBadge name={p.name} playerId={p.playerId} country={p.country} />
      <strong><span data-no-translate>{p.name}</span></strong><span class="world-scorer-count">{p.goals}</span>
    </div>)}
    <a class="world-scorer-link" href="#/world-scorers">Ver goleadores y copas internacionales →</a>
  </section>;
}
/** Complete scorers table, also displayed as its own block on the homepage. */
export function WorldScorersSection() {
  const liveRows=useVerifiedWorldRows();
  const {result: crestResult}=useApi<Record<string,number>>("/api/history/club-crests",0);
  const logos=crestResult?.data || {};
  const ronaldo=liveRows.find(p=>p.name==="Cristiano Ronaldo");
  return <section class="world-scorers-section" id="goleadores-historicos">

    <div class="view-heading"><div><span class="eyebrow">ARCHIVO DEPORTIVO · GOLES Y COPAS</span><h2>Goleadores históricos del mundo</h2></div></div>
    <p class="coverage-notice">Goles oficiales de carrera, clubes y selección mayor. Ronaldo tiene corte al <strong>{ronaldo?.asOf||"12/10/2026"}</strong>; Messi, al menos 936 goles confirmados al <strong>17 de octubre de 2026</strong>, más goles MLS posteriores verificados cuando estén importados; para los demás jugadores retirados se conserva el registro IFFHS histórico del 31 de marzo de 2023. Las cifras son una fotografía fechada, no un marcador en vivo, y pueden variar por el criterio estadístico. Clubes mostrados: los actuales de Messi y Ronaldo; los de los demás jugadores son de referencia histórica.</p>
    <div class="panel table-scroll">
      <table class="scorers-table"><thead><tr><th>#</th><th>Jugador</th><th>País</th><th>Club mostrado</th><th>Goles oficiales</th><th>Actualizado</th></tr></thead>
      <tbody>{liveRows.map((p,i)=><tr key={p.name}>
        <td>{i+1}</td>
        <th scope="row"><span class="historic-scorer-name">
          <HistoricPlayerPortrait name={p.name} playerId={p.playerId}/>
          <span><span data-no-translate>{p.name}</span></span>
        </span></th>
        <td><span class="historic-country-cell"><HistoricFlag country={p.country}/>{p.country}</span></td>
        <td><span class="historic-scorer-club">
          <HistoricClubCrest name={p.club.split(" (")[0]}
            verifiedId={logos[p.club.split(" (")[0]]} fallbackId={p.teamId}/>
          <span>{p.club}</span>
        </span></td><td><strong>{p.goals.toLocaleString(uiLocale())}</strong></td><td>{p.asOf}</td>
      </tr>)}</tbody></table>
    </div>
    <p class="updated">Fuentes: <a href="https://messivsronaldo17.com/" target="_blank" rel="noopener noreferrer">recuento base de Ronaldo y Messi, 12/10/2026 ↗</a> · <a href="https://www.spl.com.sa/en/videos/youtube/ronaldo-gets-goal-982-as-al-nassr-triumph-powered-by-toyota" target="_blank" rel="noopener noreferrer">Saudi Pro League, gol 982 de Ronaldo (23/10/2026) ↗</a> · <a href="https://as.com/us/futbol/lionel-messi-firma-un-doblete-y-guia-la-victoria-del-inter-miami-ante-atlanta-united-f202610-n/" target="_blank" rel="noopener noreferrer">Messi, doblete 17/10/2026 ↗</a> · <a href="https://www.iffhs.com/posts/2670" target="_blank" rel="noopener noreferrer">IFFHS, históricos retirados ↗</a>. Se actualizarán los jugadores activos cuando se verifiquen nuevos goles.</p>
  </section>;
}

export function WorldScorersPage({ sport }: { sport?: string }) {
  const selected = historicalSports.find(entry => entry.slug === sport) ?? historicalSports[0];
  return <div class="history-sports historical-archive-page">
    <header class="view-heading history-sports-heading"><div>
      <h1>Histórico deportivo</h1>
    </div></header>
    <nav class="history-sports-nav" aria-label="Históricos por deporte">
      {historicalSports.map(entry => <a key={entry.slug}
        href={entry.slug === "football" ? "#/world-scorers" : "#/world-scorers/" + entry.slug}
        aria-current={entry.slug === selected.slug ? "page" : undefined}>
        <span class="history-sports-mark" aria-hidden="true">
          <SportNavLogo slug={entry.slug} fallback={entry.icon} />
        </span>
        <span>{entry.label}</span>
      </a>)}
    </nav>
    {selected.slug === "football" ? <FootballHistory /> :
      <Suspense fallback={<p role="status">Cargando histórico…</p>}>
        <HistoricalSportContent key={selected.slug} sport={selected.slug} />
      </Suspense>}
  </div>;
}

function FootballHistory() {
  return <div class="world-scorers-page historical-archive-page">
    <div class="view-heading"><div><span class="eyebrow">LATENTE · ARCHIVO DEL DEPORTE</span>
      <h2>Histórico del fútbol</h2>
      <p>Los grandes goleadores, asistidores, títulos y récords del deporte.</p>
    </div></div>
    <nav class="historic-archive-nav" aria-label="Secciones históricas">
      <a href="#/world-scorers" onClick={()=>document.getElementById("historicos-ligas")?.scrollIntoView({behavior:"smooth"})}>Ligas históricas</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("goleadores-historicos")?.scrollIntoView({behavior:"smooth"})}>Goleadores</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("selecciones-goleadores")?.scrollIntoView({behavior:"smooth"})}>Selecciones y copas</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("copas-conmebol")?.scrollIntoView({behavior:"smooth"})}>Libertadores y Sudamericana</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("historicos-goles-asistencias")?.scrollIntoView({behavior:"smooth"})}>G+A</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("ligas-goleadores-disponibles")?.scrollIntoView({behavior:"smooth"})}>Otras ligas</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("asistencias-historicas")?.scrollIntoView({behavior:"smooth"})}>Asistencias</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("records-historicos")?.scrollIntoView({behavior:"smooth"})}>Récords</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("copas-clubes")?.scrollIntoView({behavior:"smooth"})}>Clubes</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("copas-selecciones")?.scrollIntoView({behavior:"smooth"})}>Selecciones</a>
    </nav>
    <HistoricalLeagueArchive/>
    <InternationalHistoricGoals/>
    <HistoricalConmebolCups/>
    <ImportedLeagueScorers/>
    <WorldScorersSection/>
    <HistoricalGoalInvolvements/>
    <HistoricalAssists/>
    <HistoricalRecords/>
    <HistoricalHonours/>
    <p class="updated"><a href="/creditos-imagenes.html" target="_blank" rel="noopener noreferrer">Créditos de imágenes ↗</a> · <a href="/creditos-historicos.html" target="_blank" rel="noopener noreferrer">Escudos y retratos de copas ↗</a></p>
  </div>;
}

