import { uiLocale } from "./ui-locale";
import { useState } from "preact/hooks";
import { useApi } from "./api";
import { TeamMark } from "./team-mark";

export type ExtendedSport="mlb"|"nhl"|"wnba"|"cricket"|"handball"|"volleyball";
type Winner={year:number;team:string};
type History={competition:string;rows:Winner[];source:string;scope:string;note:string};
type Match={id:string;date:string;home:string;away:string;league:string;home_score?:number|null;away_score?:number|null;
  home_logo?:string|null;away_logo?:string|null;status?:string};
type Team={name:string;logo:string};
type Schedule={games:Match[];recent?:Match[];live?:Match[];teams:Team[];source:string;message?:string};
function dateAR(value:string){
 const d=new Date(value);
 return Number.isNaN(d.getTime())?"Fecha pendiente":
   new Intl.DateTimeFormat(uiLocale(),{timeZone:"America/Argentina/Buenos_Aires",
     weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(d)+" (ARG)";
}
export function ExtendedChampions({sport}:{sport:ExtendedSport}){
 const [all,setAll]=useState(false);
 const {result,loading,error}=useApi<History>(`/api/extended/${sport}/champions`,86400000);
 const info=result?.data,rows=info?.rows||[];
 return <section class="us-feature-section" aria-label="Campeones históricos">
   <div class="us-feature-heading"><h2>🏆 {info?.competition||"Campeones históricos"}</h2>
     <small>{info?.scope||"Solo torneos finalizados y verificados"}</small></div>
   {loading?<p class="coverage-notice">Cargando campeones…</p>:
      error||!rows.length?<p class="coverage-notice">Archivo histórico no disponible.</p>:
     <div class="us-champion-list">{(all?rows:rows.slice(0,8)).map(c=>
       <article class="us-champion-card" key={c.year}>
         <strong class="us-champion-year">{c.year}</strong>
         <TeamMark name={c.team} sport={sport}/>
         <div class="us-champion-copy"><strong>{c.team}</strong>
           <small>Campeón {c.year}</small></div>
       </article>)}</div>}
   {rows.length>8&&<button class="us-feature-more" type="button"
     onClick={()=>setAll(!all)}>{all?"Ver menos":`Ver historial (${rows.length})`}</button>}
   {info?.source&&<p class="updated">Fuente: <a href={info.source} target="_blank"
     rel="noopener noreferrer">Archivo oficial ↗</a>. {info.note}</p>}
 </section>;
}
export function ExtendedSchedule({sport}:{sport:"cricket"|"handball"|"volleyball"}){
 const {result,loading,error,retry}=useApi<Schedule>(`/api/extended/${sport}/upcoming`,600000);
 const [all,setAll]=useState(false);
 const data=result?.data;const matches=data?.games||[];const teams=data?.teams||[];
 return <section class="us-feature-section" aria-label="Próximos partidos y equipos">
   <div class="us-feature-heading"><h2>Partidos · actuales, próximos y anteriores</h2>
     <small>Datos importados · hora argentina · cobertura real del proveedor</small></div>
   <h3>En vivo y partidos de hoy ({(data?.live||[]).length})</h3>
   {(data?.live||[]).length>0?<div class="us-upcoming-list">{(data?.live||[]).map(m=>
     <article class="us-upcoming-game" key={m.id}>
       <span class="us-game-when">{dateAR(m.date)} · {m.league} · {m.status}</span>
       <div class="us-game-match">
         <span><TeamMark name={m.home} logo={m.home_logo} sport={sport}/><strong><span data-no-translate>{m.home}</span></strong></span>
         <strong class="us-game-score">{m.home_score??"—"} : {m.away_score??"—"}</strong>
         <span><TeamMark name={m.away} logo={m.away_logo} sport={sport}/><strong><span data-no-translate>{m.away}</span></strong></span>
       </div>
     </article>)}</div>:
     !loading&&!error&&<p class="coverage-notice">Todavía no hay partidos en vivo confirmados.</p>}
   <h3>Próximos partidos ({matches.length})</h3>
   {loading?<p class="coverage-notice">Consultando calendario…</p>:
     error?<p class="coverage-notice">No se pudo consultar el calendario.
       <button onClick={retry} type="button">Reintentar</button></p>:
     matches.length?<div class="us-upcoming-list">{(all?matches:matches.slice(0,10)).map(m=>
       <article class="us-upcoming-game" key={m.id}>
         <span class="us-game-when">{dateAR(m.date)} · {m.league}</span>
         <div class="us-game-match">
           <span><TeamMark name={m.home} logo={m.home_logo} sport={sport}/><strong><span data-no-translate>{m.home}</span></strong></span>
           <small>vs.</small>
           <span><TeamMark name={m.away} logo={m.away_logo} sport={sport}/><strong><span data-no-translate>{m.away}</span></strong></span>
         </div>
       </article>)}</div>:
       <p class="coverage-notice">{data?.message||"No hay próximos encuentros verificados."}</p>}
   {matches.length>10&&<button class="us-feature-more" type="button"
      onClick={()=>setAll(!all)}>{all?"Ver menos":`Ver más partidos (${matches.length})`}</button>}
   <div class="us-feature-heading us-recent-heading">
      <h3>Partidos anteriores · últimos resultados</h3>
      <small>Marcadores finalizados de los últimos 14 días</small>
   </div>
   {(data?.recent||[]).length>0?<div class="us-upcoming-list">
     {(data?.recent||[]).slice(0,12).map(m=><article class="us-upcoming-game us-completed-game" key={m.id}>
       <span class="us-game-when">{dateAR(m.date)} · {m.league}</span>
       <div class="us-game-match">
         <span><TeamMark name={m.home} logo={m.home_logo} sport={sport}/><strong><span data-no-translate>{m.home}</span></strong></span>
         <strong class="us-game-score">{m.home_score??"—"} : {m.away_score??"—"}</strong>
         <span><TeamMark name={m.away} logo={m.away_logo} sport={sport}/><strong><span data-no-translate>{m.away}</span></strong></span>
       </div>
     </article>)}
   </div>:!loading&&!error&&<p class="coverage-notice">
      Sin resultados anteriores importados para estos días.
   </p>}
   {teams.length>0&&<>
     <h3>Escudos verificados de equipos</h3>
     <div class="sports-clubs">{teams.map(t=><span class="sports-club" key={t.name}>
       <TeamMark name={t.name} logo={t.logo} sport={sport}/><span data-no-translate>{t.name}</span></span>)}</div>
   </>}
   <p class="updated">{data?.source||"Sin fuente confirmada"}. No se muestran
     fotos de jugadores ni partidos sin una fuente verificable.</p>
 </section>;
}
