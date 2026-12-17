import { uiLocale } from "./ui-locale";
import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { useApi } from "./api";
import { TeamMark } from "./team-mark";
import { SportMatchHighlights } from "./sport-match-highlights";
import { NBA_EVENT_ID, NBAPeriodScores, NBAScoringLeaders, nbaGameStatus, type NBAGameSummary } from "./nba-boxscore";
import {CompetitionRulesPanel} from "./competition-rules";

type Game=NBAGameSummary & {
  id:string;league:string;date:string;
  status:string;completed:boolean;state:string;
  status_detail?:string|null;period?:number|null;clock?:string|null;
};
type Scoreboard={available:boolean;games?:Game[];provider?:string;message?:string;
  updated_at?:string;stale?:boolean;partial?:boolean};
type Period="live"|"today"|"future"|"past";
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
  if(game.completed||(game.state||"").toLowerCase()==="post")return "past";
  if(LIVE.has((game.state||"").toLowerCase()))return "live";
  const kickoff=new Date(game.date);
  const today=argentinaDay(now.toISOString());
  const day=argentinaDay(game.date);
  if(day===today)return "today"; // scheduled, not actually in progress
  if(!Number.isNaN(kickoff.getTime())&&kickoff<now)return "past";
  return "future";
}
function nbaKey(g:Game){
  const name=(s:string)=>(s||"").trim().toLowerCase().replace(/\s+/g," ").replace(/^la clippers$/,"los angeles clippers");
  return [argentinaDay(g.date), ...[name(g.home),name(g.away)].sort()].join("|");
}
function nbaLabel(game:Game){
  if(game.completed||game.state==="post")return "FINALIZADO";
  if(LIVE.has((game.state||"").toLowerCase()))return "● EN VIVO";
  if(/postponed|cancelled|canceled|suspended/i.test(game.status))return game.status.toUpperCase();
  if(Date.parse(game.date)<=Date.now()||game.state==="delayed"||
    (game.home_score??0)>0||(game.away_score??0)>0)return "ACTUALIZACIÓN DEMORADA";
  return "PRÓXIMAMENTE";
}
function SportGame({game,sport}:{game:Game;sport:string}){
  const isNba=sport==="nba";
  const isLive=!game.completed&&LIVE.has((game.state||"").toLowerCase());
  const hasStats=isNba&&(isLive||game.completed);
  const detailsUrl=isNba&&NBA_EVENT_ID.test(game.id)?`#/sport/nba/game-${game.id}`:null;
  const status=isNba?nbaGameStatus(game,isLive):game.status||"Sin confirmar";
  return <article class={`panel sport-game sport-game-compact${isNba?" nba-score-3d":""}${isNba&&isLive?" nba-score-live":""}`}
    aria-label={isLive&&isNba?`NBA en vivo: ${game.home} contra ${game.away}`:undefined}
    data-scroll-anchor={isNba?`nba-game-${game.id}`:undefined}>
    <div class="sport-game-meta">
      <small class="sport-game-league">{game.league}</small>
      <small>{argentinaTime(game.date)}{status&&<> · {status}</>}</small>
      {isNba&&<strong class="nba-score-state">{nbaLabel(game)}</strong>}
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
    {hasStats&&<><NBAPeriodScores game={game}/><NBAScoringLeaders game={game}/></>}
    {detailsUrl&&<a class="nba-game-stats-link" href={detailsUrl}
      aria-label={`Ver estadísticas de ${game.home} contra ${game.away}`}>
      Ver estadísticas del partido <span aria-hidden="true">→</span>
    </a>}
    {["nba","nhl","mlb"].includes(sport)&&<SportMatchHighlights
      sport={sport as "nba"|"nhl"|"mlb"} eventId={game.id} finished={game.completed}/>}
  </article>;
}
function GameGroup({title,games,sport,empty,initial,highlight=false}:{title:string;games:Game[];
  sport:string;empty:string;initial:number;highlight?:boolean}){
  const [all,setAll]=useState(false);
  const visible=all?games:games.slice(0,initial);
  return <div class={`sport-fixtures-group${highlight&&games.length?" nba-live-group":""}`}
    id={highlight?"nba-live-games":undefined}>
    <h3>{highlight&&games.length>0&&<span class="nba-live-indicator" aria-hidden="true"/>}{title} <small>({games.length})</small></h3>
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
export function ScoreboardPanel({sport,standings}:{sport:string;standings?:ComponentChildren}){
  const isNba=sport==="nba";
  const {result,loading,error,retry}=useApi<Scoreboard>(`/api/scoreboard/${sport}`,sport==="nba"?30000:600000);
  // The scoreboard and calendar are cached independently. One failing
  // must not blank verified current, previous or upcoming matches from the
  // other, and the 28-day crawl must not block today's scoreboard response.
  const {result:calendar,loading:calendarLoading,error:calendarError,
    retry:retryCalendar}=useApi<{games?:Game[];recent?:Game[];partial?:boolean}>(
      `/api/us/${sport}/upcoming`,sport==="nba"?120000:600000);
  const combined=new Map<string,Game>();
  for(const g of [...(calendar?.data?.games||[]),...(calendar?.data?.recent||[])])
    if(g.id&&g.date) combined.set(isNba?nbaKey(g):g.id,g);
  for(const g of result?.data?.games||[]){
    if(!g.id||!g.date)continue;
    const key=isNba?nbaKey(g):g.id;
    const existing=combined.get(key);
    const current=LIVE.has((g.state||"").toLowerCase());
    const previouslyLive=LIVE.has((existing?.state||"").toLowerCase());
    if(!existing||g.completed||(isNba?!existing.completed:
      current||(!existing.completed&&!previouslyLive)))
      combined.set(key,g);
  }
  const games=[...combined.values()];
  const now=new Date();
  const pending=games.filter(g=>isNba&&nbaLabel(g)==="ACTUALIZACIÓN DEMORADA");
  const confirmed=games.filter(g=>!pending.includes(g));
  const sections={
    live:confirmed.filter(g=>classifySportMatch(g,now)==="live")
      .sort((a,b)=>a.date.localeCompare(b.date)),
    today:confirmed.filter(g=>classifySportMatch(g,now)==="today")
      .sort((a,b)=>a.date.localeCompare(b.date)),
    future:confirmed.filter(g=>classifySportMatch(g,now)==="future")
      .sort((a,b)=>a.date.localeCompare(b.date)),
    past:confirmed.filter(g=>classifySportMatch(g,now)==="past")
      .sort((a,b)=>b.date.localeCompare(a.date)),
  };
  return <section class={`sport-fixtures-panel${isNba?" nba-fixtures-panel":""}`} id={isNba?"nba-results":undefined} aria-label="Partidos de la liga">
    <h2 class="sport-section-title">{isNba?"NBA · En vivo y resultados":"Partidos · en vivo, próximos y anteriores"}</h2>
    {!isNba&&<CompetitionRulesPanel sport={sport} format="league" />}
    <p class="updated">Marcadores y calendario de ESPN · horario argentino.
      Solo encuentros publicados por el proveedor.</p>
    {loading&&calendarLoading&&<p>Cargando calendario y marcadores…</p>}
    {error&&calendarError&&<p class="coverage-notice">Los dos proveedores de datos temporales no respondieron.
      <button type="button" onClick={()=>{retry();retryCalendar();}}>Reintentar</button></p>}
    {!(loading&&calendarLoading)&&!(error&&calendarError)&&<>
      {isNba ? <>
        <GameGroup title="NBA EN VIVO AHORA" sport={sport} highlight
          games={sections.live} initial={8}
          empty="No hay partidos en vivo confirmados en este momento."/>
        {pending.length>0&&<GameGroup title="NBA · A confirmar" sport={sport}
          games={pending} initial={5} empty=""/>}
        <GameGroup title="Últimos resultados NBA" sport={sport}
          games={sections.past} initial={5}
          empty="Todavía no hay resultados finales verificados en las fechas consultadas."/>
        {standings&&<section class="nba-standings-priority" id="nba-standings" aria-label="Tablas de posiciones NBA">
          <h2 class="sport-section-title">Tablas de posiciones · Este y Oeste</h2>
          {standings}
        </section>}
        <GameGroup title="Programados para hoy" sport={sport}
          games={sections.today} initial={4}
          empty="No quedan encuentros programados para hoy."/>
        <GameGroup title="Próximos partidos" sport={sport}
          games={sections.future} initial={4}
          empty="Todavía no hay próximas fechas en la ventana consultada."/>
      </> : <>
        <GameGroup title="En vivo y partidos de hoy" sport={sport}
          games={[...sections.live,...sections.today]} initial={10}
          empty="Por ahora no hay partidos de hoy confirmados en la fuente."/>
        <GameGroup title="Próximos partidos" sport={sport}
          games={sections.future} initial={12}
          empty="Todavía no hay próximas fechas disponibles en la ventana consultada."/>
        <GameGroup title="Resultados anteriores" sport={sport}
          games={sections.past} initial={12}
          empty="No hay marcadores anteriores verificados en las fechas consultadas."/>
      </>}
      {result?.data?.message && !games.length&&
        <p class="updated">{result.data.message}</p>}
      {(result?.data?.partial||calendar?.data?.partial||error||calendarError)
        &&<p class="updated">Cobertura parcial de ESPN: algunas fechas todavía pueden faltar.
          Los partidos visibles provienen de respuestas verificadas.</p>}
    </>}
    {isNba&&standings&&(loading&&calendarLoading||error&&calendarError)&&
      <section class="nba-standings-priority" id="nba-standings">
        <h2 class="sport-section-title">Tablas de posiciones · Este y Oeste</h2>{standings}
      </section>}
    {result?.data?.updated_at&&<p class="updated">Consulta:
      {new Date(result.data.updated_at).toLocaleString(uiLocale())}
      {result.data.stale?" · Última copia disponible":""}</p>}
  </section>;
}

