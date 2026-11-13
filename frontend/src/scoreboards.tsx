import { uiLocale } from "./ui-locale";
import { useState } from "preact/hooks";
import { useApi } from "./api";
import { TeamMark } from "./team-mark";
import { SportMatchHighlights } from "./sport-match-highlights";
import {CompetitionRulesPanel} from "./competition-rules";

type Game={
  id:string;league:string;date:string;home:string;away:string;
  home_logo?:string|null;away_logo?:string|null;
  home_score:number|null;away_score:number|null;
  status:string;completed:boolean;state:string;
};
type Scoreboard={available:boolean;games?:Game[];provider?:string;message?:string;
  updated_at?:string;stale?:boolean;partial?:boolean};
type Period="live"|"future"|"past";
const LIVE=new Set(["in","live","playing"]);
function argentinaDay(iso:string){
  const dt=new Date(iso);
  return Number.isNaN(dt.getTime())?"":new Intl.DateTimeFormat("en-CA",{
    timeZone:"America/Argentina/Buenos_Aires",year:"numeric",
    month:"2-digit",day:"2-digit"}).format(dt);
}
function argentinaTime(iso:string){
  const dt=new Date(iso);
  return Number.isNaN(dt.getTime())?"Horario pendiente":
    new Intl.DateTimeFormat(uiLocale(),{timeZone:"America/Argentina/Buenos_Aires",
      weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"
    }).format(dt)+" (ARG)";
}
export function classifySportMatch(game:Game,now=new Date()):Period{
  // Real in-progress state beats clock-time assumptions.
  if(LIVE.has((game.state||"").toLowerCase()))return "live";
  if(game.completed||(game.state||"").toLowerCase()==="post")return "past";
  const kickoff=new Date(game.date);
  return !Number.isNaN(kickoff.getTime()) && kickoff<now &&
    argentinaDay(game.date)!==argentinaDay(now.toISOString()) ? "past" :
    !Number.isNaN(kickoff.getTime()) && kickoff>now &&
    argentinaDay(game.date)!==argentinaDay(now.toISOString()) ? "future" : "live";
}
function SportGame({game,sport}:{game:Game;sport:string}){
  const isNba=sport==="nba";
  const isLive=LIVE.has((game.state||"").toLowerCase());
  const detailsUrl=isNba&&/^[0-9]{5,20}$/.test(game.id)?`https://www.espn.com/nba/game/_/gameId/${game.id}`:null;
  return <article class={`panel sport-game sport-game-compact${isNba?" nba-score-3d":""}${isLive?" nba-score-live":""}`} key={game.id}>
    <div class="sport-game-meta">
      <small class="sport-game-league">{game.league}</small>
      <small>{argentinaTime(game.date)} · {game.status||"Sin confirmar"}</small>
      {isNba&&<strong class="nba-score-state">{isLive?"● EN VIVO":game.completed?"FINALIZADO":"PRÓXIMAMENTE"}</strong>}
    </div>
    <div class="sport-game-teams">
      <strong class="sport-team">
        <TeamMark name={game.home} logo={game.home_logo} sport={sport}/><span data-no-translate>{game.home}</span>
      </strong>
      <span>{game.home_score??"—"} : {game.away_score??"—"}</span>
      <strong class="sport-team sport-team-away">
        <TeamMark name={game.away} logo={game.away_logo} sport={sport}/><span data-no-translate>{game.away}</span>
      </strong>
    </div>
    {isNba&&detailsUrl&&<a class="nba-game-stats-link" href={detailsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ver estadísticas de ${game.home} contra ${game.away} en ESPN`}>📊 Estadísticas del partido · jugadores, puntos, rebotes, asistencias y tiros ↗</a>}
    {["nba","nhl","mlb"].includes(sport)&&<SportMatchHighlights
      sport={sport as "nba"|"nhl"|"mlb"} eventId={game.id} finished={game.completed}/>}
  </article>;
}
function GameGroup({title,games,sport,empty,initial}:{title:string;games:Game[];
  sport:string;empty:string;initial:number}){
  const [all,setAll]=useState(false);
  const visible=all?games:games.slice(0,initial);
  return <div class="sport-fixtures-group">
    <h3>{title} <small>({games.length})</small></h3>
    {games.length>0?<div class="sports-games">
      {visible.map(g=><SportGame game={g} sport={sport} key={g.id}/>)}
    </div>:<p class="coverage-notice">{empty}</p>}
    {games.length>initial&&<button type="button" class="us-feature-more"
      onClick={()=>setAll(!all)}>{all?"Mostrar menos":`Mostrar todos (${games.length})`}</button>}
  </div>;
}
/** Every league gets explicit Live/Today, Upcoming and Previous sections.
 * A failed ESPN feed does not hide the other periods or fabricate matches.
 */
export function ScoreboardPanel({sport}:{sport:string}){
  const {result,loading,error,retry}=useApi<Scoreboard>(`/api/scoreboard/${sport}`,sport==="nba"?60000:600000);
  // These two endpoints have independent 10-minute caches. One failing
  // must not blank verified current, previous or upcoming matches from the
  // other, and the 28-day crawl must not block today's scoreboard response.
  const {result:calendar,loading:calendarLoading,error:calendarError,
    retry:retryCalendar}=useApi<{games?:Game[];recent?:Game[];partial?:boolean}>(
      `/api/us/${sport}/upcoming`,sport==="nba"?120000:600000);
  const combined=new Map<string,Game>();
  for(const g of [...(calendar?.data?.games||[]),...(calendar?.data?.recent||[])])
    if(g.id&&g.date) combined.set(g.id,g);
  for(const g of result?.data?.games||[]){
    if(!g.id||!g.date)continue;
    const existing=combined.get(g.id);
    if(!existing||g.completed||LIVE.has((g.state||"").toLowerCase())||
      (!existing.completed&&!LIVE.has((existing.state||"").toLowerCase())))
      combined.set(g.id,g);
  }
  const games=[...combined.values()];
  const now=new Date();
  const sections={
    live:games.filter(g=>classifySportMatch(g,now)==="live")
      .sort((a,b)=>Number(LIVE.has((b.state||"").toLowerCase()))-
                    Number(LIVE.has((a.state||"").toLowerCase()))||
                    a.date.localeCompare(b.date)),
    future:games.filter(g=>classifySportMatch(g,now)==="future")
      .sort((a,b)=>a.date.localeCompare(b.date)),
    past:games.filter(g=>classifySportMatch(g,now)==="past")
      .sort((a,b)=>b.date.localeCompare(a.date)),
  };
  return <section class="sport-fixtures-panel" aria-label="Partidos de la liga">
    <h2 class="sport-section-title">Partidos · en vivo, próximos y anteriores</h2>
    <CompetitionRulesPanel sport={sport} format="league" />
    <p class="updated">Marcadores y calendario de ESPN · horario argentino.
      Solo encuentros publicados por el proveedor.</p>
    {loading&&calendarLoading&&<p>Cargando calendario y marcadores…</p>}
    {error&&calendarError&&<p class="coverage-notice">Los dos proveedores de datos temporales no respondieron.
      <button type="button" onClick={()=>{retry();retryCalendar();}}>Reintentar</button></p>}
    {!(loading&&calendarLoading)&&!(error&&calendarError)&&<>
      <GameGroup title="En vivo y partidos de hoy" sport={sport}
        games={sections.live} initial={10}
        empty="Por ahora no hay partidos de hoy confirmados en la fuente."/>
      <GameGroup title="Próximos partidos" sport={sport}
        games={sections.future} initial={12}
        empty="Todavía no hay próximas fechas disponibles en la ventana consultada."/>
      <GameGroup title="Resultados anteriores" sport={sport}
        games={sections.past} initial={12}
        empty="No hay marcadores anteriores verificados en las fechas consultadas."/>
      {result?.data?.message && !games.length&&
        <p class="updated">{result.data.message}</p>}
      {(result?.data?.partial||calendar?.data?.partial||error||calendarError)
        &&<p class="updated">Cobertura parcial de ESPN: algunas fechas todavía pueden faltar.
          Los partidos visibles provienen de respuestas verificadas.</p>}
    </>}
    {result?.data?.updated_at&&<p class="updated">Consulta:
      {new Date(result.data.updated_at).toLocaleString(uiLocale())}
      {result.data.stale?" · Última copia disponible":""}</p>}
  </section>;
}

