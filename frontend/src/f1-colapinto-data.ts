export type AlpineDriver = "colapinto" | "gasly";
export type ComparisonDriver = AlpineDriver | "verstappen" | "antonelli" | "hamilton" | "norris";
export const COMPARISON_DRIVERS:ComparisonDriver[]=["colapinto","gasly","verstappen","antonelli","hamilton","norris"];
export const DRIVER_NAMES:Record<ComparisonDriver,string>={colapinto:"Colapinto",gasly:"Gasly",verstappen:"Verstappen",antonelli:"Antonelli",hamilton:"Hamilton",norris:"Norris"};
export type AlpineResult = {
  position: number | null; status: string; points: number; team: string;
  laps: number | null; time: string | null; fastest_lap: string | null;
};
export type AlpineRace = {
  id: string; name: string; code: string; date: string; source: string;
  fastest_laps_source?: string; comparisons?: Partial<Record<ComparisonDriver,AlpineResult>>; colapinto: AlpineResult; gasly: AlpineResult | null;
};
export type ColapintoData = {
  version: number; season: number; updated_at: string; through: string;
  standings: Record<AlpineDriver, {position: number; points: number; team: string}>;
  season_sources: Record<AlpineDriver, string>; standings_source: string; races: AlpineRace[];
};
export function lapMilliseconds(value?: string | null): number | null {
  const match=value?.match(/^(\d):([0-5]\d)\.(\d{3})$/);
  return match ? (+match[1]*60 + +match[2])*1000 + +match[3] : null;
}
export function lapDifference(race: AlpineRace): number | null {
  const col=lapMilliseconds(race.colapinto.fastest_lap),gas=lapMilliseconds(race.gasly?.fastest_lap);
  return col===null||gas===null ? null : (col-gas)/1000;
}
export function finishLabel(result?: AlpineResult | null): string {
  if(!result)return "—";
  return result.position!==null ? `P${result.position}` :
    ({DNF:"Abandono",DNS:"No largó",DSQ:"Descalificado",DQ:"Descalificado",NC:"Sin clasificar"}[result.status]||"—");
}
export function headToHead(races: AlpineRace[]) {
  let colapinto=0,gasly=0,compared=0;
  for(const race of races) {
    const a=race.colapinto.position,b=race.gasly?.position;
    if(a===null||b===null||b===undefined)continue;
    compared++;
    if(a<b)colapinto++;else if(b<a)gasly++;
  }
  return {colapinto,gasly,compared};
}
export function ageAt(birth: string, now=new Date()): number {
  const born=new Date(birth+"T12:00:00Z");
  return now.getUTCFullYear()-born.getUTCFullYear()-
    (now.getUTCMonth()<born.getUTCMonth()||(now.getUTCMonth()===born.getUTCMonth()&&now.getUTCDate()<born.getUTCDate())?1:0);
}

export function comparisonResult(race:AlpineRace, driver:ComparisonDriver):AlpineResult|null {
  return driver==="colapinto"||driver==="gasly"?race[driver]:race.comparisons?.[driver]||null;
}
