import { uiLocale } from "./ui-locale";
import {useState} from "preact/hooks";
import {useApi} from "./api";
import {TeamMark} from "./team-mark";
import type {SportCompetition} from "./sport-country-explorer";

type Game={
 id:number|null; date:string|{start?:string};league_id?:number|string;
 home:string;away:string;home_logo?:string|null;away_logo?:string|null;
 home_score:number|null;away_score:number|null;status:string;
};
type TableRow={
 team_id:number|string;team:string;group:string|null;rank:number|null;
 played:number|null;won:number|null;drawn:number|null;lost:number|null;
 scored:number|null;conceded:number|null;points:number|null;logo?:string|null;
};
type TeamStat={team:string;played:number;won:number;lost:number;drawn:number;scored:number;conceded:number};
type LeagueData={
 league_id:number;season:number;played:Game[];upcoming:Game[];
 pending_without_final:number;season_matches_total:number;
 season_finished_total:number;teams_identified:number;
 standings:TableRow[];standings_available:boolean;
 statistics:TeamStat[];statistics_partial:boolean;data_available:boolean;
 updated_at:string|null;source:string;coverage_message:string;
};
const number=(n:number|null|undefined)=>n??"—";
const day=(g:Game)=>new Date(typeof g.date==="string"?g.date:g.date.start||"").toLocaleDateString(
 "es-AR",{day:"2-digit",month:"short",timeZone:"America/Argentina/Buenos_Aires"});
