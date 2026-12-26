export type Game = {
  id:string; date?:string; home:string; away:string;
  home_logo?:string|null; away_logo?:string|null;
  home_score:number|null; away_score:number|null;
  state?:string; status?:string; status_detail?:string;
  period?:number|null; clock?:string|null; completed?:boolean;
  delayed?:boolean; updated_at?:string; observed_at?:string;
  provider?:string; league?:string; live?:boolean;
};
export type LogoRow={name:string;logo:string};
export type Feed={games?:Game[]; available?:boolean; stale?:boolean; updated_at?:string; logoRows?:LogoRow[]};
export type RugbyDashboard=Omit<Feed,"games"> & {live?:Game[]; recent?:Game[]; upcoming?:Game[]; tables?:{rows?:{team:string;logo?:string|null}[]}[]};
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

export function rugbyFeed(data?:RugbyDashboard):Feed|undefined {
  if(!data) return undefined;
  return {available:data.available,stale:data.stale,updated_at:data.updated_at,
    logoRows:[
      ...[...(data.live||[]),...(data.recent||[]),...(data.upcoming||[])].flatMap(g=>gameLogos(g)),
      ...(data.tables||[]).flatMap(t=>(t.rows||[]).flatMap(r=>r.team&&r.logo?[{name:r.team,logo:r.logo}]:[])),
    ],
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

const logoKey=(name:string)=>name.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
  .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
function gameLogos(g:Game):LogoRow[] {
  return [{name:g.home,logo:g.home_logo},{name:g.away,logo:g.away_logo}]
    .flatMap(r=>r.name && r.logo ? [{name:r.name,logo:r.logo}] : []);
}
// Provider-supplied URLs from the same sport; only identity, never old scores.
function withTeamLogos(game:Game, feed?:Feed):Game {
  const logos=new Map<string,string>();
  for(const row of [...(feed?.logoRows||[]),...(feed?.games||[]).flatMap(gameLogos)]) {
    const key=logoKey(row.name);
    if(key && !logos.has(key)) logos.set(key,row.logo);
  }
  const urc=/united rugby championship|\burc\b/i.test(game.league||"");
  const find=(name:string)=>logos.get(logoKey(name)) || (urc?urcCrest(name):undefined);
  return {...game,home_logo:game.home_logo||find(game.home),away_logo:game.away_logo||find(game.away)};
}
// TheSportsDB's 2026/27 URC season lists all 16 clubs and their real badges.
// Only use these aliases inside the URC, not in unrelated sports/competitions.
const URC_BADGES:Record<string,string>={
  "benetton":"txsuxw1453647910","benetton rugby":"txsuxw1453647910",
  "bulls":"7dtgtv1649010361","vodacom bulls":"7dtgtv1649010361",
  "cardiff rugby":"p8728b1647091605","cardiff":"p8728b1647091605",
  "connacht":"4ziybw1647168615","connacht rugby":"4ziybw1647168615",
  "dragons":"d1fk1n1663329343","dragons rfc":"d1fk1n1663329343",
  "edinburgh":"5t1tbn1536391225","edinburgh rugby":"5t1tbn1536391225",
  "glasgow":"0kki0e1578143411","glasgow warriors":"0kki0e1578143411",
  "leinster":"qtff3q1716739427","leinster rugby":"qtff3q1716739427",
  "lions":"6y804o1649010370","emirates lions":"6y804o1649010370",
  "munster":"s3d28t1716493148","munster rugby":"s3d28t1716493148",
  "ospreys":"zctq2h1552074123","ospreys rugby":"zctq2h1552074123",
  "scarlets":"vtxpxp1453652163","scarlets rugby":"vtxpxp1453652163",
  "stormers":"d1v82u1757674073","dhl stormers":"d1v82u1757674073",
  "the sharks":"r1f6sk1716742644","sharks":"r1f6sk1716742644","hollywoodbets sharks":"r1f6sk1716742644",
  "ulster":"j8usvw1716743144","ulster rugby":"j8usvw1716743144",
  "zebre":"y0vaog1716739157","zebre parma":"y0vaog1716739157",
};
export function urcCrest(name:string):string|undefined {
  const badge=URC_BADGES[logoKey(name)];
  return badge ? "https://r2.thesportsdb.com/images/media/team/badge/"+badge+".png" : undefined;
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
    const games=primary.length ? primary : confirmed(backup[league.slug],now);
    const seen=new Set<string>();
    for(const game of games) {
      const key=league.slug+":"+(game.id || game.home+"|"+game.away);
      if(seen.has(key)) continue;
      (rounds[seen.size]??=[]).push({league,game:withTeamLogos(game,feeds[league.slug]),key});
      seen.add(key);
    }
  }
  return rounds.flat();
}

export function pickPriorityGame(feeds:Feeds, now=new Date()):Pick|null {
  return liveGames(feeds,now)[0] || null;
}
