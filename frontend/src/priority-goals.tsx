import type { Match } from "./types";
import type { LiveIncidentSnapshot } from "./live-incidents";
import { useState } from "preact/hooks";
// Editorial regions: Argentine competitions, MLS, Europe, rest of Americas.
const ARG=new Set([128,129,130,131,132,133,134]);
const EUROPE=new Set([2,3,848,39,140,135,78,61,94,88,45,179,203]);
const EUROPE_COUNTRIES=new Set(["england","spain","italy","germany","france","portugal",
  "netherlands","scotland","turkey","belgium","switzerland","austria","denmark",
  "norway","sweden","poland","greece","croatia","serbia","ukraine"]);
const AMERICA=new Set([13,11,71,72,239,265,268,242,281,250,262,1,4,9]);
const AMERICA_COUNTRIES=new Set(["brazil","brasil","mexico","usa","united states",
  "colombia","chile","uruguay","ecuador","peru","paraguay","bolivia",
  "venezuela","canada","costa rica"]);
export function goalRegionRank(m:Match):number {
 const country=(m.league.country||"").toLowerCase();
 if(country==="argentina"||ARG.has(m.league_id))return 0;
 if(m.league_id===253)return 1;
 if(EUROPE.has(m.league_id)||EUROPE_COUNTRIES.has(country))return 2;
 if(AMERICA.has(m.league_id)||AMERICA_COUNTRIES.has(country))return 3;
 return 4;
}
export type VerifiedGoal={match:Match;player:string;team:string;minute:number|null;
 extra:number|null;own_goal:boolean;penalty:boolean;region:number};
export function sortedVerifiedGoals(matches:Match[],snapshots:LiveIncidentSnapshot[],
 score:(m:Match)=>number):VerifiedGoal[]{
 const index=new Map(snapshots.map(s=>[s.fixture_id,s]));
 const goals:VerifiedGoal[]=[];
 const unique=new Set<number>();
 for(const match of matches){
  if(unique.has(match.id)||match.stale)continue;
  unique.add(match.id);
  const snapshot=index.get(match.id);
  if(!snapshot?.checked_at)continue;
  for(const event of snapshot.events||[]){
   if(event.kind!=="goal"||event.team_id!==match.home.id&&event.team_id!==match.away.id)continue;
   goals.push({match,player:event.player||"Autor no informado",
     team:event.team_id===match.home.id?match.home.name:match.away.name,
     minute:event.minute,extra:event.extra,own_goal:event.own_goal,
     penalty:event.penalty,region:goalRegionRank(match)});
  }
 }
 return goals.sort((a,b)=>a.region-b.region || score(b.match)-score(a.match)
  || a.match.id-b.match.id || (a.minute??999)-(b.minute??999)
  || (a.extra??0)-(b.extra??0));
}
const LABELS=["Argentina","MLS","Europa","América","Otras ligas"];
export function PriorityGoals({matches,snapshots,score}:{
 matches:Match[];snapshots:LiveIncidentSnapshot[];score:(m:Match)=>number;
}){
 const [all,setAll]=useState(false);
 const goals=sortedVerifiedGoals(matches,snapshots,score);
 if(!goals.length)return null;
 return <section class="panel priority-goals" aria-label="Goles confirmados priorizados">
   <div class="priority-goals-heading"><h2>⚽ Goles en vivo · destacados</h2>
     <small>Argentina → MLS → Europa → América</small></div>
   <div class="priority-goals-list">
     {(all?goals:goals.slice(0,12)).map((g,i)=><a
       key={`${g.match.id}-${g.minute}-${g.player}-${i}`} class="priority-goal"
       href={`#/match/${g.match.id}`}>
       <span class="priority-goal-region">{LABELS[g.region]}</span>
       <strong>{g.player}</strong><span>{g.minute??"—"}′{g.extra?`+${g.extra}`:""}</span>
       <small>{g.team} · <span data-no-translate>{g.match.home.name}</span> {g.match.home_goals??"—"}–{g.match.away_goals??"—"} <span data-no-translate>{g.match.away.name}</span>
         {g.own_goal?" · e/c":g.penalty?" · penal":""}</small>
     </a>)}
   </div>
   {goals.length>12&&<button type="button" class="sport-more-leagues" onClick={()=>setAll(!all)}>
     {all?"Ver menos goles":`Ver todos los goles (${goals.length})`}</button>}
   <small class="updated">Solo goles confirmados por los eventos del proveedor; pueden llegar con demora.</small>
 </section>;
}
