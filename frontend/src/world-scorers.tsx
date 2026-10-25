import { uiLocale } from "./ui-locale";
/** Historical snapshots dated individually, with sourced Messi update 17 Oct 2026.
 * All other retired players retain the IFFHS March 2023 historical cutoff.
 * Career goals include competitive senior clubs and senior international matches;
 * excludes club friendlies, youth matches, and shootout penalties.
 */
import { HistoricalHonours } from "./historical-honours";
import { HistoricalAssists, HistoricalRecords } from "./historical-assists";
import { HistoricalLeagueArchive } from "./historical-leagues";
import { InternationalHistoricGoals, ImportedLeagueScorers } from "./historical-international";
import { useApi } from "./api";
import { HistoricFlag } from "./historic-flags";
import { HistoricClubCrest, HistoricPlayerPortrait } from "./historic-media";
import historicalEvents from "./historical-verified-events.json";
type HistoricScorer = {name:string;country:string;flag:string;goals:number;club:string;teamId?:number;playerId?:number;asOf:string;source?:string};
const rows: HistoricScorer[] = [
  { name: "Cristiano Ronaldo", country: "Portugal", flag: "🇵🇹", goals: 981, club: "Al Nassr (2026)", teamId: 2939, playerId: 874, asOf: "12/10/2026", source: "https://messivsronaldo17.com/" },
  { name: "Lionel Messi", country: "Argentina", flag: "🇦🇷", goals: 936, club: "Inter Miami CF (actual, 2026)", teamId: 9568, playerId: 154, asOf: "17/10/2026", source: "https://as.com/us/futbol/lionel-messi-firma-un-doblete-y-guia-la-victoria-del-inter-miami-ante-atlanta-united-f202610-n/" },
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
type MessiReport={career_best_known:number|null};
export function useVerifiedWorldRows(){
  const {result}=useApi<MessiReport>("/api/players/messi/goals?season=2026",60000);
  const seen=new Set<string>();
  return rows.map(r=>{
    const events=historicalEvents.events.filter(event=>{
      if(event.player!==r.name||seen.has(event.event_id))return false;
      seen.add(event.event_id);
      // Do not count events dated before the documented career baseline.
      const [day,month,year]=r.asOf.split("/");
      return event.date > `${year}-${month}-${day}`
        && Number.isInteger(event.goals) && event.goals>0;
    });
    const verified=events.reduce((sum,event)=>sum+event.goals,0);
    const last=events.at(-1);
    const dated=last?.date.split("-").reverse().join("/")||r.asOf;
    const updated={...r,goals:r.goals+verified,asOf:dated,source:last?.official_source||r.source};
    return r.name==="Lionel Messi"&&result?.data?.career_best_known!=null
      ? {...updated,goals:Math.max(updated.goals,result.data.career_best_known)} : updated;
  });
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
    <p class="updated">Nota sobre Ronaldo: la Saudi Pro League acredita el gol 982 del 23/10/2026, pero Opta lo clasifica como autogol de Andrei Girotto (981). Latente sigue la atribución oficial de la competición y conserva la discrepancia documentada. <a href="https://www.spl.com.sa/en/videos/youtube/ronaldo-gets-goal-982-as-al-nassr-triumph-powered-by-toyota" target="_blank" rel="noopener noreferrer">Saudi Pro League ↗</a> · <a href="https://www.espn.com/soccer/story/_/id/46751020/cristiano-ronaldo-goal-tracker-road-1000-career-goals" target="_blank" rel="noopener noreferrer">ESPN / Opta ↗</a>.</p>
    <p class="updated">Fuentes: <a href="https://messivsronaldo17.com/" target="_blank" rel="noopener noreferrer">recuento base de Ronaldo y Messi, 12/10/2026 ↗</a> · <a href="https://www.spl.com.sa/en/videos/youtube/ronaldo-gets-goal-982-as-al-nassr-triumph-powered-by-toyota" target="_blank" rel="noopener noreferrer">Saudi Pro League, gol 982 de Ronaldo (23/10/2026) ↗</a> · <a href="https://as.com/us/futbol/lionel-messi-firma-un-doblete-y-guia-la-victoria-del-inter-miami-ante-atlanta-united-f202610-n/" target="_blank" rel="noopener noreferrer">Messi, doblete 17/10/2026 ↗</a> · <a href="https://www.iffhs.com/posts/2670" target="_blank" rel="noopener noreferrer">IFFHS, históricos retirados ↗</a>. Se actualizarán los jugadores activos cuando se verifiquen nuevos goles.</p>
  </section>;
}

/** Dedicated history route keeps all three tables as individual sections. */
export function WorldScorersPage() {
  return <div class="world-scorers-page historical-archive-page">
    <div class="view-heading"><div><span class="eyebrow">LATENTE · ARCHIVO DEL DEPORTE</span>
      <h1>Histórico del fútbol</h1>
      <p>Los grandes goleadores, asistidores, títulos y récords del deporte.</p>
    </div></div>
    <nav class="historic-archive-nav" aria-label="Secciones históricas">
      <a href="#/world-scorers" onClick={()=>document.getElementById("historicos-ligas")?.scrollIntoView({behavior:"smooth"})}>Ligas históricas</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("goleadores-historicos")?.scrollIntoView({behavior:"smooth"})}>Goleadores</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("selecciones-goleadores")?.scrollIntoView({behavior:"smooth"})}>Selecciones y copas</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("ligas-goleadores-disponibles")?.scrollIntoView({behavior:"smooth"})}>Otras ligas</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("asistencias-historicas")?.scrollIntoView({behavior:"smooth"})}>Asistencias</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("records-historicos")?.scrollIntoView({behavior:"smooth"})}>Récords</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("copas-clubes")?.scrollIntoView({behavior:"smooth"})}>Clubes</a>
      <a href="#/world-scorers" onClick={()=>document.getElementById("copas-selecciones")?.scrollIntoView({behavior:"smooth"})}>Selecciones</a>
    </nav>
    <HistoricalLeagueArchive/>
    <InternationalHistoricGoals/>
    <ImportedLeagueScorers/>
    <WorldScorersSection/>
    <HistoricalAssists/>
    <HistoricalRecords/>
    <HistoricalHonours/>
    <p class="updated"><a href="/creditos-imagenes.html" target="_blank" rel="noopener noreferrer">Créditos de imágenes ↗</a></p>
  </div>;
}
