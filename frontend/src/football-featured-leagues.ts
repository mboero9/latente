import type { League } from "./types";

/** API-Football competition ids. Only expose an item when the league exists
 * in the synced /api/leagues catalog; otherwise it would be a broken route.
 * Cup competitions are excluded: their group/playoff tables are not
 * interchangeable with a league's regular-season standings.
 */
export const FOOTBALL_FEATURED_GROUPS = [
  {name:"Argentina",entries:[
    {id:128,label:"Liga Profesional",flag:"🇦🇷"},
  ]},
  {name:"Europa",entries:[
    {id:39,label:"Premier League",flag:"🏴"},
    {id:140,label:"LaLiga",flag:"🇪🇸"},
    {id:135,label:"Serie A",flag:"🇮🇹"},
    {id:78,label:"Bundesliga",flag:"🇩🇪"},
    {id:61,label:"Ligue 1",flag:"🇫🇷"},
    {id:94,label:"Primeira Liga",flag:"🇵🇹"},
    {id:88,label:"Eredivisie",flag:"🇳🇱"},
  ]},
  {name:"América",entries:[
    {id:71,label:"Brasileirão",flag:"🇧🇷"},
    {id:253,label:"MLS",flag:"🇺🇸"},
    {id:262,label:"Liga MX",flag:"🇲🇽"},
    {id:239,label:"Primera A",flag:"🇨🇴"},
    {id:265,label:"Primera Chile",flag:"🇨🇱"},
    {id:268,label:"Primera Uruguay",flag:"🇺🇾"},
    {id:242,label:"LigaPro Ecuador",flag:"🇪🇨"},
  ]},
] as const;

export type FootballFeaturedLeague = {
  id:number;label:string;flag:string;region:string;
};
export type FootballFeaturedGroup={
  name:string; entries:FootballFeaturedLeague[];
};

export function availableFootballFeaturedLeagues(
  leagues: Pick<League,"id"|"name">[],
):FootballFeaturedGroup[] {
  const catalog = new Set(leagues.map(league=>league.id));
  return FOOTBALL_FEATURED_GROUPS.map(group=>({
    name:group.name,
    entries:group.entries.filter(item=>catalog.has(item.id))
      .map(item=>({...item,region:group.name})),
  })).filter(group=>group.entries.length>0);
}

export function selectedFootballGroup(
  groups:string[],preferred?:string,
  argentina=false,
):string {
  if(preferred && groups.includes(preferred))return preferred;
  if(argentina)return groups.find(group=>/clausura/i.test(group))
    ||groups.find(group=>!/apertura/i.test(group))||groups[0]||"";
  return groups[0]||"";
}
