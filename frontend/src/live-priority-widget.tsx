import { useApi } from "./api";
import { SportNavLogo } from "./sport-nav-logo";
import { TeamMark } from "./team-mark";
import "./live-priority-widget.css";

type Game = {
  id:string; date:string; home:string; away:string;
  home_logo?:string|null; away_logo?:string|null;
  home_score:number|null; away_score:number|null;
  state?:string; status?:string; status_detail?:string;
  period?:number|null; clock?:string|null; completed?:boolean;
};
type Feed={games?:Game[]; available?:boolean; stale?:boolean; updated_at?:string};
type League="nba"|"mlb"|"nfl"|"tennis"|"nhl";
const ORDER: {slug:League;name:string;symbol:string}[]=[
  {slug:"nba",name:"NBA",symbol:"🏀"},
  {slug:"mlb",name:"MLB",symbol:"⚾"},
  {slug:"nfl",name:"NFL",symbol:"🏈"},
  {slug:"tennis",name:"Tenis ATP",symbol:"🎾"},
  {slug:"nhl",name:"NHL",symbol:"🏒"},
];
const LIVE_STATE=new Set(["in","live","playing"]);

export function isConfirmedLive(game:Game, now=new Date()):boolean {
  const kickoff=new Date(game.date);
  // Sources must affirm in-progress state. Do not treat kickoff as proof of LIVE.
  return !!game.home && !!game.away && !game.completed &&
    LIVE_STATE.has((game.state||"").toLowerCase()) &&
    Number.isFinite(kickoff.getTime()) &&
    Math.abs(now.getTime()-kickoff.getTime()) < 12*60*60*1000;
}

export function pickPriorityGame(
  feeds: Partial<Record<League,Feed|undefined>>, now=new Date(),
): {league:typeof ORDER[number];game:Game}|null {
  for(const league of ORDER) {
    const feed=feeds[league.slug];
    if(feed?.stale) continue; // Cached historical results are not current.
    const game=(feed?.games||[]).find(item=>isConfirmedLive(item,now));
    if(game) return {league,game};
  }
  return null;
}

function statusText(league:League, game:Game):string {
  const clock=(game.clock||"").trim();
  const period=game.period;
  // A quarter, inning, set or remaining time is shown only if provider sent it.
  const prefix=period && period>0 ?
    league==="mlb" ? `Inning ${period}` :
    league==="tennis" ? `Set ${period}` :
    league==="nhl" ? `Período ${period}` : `Q${period}` : "";
  return [prefix,clock].filter(Boolean).join(" · ") || game.status_detail ||
    game.status || "En juego";
}

/** One verified game, strict NBA → MLB → NFL → tennis → NHL priority. */
export function LivePriorityWidget(){
  const {result:nba}=useApi<Feed>("/api/scoreboard/nba",60000);
  const {result:mlb}=useApi<Feed>("/api/scoreboard/mlb",60000);
  const {result:nfl}=useApi<Feed>("/api/scoreboard/nfl",60000);
  const {result:tennis}=useApi<Feed>("/api/scoreboard/tennis",60000);
  const {result:nhl}=useApi<Feed>("/api/scoreboard/nhl",60000);
  const pick=pickPriorityGame({
    nba:nba?.data, mlb:mlb?.data, nfl:nfl?.data, tennis:tennis?.data, nhl:nhl?.data,
  });
  if(!pick) return null;
  const {league,game}=pick;
  return <aside class="live-priority-widget panel" aria-label={`En vivo, ${league.name}`}>
    <div class="live-priority-head">
      <span class="live-priority-league"><SportNavLogo slug={league.slug} fallback={league.symbol}/><strong>{league.name}</strong></span>
      <span class="live-priority-pill"><span aria-hidden="true" class="live-dot"/> EN VIVO</span>
    </div>
    <div class="live-priority-match">
      <div class="live-priority-team">
        <TeamMark name={game.home} logo={game.home_logo} sport={league.slug}/>
        <span>{game.home}</span>
        <strong>{game.home_score??"—"}</strong>
      </div>
      <div class="live-priority-team">
        <TeamMark name={game.away} logo={game.away_logo} sport={league.slug}/>
        <span>{game.away}</span>
        <strong>{game.away_score??"—"}</strong>
      </div>
    </div>
    <div class="live-priority-foot">
      <small>{statusText(league.slug,game)}</small>
      <a href={`#/sport/${league.slug}`}>Ver partido ↗</a>
    </div>
  </aside>;
}
