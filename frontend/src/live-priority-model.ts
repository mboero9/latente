import type { NBAGameSummary } from "./nba-boxscore";

export type Game = {
  id:string; date?:string; home:string; away:string;
  home_logo?:string|null; away_logo?:string|null;
  home_score:number|null; away_score:number|null;
  nba?:NBAGameSummary["nba"];
  state?:string; status?:string; status_detail?:string;
  period?:number|null; clock?:string|null; completed?:boolean;
  delayed?:boolean; updated_at?:string; observed_at?:string;
  provider?:string; league?:string; live?:boolean;
};
export type Feed={games?:Game[]; available?:boolean; stale?:boolean; updated_at?:string};
export type RugbyDashboard=Omit<Feed,"games"> & {live?:Game[]};
export const PRIORITY_LEAGUES=[
  {slug:"nba",name:"NBA",symbol:"🏀"},
  {slug:"rugby",name:"Rugby",symbol:"🏉"},
  {slug:"mlb",name:"MLB",symbol:"⚾"},
  {slug:"nfl",name:"NFL",symbol:"🏈"},
  {slug:"tennis",name:"Tenis",symbol:"🎾"},
  {slug:"nhl",name:"NHL",symbol:"🏒"},
  {slug:"hockey",name:"Hockey césped",symbol:"🏑"},
  {slug:"boxing",name:"Boxeo",symbol:"🥊"},
] as const;
export type League=typeof PRIORITY_LEAGUES[number]["slug"];
export type Feeds=Partial<Record<League,Feed|undefined>>;
export type Pick={league:typeof PRIORITY_LEAGUES[number];game:Game;key:string};
const LIVE_STATE=new Set(["in","live","playing"]);
const MINUTE=60_000;

// The live-only feed has a different ID and an observation time instead of tip-off.
// Bound the comparison so another meeting of the same teams stays on the schedule.
export function sameNBAEvent(a:Game, b:{id?:string|number|null; date?:string; home?:string|null; away?:string|null}) {
  if (a.id && b.id != null && a.id === String(b.id)) return true;
  const start = Date.parse(a.date || a.observed_at || "");
  const other = Date.parse(b.date || "");
  if (!(Math.abs(start - other) < 6 * 60 * MINUTE)) return false;
  const team = (s?:string|null) => s?.trim().toLowerCase().replace(/\s+/g, " ").replace(/^la clippers$/, "los angeles clippers");
  return (team(a.home) === team(b.home) && team(a.away) === team(b.away)) ||
    (team(a.home) === team(b.away) && team(a.away) === team(b.home));
}

export function rugbyFeed(data?:RugbyDashboard):Feed|undefined {
  if(!data) return undefined;
  return {available:data.available,stale:data.stale,
    games:(data.live || []).filter(g=>g.live===true).map(g=>({...g,state:"in"}))};
}

export function isConfirmedLive(game:Game, now=new Date(), updatedAt?:string):boolean {
  if(!game.home?.trim() || !game.away?.trim() || game.completed || game.delayed ||
      game.live===false || !LIVE_STATE.has((game.state||"").toLowerCase())) return false;
  const age=(time:string)=>now.getTime()-Date.parse(time);
  const fresh=(time:string,minutes:number)=>age(time)>=-5*MINUTE && age(time)<=minutes*MINUTE;
  const stamp=game.updated_at || updatedAt;
  if(stamp && !fresh(stamp,15)) return false;
  // A live-only observation is not a fabricated kickoff time.
  if(game.observed_at) return fresh(game.observed_at,3);
  if(!game.date) return false;
  const elapsed=age(game.date);
  return elapsed>=-5*MINUTE && elapsed<12*60*MINUTE;
}

function confirmed(feed:Feed|undefined,now:Date):Game[] {
  if(!feed || feed.stale || feed.available===false) return [];
  return (feed.games || []).filter(g=>isConfirmedLive(g,now,feed.updated_at));
}

/** First show one game per sport. Then cycle through the remaining games.
 * Use one provider per sport to avoid duplicates with different IDs/names.
 */
export function liveGames(feeds:Feeds, now=new Date(), backup:Feeds={}):Pick[] {
  const rounds:Pick[][]=[];
  for(const league of PRIORITY_LEAGUES) {
    const primary=confirmed(feeds[league.slug],now);
    let games=primary.length ? primary : confirmed(backup[league.slug],now);
    if (league.slug === "nba" && !primary.length && games.length) {
      // A cached backup must never put a finished game back in focus.
      const finals = feeds.nba?.games?.filter(g => g.completed || g.state === "post") || [];
      games = games.filter(g => !finals.some(final => sameNBAEvent(g,final)));
    }
    const seen=new Set<string>();
    for(const game of games) {
      const key=league.slug+":"+(game.id || game.home+"|"+game.away);
      if(seen.has(key)) continue;
      (rounds[seen.size]??=[]).push({league,game,key});
      seen.add(key);
    }
  }
  return rounds.flat();
}

export function pickPriorityGame(feeds:Feeds, now=new Date()):Pick|null {
  return liveGames(feeds,now)[0] || null;
}
