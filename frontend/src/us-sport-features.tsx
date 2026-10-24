import { uiLocale } from "./ui-locale";
import { useState } from "preact/hooks";
import { useApi } from "./api";
import { TeamMark } from "./team-mark";

type Winner={year:number;team:string;label:string};
type Archive={available:boolean;rows:Winner[];through:number;source:string;message:string};
type Athlete={id:string;name:string;team:string;photo:string;position:string;jersey:string};
type Gallery={available:boolean;athletes:Athlete[];source:string;partial:boolean;message?:string};
type Game={id:string;date:string;home:string;away:string;home_logo?:string|null;
 away_logo?:string|null;status:string;completed:boolean;
 home_score?:number|null;away_score?:number|null};
type Upcoming={available:boolean;games:Game[];recent?:Game[];partial:boolean;provider:string;recent_message?:string;
 message?:string;updated_at?:string};
const label=(sport:string)=>({nba:"NBA",nfl:"NFL",mlb:"MLB",nhl:"NHL",wnba:"WNBA"} as Record<string,string>)[sport]||sport.toUpperCase();
type USSport="nba"|"nfl"|"mlb"|"nhl"|"wnba";
const validEspnPhoto=(url:string)=>{try {
 const u=new URL(url);
 return u.protocol==="https:"&&["a.espncdn.com","a1.espncdn.com",
   "a2.espncdn.com","cdn.espn.com"].includes(u.hostname);
} catch {return false;}};
function AthletePhoto({athlete}:{athlete:Athlete}){
 const [bad,setBad]=useState(false);
 const initials=athlete.name.split(" ").slice(0,2).map(s=>s[0]||"").join("");
 return <span class="us-athlete-photo">
   {!bad&&validEspnPhoto(athlete.photo)?
     <img src={athlete.photo} alt={`Foto de ${athlete.name}`}
       loading="lazy" decoding="async" onError={()=>setBad(true)}/>
     :<span aria-hidden="true">{initials}</span>}
 </span>;
}
export function USPlayerGallery({sport}:{sport:USSport}){
 const {result,loading,error}=useApi<Gallery>(`/api/us/${sport}/gallery`,21600000);
 const [expanded,setExpanded]=useState(false);
 const data=result?.data;
 const all=data?.athletes||[];
 return <section class="us-feature-section us-player-gallery">
   <div class="us-feature-heading"><h2>Fotos de jugadores · {label(sport)}</h2>
     <small>Retratos y planteles publicados por ESPN</small></div>
   {loading?<p class="coverage-notice">Cargando fotografías…</p>:
     error||!data?.available||!all.length?
       <p class="coverage-notice">No hay fotografías verificadas disponibles en este momento.</p>:
       <div class="us-photo-grid">{(expanded?all:all.slice(0,12)).map(a=>
         <article class="us-photo-card" key={a.id}>
           <AthletePhoto athlete={a}/>
           <div><strong>{a.name}</strong>
             <small>{a.team||a.position||"Jugador"}{a.jersey?` · #${a.jersey}`:""}</small>
           </div>
         </article>)}</div>}
   {all.length>12&&<button type="button" class="us-feature-more"
     onClick={()=>setExpanded(!expanded)}>
       {expanded?"Ver menos jugadores":`Ver todos los jugadores (${all.length})`}
   </button>}
   {data?.partial&&<p class="updated">Algunos planteles no pudieron sincronizarse; se muestra la última información confirmada.</p>}
 </section>;
}
export function USChampionHistory({sport}:{sport:USSport}){
 const {result,loading,error}=useApi<Archive>(`/api/us/${sport}/champions`,86400000);
 const [expanded,setExpanded]=useState(false);
 const data=result?.data;
 const rows=data?.rows||[];
 return <section class="us-feature-section us-history">
   <div class="us-feature-heading"><h2>🏆 Campeones históricos · {label(sport)}</h2>
     <small>{sport==="nfl"?"Temporada NFL · Super Bowl al año siguiente":"Año de la final de la temporada"}</small></div>
   {loading?<p class="coverage-notice">Cargando campeones…</p>:
     error||!rows.length?<p class="coverage-notice">Archivo histórico no disponible.</p>:
     <div class="us-champion-list">{(expanded?rows:rows.slice(0,10)).map(w=>
       <article class="us-champion-card" key={w.year}>
         <strong class="us-champion-year">{w.year}</strong>
         <TeamMark name={w.team} sport={sport}/>
         <div class="us-champion-copy"><strong>{w.team}</strong><small>{w.label}</small></div>
       </article>)}</div>}
   {rows.length>10&&<button type="button" class="us-feature-more"
     onClick={()=>setExpanded(!expanded)}>
     {expanded?"Mostrar los últimos diez":`Ver todos los campeones (${rows.length})`}
   </button>}
   <p class="updated">Registro histórico confirmado desde 2000; no incluye todas las décadas.
     {data?.source&&<> <a href={data.source} target="_blank" rel="noopener noreferrer">Fuente oficial ↗</a></>}
   </p>
 </section>;
}
function matchDate(iso:string){
 const dt=new Date(iso);
 return Number.isNaN(dt.getTime())?"Horario pendiente":
   new Intl.DateTimeFormat(uiLocale(),{timeZone:"America/Argentina/Buenos_Aires",
     day:"2-digit",month:"short",weekday:"short",hour:"2-digit",minute:"2-digit",
   }).format(dt)+" (ARG)";
}
export function USUpcomingGames({sport}:{sport:USSport}){
 const {result,loading,error,retry}=useApi<Upcoming>(`/api/us/${sport}/upcoming`,600000);
 const [expanded,setExpanded]=useState(false);
 const data=result?.data;
 const games=data?.games||[];
 return <section class="us-feature-section us-upcoming">
   <div class="us-feature-heading">
     <h2>Próximos partidos · {label(sport)}</h2>
     <small>Calendario ESPN · horarios de Argentina · próximos 28 días</small></div>
   {loading?<p class="coverage-notice">Consultando calendario…</p>:
     error?<p class="coverage-notice">No se pudo consultar ESPN.
       <button type="button" onClick={retry}>Reintentar</button></p>:
     games.length?<div class="us-upcoming-list">{(expanded?games:games.slice(0,12)).map(game=>
       <article class="us-upcoming-game" key={game.id}>
         <span class="us-game-when">{matchDate(game.date)}</span>
         <div class="us-game-match">
           <span><TeamMark name={game.home} sport={sport} logo={game.home_logo}/><strong><span data-no-translate>{game.home}</span></strong></span>
           <small>vs.</small>
           <span><TeamMark name={game.away} sport={sport} logo={game.away_logo}/><strong><span data-no-translate>{game.away}</span></strong></span>
         </div>
       </article>)}</div>:
       <p class="coverage-notice">{data?.message||"No hay partidos futuros confirmados."}</p>}
   {games.length>12&&<button type="button" class="us-feature-more"
     onClick={()=>setExpanded(!expanded)}>
       {expanded?"Ver menos partidos":`Ver todos los partidos (${games.length})`}
   </button>}
   <div class="us-feature-heading us-recent-heading">
      <h3>Últimos resultados · {label(sport)}</h3>
      <small>Partidos finalizados de los últimos 14 días</small>
   </div>
   {(data?.recent||[]).length>0?<div class="us-upcoming-list">
     {(data?.recent||[]).slice(0,10).map(game=><article class="us-upcoming-game us-completed-game"
       key={game.id}>
       <span class="us-game-when">{matchDate(game.date)} · Finalizado</span>
       <div class="us-game-match">
        <span><TeamMark name={game.home} sport={sport} logo={game.home_logo}/>
          <strong><span data-no-translate>{game.home}</span></strong></span>
        <strong class="us-game-score">{game.home_score??"—"} : {game.away_score??"—"}</strong>
        <span><TeamMark name={game.away} sport={sport} logo={game.away_logo}/>
          <strong><span data-no-translate>{game.away}</span></strong></span>
       </div>
     </article>)}
   </div> : !loading && !error && <p class="coverage-notice">
     {data?.recent_message||"No hay resultados recientes confirmados."}
   </p>}
   {data?.updated_at&&<p class="updated">Calendario ESPN ·
     {new Date(data.updated_at).toLocaleString(uiLocale())}.
     {data.partial?" Cobertura parcial del proveedor.":""}</p>}
 </section>;
}