function Games({items,empty}:{items:Game[];empty:string}){
 if(!items.length)return <p class="coverage-notice">{empty}</p>;
 return <div class="ms-league-games">{items.map((g,i)=>
  <div class="ms-league-game" key={g.id??i}>
   <small>{day(g)}</small>
   <strong><TeamMark name={g.home} logo={g.home_logo}/><span data-no-translate>{g.home}</span></strong>
   <b>{g.home_score===null||g.away_score===null?"vs":`${g.home_score} : ${g.away_score}`}</b>
   <strong><TeamMark name={g.away} logo={g.away_logo}/><span data-no-translate>{g.away}</span></strong>
   <small>{g.status}</small>
  </div>)}</div>;
}
export function SportLeagueDetail({sport,competition}:{sport:string;competition:SportCompetition}){
 const years=competition.seasons;
 const [chosenYear,setChosenYear]=useState<number|null>(null);
 const [tab,setTab]=useState<"upcoming"|"past">("upcoming");
 const season=chosenYear!==null&&years.includes(chosenYear)?chosenYear:years[0]||null;
 const {result,loading,error,retry}=useApi<LeagueData>(
   competition.provider_id!==null&&season!==null?
   `/api/sports/${sport}/league?league_id=${competition.provider_id}&season=${season}`:null,
   120000);
 const d=result?.data;
 const show=tab==="past"?d?.played||[]:d?.upcoming||[];
 return <section class="ms-league-detail panel" id="ms-league-detail"
  aria-label={`Datos de ${competition.name}`}>
  <div class="ms-league-head">
   <div><span class="eyebrow">DATOS DENTRO DE LATENTE · {competition.country}</span>
    <h2>{competition.name}</h2>
    <p class="updated">{competition.provider_id===null?
      "La federación está verificada, pero no existe una correspondencia segura con un ID de API-Sports.":
      d?.updated_at?`Actualizado: ${new Date(d.updated_at).toLocaleString(uiLocale())}`:
      "Esperando la primera sincronización de esta liga."}</p>
   </div>
   {years.length>0&&<label class="season-label">Temporada
    <select value={season??""} onChange={e=>setChosenYear(Number(e.currentTarget.value))}>
     {years.map(year=><option value={year} key={year}>{year}</option>)}
    </select></label>}
  </div>
  {competition.provider_id===null||season===null?
   <p class="coverage-notice">No hay una temporada identificada con datos automáticos.
     No mostramos resultados, equipos ni posiciones supuestos.
     {competition.official_url&&<> Podés consultar también
      <a href={competition.official_url} target="_blank" rel="noopener noreferrer"> el sitio del organizador ↗</a>.</>}
    </p>:
  loading?<p>Cargando resultados y estadísticas de la competición…</p>:
  error?<p class="coverage-notice">No se pudo consultar la liga.
    <button type="button" onClick={retry}>Reintentar</button></p>:<>
   <p class="coverage-notice">{d?.coverage_message}</p>
   <div class="ms-league-summary">
    <span><strong>{number(d?.season_matches_total)}</strong><small>Partidos registrados</small></span>
    <span><strong>{number(d?.season_finished_total)}</strong><small>Finalizados</small></span>
    <span><strong>{number(d?.teams_identified)}</strong><small>Equipos identificados</small></span>
    <span><strong>{number(d?.standings?.length)}</strong><small>Filas de posiciones</small></span>
   </div>
   <div class="sports-tabs" role="group" aria-label="Partidos de la competición">
    <button class={tab==="upcoming"?"active":""} onClick={()=>setTab("upcoming")}>Próximos partidos</button>
    <button class={tab==="past"?"active":""} onClick={()=>setTab("past")}>Resultados anteriores</button>
   </div>
   <Games items={show} empty={tab==="upcoming"?
      "No hay próximos encuentros confirmados para esta temporada.":
      "No hay marcadores finales registrados para esta temporada."}/>
   <h3>Tabla de posiciones</h3>
   {d?.standings_available&&d.standings.length?<>
    <p class="updated">Posiciones importadas de API-Sports para la temporada seleccionada.</p>
    <div class="ms-table-scroll" role="region" tabIndex={0} aria-label="Tabla por liga">
     <table><thead><tr><th>#</th><th>Club</th><th>Grupo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>PF</th><th>PC</th><th>Pts</th></tr></thead>
      <tbody>{d.standings.map((r,i)=><tr key={r.team_id+"-"+r.group}>
       <td>{number(r.rank)=== "—"?i+1:number(r.rank)}</td>
       <th scope="row"><TeamMark name={r.team} logo={r.logo} sport={sport}/><span data-no-translate>{r.team}</span></th>
       <td>{r.group||"General"}</td><td>{number(r.played)}</td>
       <td>{number(r.won)}</td><td>{number(r.drawn)}</td><td>{number(r.lost)}</td>
       <td>{number(r.scored)}</td><td>{number(r.conceded)}</td>
       <td>{number(r.points)}</td>
      </tr>)}</tbody></table></div></>:
    <p class="coverage-notice">Todavía no se importó una tabla oficial para esta liga/temporada. Puede no estar incluida en el plan contratado.</p>}
   <h3>Estadísticas de los equipos</h3>
   {d?.statistics?.length?<><p class="updated">Rendimiento parcial calculado solamente con partidos finalizados guardados. No constituye la clasificación oficial.</p>
    <div class="ms-table-scroll" role="region" tabIndex={0} aria-label="Estadísticas reales por equipo">
     <table><thead><tr><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>Puntos a favor</th><th>En contra</th></tr></thead>
      <tbody>{d.statistics.map(r=><tr key={r.team}>
       <th scope="row"><span data-no-translate>{r.team}</span></th><td>{r.played}</td><td>{r.won}</td>
       <td>{r.drawn}</td><td>{r.lost}</td><td>{r.scored}</td><td>{r.conceded}</td>
      </tr>)}</tbody></table></div></>:
    <p class="coverage-notice">Sin suficientes resultados finales importados para elaborar estadísticas verificables.</p>}
   <p class="updated">Fuente: {d?.source}. Los datos se actualizan por el sincronizador de Railway dentro de los límites reales de cada API; las ligas del catálogo se consultan por rotación.</p>
  </>}
 </section>;
}
