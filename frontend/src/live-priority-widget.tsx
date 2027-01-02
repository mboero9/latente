import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import { SportNavLogo } from "./sport-nav-logo";
import { TeamMark } from "./team-mark";
import { liveGames, rugbyFeed } from "./live-priority-model";
import type { Feed, Feeds, Game, League, Pick, RugbyDashboard } from "./live-priority-model";
export { isConfirmedLive, pickPriorityGame } from "./live-priority-model";
import "./live-priority-widget.css";

export function statusText(league:League, game:Game):string {
  const clock=(game.clock||"").trim();
  const period=game.period;
  if (league==="nba") {
    if (/half[ -]?time/i.test(game.status_detail || game.status || "")) return "Entretiempo";
    if (period) return [period > 4 ? "Prórroga "+(period-4) : "Cuarto "+period,clock].filter(Boolean).join(" · ");
  }
  const unit={mlb:"Entrada ",tennis:"Set ",nhl:"Período ",rugby:"Tiempo ",
    boxing:"Round ",hockey:"Cuarto ",nfl:"Q",nba:"Q"}[league];
  const prefix=period && period>0 ? unit+period : "";
  const detail=[prefix,clock].filter(Boolean).join(" · ") || game.status_detail ||
    game.status || "En juego";
  return league==="rugby" && game.league ? game.league+" · "+detail : detail;
}

export function useLivePriorityGames(enabled=true):Pick[]{
  const {result:nba}=useApi<Feed>(enabled?"/api/scoreboard/nba":null,30000);
  const {result:mlb}=useApi<Feed>(enabled?"/api/scoreboard/mlb":null,60000);
  const {result:nfl}=useApi<Feed>(enabled?"/api/scoreboard/nfl":null,60000);
  const {result:tennis}=useApi<Feed>(enabled?"/api/scoreboard/tennis":null,60000);
  const {result:nhl}=useApi<Feed>(enabled?"/api/scoreboard/nhl":null,60000);
  const {result:rugby}=useApi<RugbyDashboard>(enabled?"/api/rugby/dashboard":null,60000);
  // The shared live supplement is cached for 15s. Poll it even during a stale NBA preview.
  const {result:extra}=useApi<Feeds>(enabled?"/api/live/sports":null,15000);
  const [,refresh]=useState(0);
  useEffect(()=>{
    if(!enabled) return;
    const tick=()=>{if(!document.hidden) refresh(n=>n+1);};
    const timer=window.setInterval(tick,15000);
    document.addEventListener("visibilitychange",tick);
    return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
  },[enabled]);
  return enabled ? liveGames({
    nba:nba?.data, mlb:mlb?.data, nfl:nfl?.data, tennis:tennis?.data,
    nhl:nhl?.data, rugby:rugbyFeed(rugby?.data),
  },new Date(),extra?.data) : [];
}

export function LivePriorityWidget({games}:{games:Pick[]}){
  const [selected,setSelected]=useState("");
  const [paused,setPaused]=useState(()=>typeof window!=="undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const [hovered,setHovered]=useState(false);

  const index=Math.max(0,games.findIndex(item=>item.key===selected));
  const pick=games[index];
  const multiple=games.length>1;
  const nextKey=multiple ? games[(index+1)%games.length].key : "";
  useEffect(()=>{
    if(!nextKey || paused || hovered) return;
    const timer=window.setInterval(()=>{if(!document.hidden) setSelected(nextKey);},8000);
    return ()=>window.clearInterval(timer);
  },[nextKey,paused,hovered]);
  if(!pick) return null;
  const {league,game}=pick;
  const move=(step:number)=>{
    setPaused(true);
    setSelected(games[(index+step+games.length)%games.length].key);
  };
  const detail=statusText(league.slug,game);
  const showScores=game.home_score!=null || game.away_score!=null;
  return <aside class="live-priority-widget panel" aria-label={`En vivo, ${league.name}`}
    onPointerEnter={event=>{if(event.pointerType==="mouse") setHovered(true);}}
    onPointerLeave={()=>setHovered(false)}
    onFocusCapture={event=>{if(event.target instanceof HTMLAnchorElement) setPaused(true);}}>
    <div class="live-priority-head">
      <a class="live-priority-league" href={"#/sport/"+league.slug}>
        <SportNavLogo key={league.slug} slug={league.slug} fallback={league.symbol}/>
        <strong>{league.name}</strong>
      </a>
      <span class="live-priority-pill"><span aria-hidden="true" class="live-dot"/> EN VIVO</span>
    </div>
    <div class="live-priority-match" key={pick.key} aria-live={paused?"polite":"off"}>
      <div class="live-priority-team">
        <TeamMark key={game.home+":"+(game.home_logo||"")} name={game.home} logo={game.home_logo} sport={league.slug} fallback={league.symbol}/>
        <span data-no-translate title={game.home}>{game.home}</span>
        {showScores && <strong>{game.home_score??"—"}</strong>}
      </div>
      <div class="live-priority-team">
        <TeamMark key={game.away+":"+(game.away_logo||"")} name={game.away} logo={game.away_logo} sport={league.slug} fallback={league.symbol}/>
        <span data-no-translate title={game.away}>{game.away}</span>
        {showScores && <strong>{game.away_score??"—"}</strong>}
      </div>
    </div>
    <div class="live-priority-foot">
      <small title={detail}>{detail}{game.observed_at && <span class="live-priority-source">{game.provider}</span>}</small>
      <a href={"#/tv/" + league.slug + "/" + encodeURIComponent(game.home) + "/" + encodeURIComponent(game.away)}
         aria-label={`Dónde ver ${game.home} contra ${game.away}`}>
         📺 Dónde ver <span aria-hidden="true">↗</span></a>
    </div>
    {multiple && <div class="live-priority-controls" role="group" aria-label="Eventos en vivo">
      <button type="button" aria-label="Evento anterior" onClick={()=>move(-1)}>‹</button>
      <span>{index+1} de {games.length}</span>
      <button type="button" class="live-priority-play" onClick={()=>{setHovered(false);setPaused(!paused);}}
        aria-label={paused?"Reanudar rotación":"Pausar rotación"}>{paused?"▶":"Ⅱ"}</button>
      <button type="button" aria-label="Evento siguiente" onClick={()=>move(1)}>›</button>
    </div>}
  </aside>;
}
