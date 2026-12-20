/** One dated career-goal ledger for the world ranking and legends comparison. */
export type CareerGoals = {
  name:string; goals:number; asOf:string; source:string; evaluatedOn?:string; afterCutoff?:boolean;
};
export type VerifiedCareerEvent = {
  event_id:string; player:string; date:string; goals:number;
  official_source:string; verified_total:number;
};
export const ACTIVE_CAREER_BASELINES: Record<string,CareerGoals> = {
  "Cristiano Ronaldo": {name:"Cristiano Ronaldo",goals:981,asOf:"12/10/2026",
    source:"https://messivsronaldo17.com/"},
  "Lionel Messi": {name:"Lionel Messi",goals:936,asOf:"17/10/2026",
    source:"https://as.com/us/futbol/lionel-messi-firma-un-doblete-y-guia-la-victoria-del-inter-miami-ante-atlanta-united-f202610-n/"},
};

function isoDate(display:string):string {
  return display.split("/").reverse().join("-");
}
function validDate(value:string):boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value+"T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10)===value;
}
function safeSource(value:string):boolean {
  try {
    const url=new URL(value);
    return url.protocol==="https:" && !url.username && !url.password;
  } catch {return false;}
}

export function verifiedCareerGoals(
  events:ReadonlyArray<VerifiedCareerEvent>,
  today=new Date().toISOString().slice(0,10),
):Record<string,CareerGoals> {
  const records=Object.fromEntries(Object.entries(ACTIVE_CAREER_BASELINES)
    .map(([name,baseline])=>[name,{...baseline,evaluatedOn:today}]));
  const seen=new Set<string>();
  for (const event of [...events].sort((a,b)=>a.date.localeCompare(b.date)
      || a.verified_total-b.verified_total)) {
    const current=Object.hasOwn(records,event.player)?records[event.player]:undefined;
    if (!current || !event.event_id || seen.has(event.event_id)
        || !validDate(event.date) || event.date>today
        || event.date<=isoDate(ACTIVE_CAREER_BASELINES[event.player].asOf)
        || !Number.isInteger(event.goals) || event.goals<1 || event.goals>10
        || !Number.isInteger(event.verified_total)
        || event.verified_total!==current.goals+event.goals
        || !safeSource(event.official_source)) continue;
    seen.add(event.event_id);
    records[event.player]={...current,goals:event.verified_total,
      asOf:event.date.split("-").reverse().join("/"),source:event.official_source};
  }
  return records;
}

/** This API reports a career total, never a season subtotal to add again. */
export function withImportedMessiGoals(
  records:Record<string,CareerGoals>, careerTotal:unknown,
):Record<string,CareerGoals> {
  const current=records["Lionel Messi"];
  if (typeof careerTotal!=="number" || !Number.isSafeInteger(careerTotal)
      || careerTotal<=current.goals) return records;
  return {...records,"Lionel Messi":{...current,goals:careerTotal,afterCutoff:true,
    source:"/api/players/messi/goals?season=2026"}};
}
