import type { League } from "./types";

/** Sidebar editorial: the API catalog can contain thousands of minor leagues.
 * Showing the alphabetically first 12 for "International" hid Premier League,
 * LaLiga, MLS, Libertadores, etc. These are API-Football competition IDs.
 * Render ONLY leagues actually present in the live catalog: no broken routes,
 * fake fixtures, or unverified standings.
 */
type Highlight={id:number;label:string};
export type SidebarSection={
  title:string; items:{league:League;label:string}[];
};
const EUROPE:Highlight[]=[
  {id:39,label:"Premier League"},{id:140,label:"LaLiga"},
  {id:135,label:"Serie A · Italia"},{id:78,label:"Bundesliga"},
  {id:61,label:"Ligue 1"},{id:94,label:"Primeira Liga · Portugal"},
  {id:88,label:"Eredivisie"},{id:179,label:"Scottish Premiership"},
  {id:203,label:"Süper Lig · Turquía"},
];
const SOUTH_AMERICA:Highlight[]=[
  {id:71,label:"Brasileirão · Serie A"},{id:72,label:"Brasileirão · Serie B"},
  {id:239,label:"Primera A · Colombia"},{id:265,label:"Primera División · Chile"},
  {id:268,label:"Primera División · Uruguay"},
  {id:242,label:"LigaPro · Ecuador"},{id:281,label:"Liga 1 · Perú"},
  {id:250,label:"División Profesional · Paraguay"},
];
const NORTH_AMERICA:Highlight[]=[
  {id:253,label:"MLS · Estados Unidos"},{id:262,label:"Liga MX · México"},
];
const INTERNATIONAL_CUPS:Highlight[]=[
  {id:13,label:"Copa Libertadores"},{id:11,label:"Copa Sudamericana"},
  {id:2,label:"UEFA Champions League"},{id:3,label:"UEFA Europa League"},
  {id:848,label:"UEFA Conference League"},
  {id:16,label:"Concacaf Champions Cup"},
];

export const FEATURED_SIDEBAR_SECTIONS=[
  {title:"Europa",priorities:EUROPE},
  {title:"Sudamérica",priorities:SOUTH_AMERICA},
  {title:"Norteamérica",priorities:NORTH_AMERICA},
  {title:"Copas internacionales",priorities:INTERNATIONAL_CUPS},
] as const;

const KNOWN=new Map<number,string>(
  FEATURED_SIDEBAR_SECTIONS.flatMap(s=>s.priorities).map(x=>[x.id,x.label]));
const RANK=new Map<number,number>(
  [128,129,130,131,132,133,134,...FEATURED_SIDEBAR_SECTIONS.flatMap(s=>s.priorities)
    .map(x=>x.id)].map((id,i)=>[id,i]));

const normalize=(v:string)=>v.normalize("NFD")
  .replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es")
  .replace(/\s+/g," ").trim();

function argentinaWeight(league:League):number {
  if(league.id===128)return 0;
  if(league.id===129)return 1;
  if(league.id===130)return 2;
  const name=normalize(league.name);
  if(/primera nacional|primera b nacional/.test(name))return 1;
  if(/primera b metropolitana|prim b metro|primera b$/.test(name))return 3;
  if(/primera c|primera d/.test(name))return 4;
  if(/copa argentina/.test(name))return 2;
  if(/apertura|clausura|liga profesional/.test(name))return 5;
  return 10;
}

export function sidebarLeagueSections(leagues:League[],query=""):SidebarSection[] {
  const lookup=new Map(leagues.map(l=>[l.id,l]));
  const search=normalize(query);
  if(search){
    // Searching deliberately covers the ENTIRE provider catalog, including
    // minor leagues and countries absent from the featured navigation.
    const matches=leagues.filter(l=>normalize(
      [l.name,l.country,KNOWN.get(l.id)||"",l.country==="Argentina"?"argentina":""]
        .join(" ")).includes(search));
    const items=matches.sort((a,b)=>
      (RANK.get(a.id)??9999)-(RANK.get(b.id)??9999)||
      a.name.localeCompare(b.name,"es")).slice(0,40)
      .map(league=>({league,label:KNOWN.get(league.id)||league.name}));
    return items.length?[{title:"Resultados de búsqueda",items}]:[];
  }

  const arg=leagues.filter(l=>l.country==="Argentina" &&
    (argentinaWeight(l)<10)).sort((a,b)=>
      argentinaWeight(a)-argentinaWeight(b)||a.name.localeCompare(b.name,"es"))
      .slice(0,10).map(league=>({league,label:league.name}));
  const result:SidebarSection[]=[];
  const primera=arg.filter(item=>item.league.id===128);
  const ascenso=arg.filter(item=>item.league.id!==128);
  if(primera.length)result.push({title:"Argentina · Primera División",items:primera});

  // Prime European competitions remain high, ascenso now comes immediately
  // beneath them instead of being buried below all of the Americas.
  for(const section of FEATURED_SIDEBAR_SECTIONS){
    const items=section.priorities.flatMap(({id,label})=>{
      const league=lookup.get(id);
      return league?[{league,label}]:[];
    });
    if(items.length)result.push({title:section.title,items});
    if(section.title==="Europa" && ascenso.length){
      result.push({title:"Argentina · Ascenso",items:ascenso});
    }
  }
  // Keep ascenso available if the selected catalog lacks European leagues.
  if(ascenso.length && !result.some(r=>r.title==="Argentina · Ascenso")){
    result.push({title:"Argentina · Ascenso",items:ascenso});
  }
  return result;
}
