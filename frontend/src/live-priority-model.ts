export type Game = {
  id:string; date:string; home:string; away:string;
  home_logo?:string|null; away_logo?:string|null;
  home_score:number|null; away_score:number|null;
  state?:string; status?:string; status_detail?:string;
  period?:number|null; clock?:string|null; completed?:boolean;
};
export type Feed={games?:Game[]; available?:boolean; stale?:boolean; updated_at?:string};
export type League="nba"|"mlb"|"nfl"|"tennis"|"nhl";
export const PRIORITY_LEAGUES: {slug:League;name:string;symbol:string}[]=[
  {slug:"nba",name:"NBA",symbol:"🏀"},
  {slug:"mlb",name:"MLB",symbol:"⚾"},
  {slug:"nfl",name:"NFL",symbol:"🏈"},
  {slug:"tennis",name:"Tenis ATP",symbol:"🎾"},
  {slug:"nhl",name:"NHL",symbol:"🏒"},
];
const LIVE_STATE=new Set(["in","live","playing"]);

export function isConfirmedLive(game:Game, now=new Date()):boolean {
  const kickoff=new Date(game.date).getTime();
  const age=now.getTime()-kickoff;
  // Explicit provider state, a recent start and at most five minutes of skew.
  // A scheduled game or a historical in-progress flag must not become LIVE.
  return !!game.home && !!game.away && !game.completed &&
    LIVE_STATE.has((game.state||"").toLowerCase()) &&
    Number.isFinite(kickoff) && age>=-5*60*1000 && age<12*60*60*1000;
}

export function pickPriorityGame(
  feeds: Partial<Record<League,Feed|undefined>>, now=new Date(),
): {league:typeof PRIORITY_LEAGUES[number];game:Game}|null {
  for(const league of PRIORITY_LEAGUES) {
    const feed=feeds[league.slug];
    if(feed?.stale || feed?.available===false) continue;
    const game=(feed?.games||[]).find(item=>isConfirmedLive(item,now));
    if(game) return {league,game};
  }
  return null;
}
