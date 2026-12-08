import {useApi} from "./api";
import archive from "./conmebol-title-editions.json";

export type CupTitle = {season:number;edition:string;winner:string;team_id:number;country:string|null;fixture_id:number;source:string;updated_at:string};
const SUPPORTED = new Set([2,3,11,13,16,848]);
export function useCupTitles(id:number) {
  return useApi<CupTitle[]>(SUPPORTED.has(id) ? `/api/history/cup-champions/${id}` : null, 300000);
}
const key=(name:string)=>name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const aliases:Record<string,string>={atleticomg:"Atlético Mineiro",atleticopr:"Athletico Paranaense",athleticopr:"Athletico Paranaense",lduquito:"LDU Quito",ligadequito:"LDU Quito",estudianteslp:"Estudiantes de La Plata",estudianteslplata:"Estudiantes de La Plata",arsenalsarandi:"Arsenal de Sarandí",santafe:"Independiente Santa Fe",universidaddechile:"Universidad de Chile"};
export function conmebolArchive(id:11|13, additions:CupTitle[]=[]) {
  const base=archive[id===13?"13":"11"];
  const clubs=base.clubs.map(c=>({...c,years:[...c.years]}));
  const used=new Set(clubs.flatMap(c=>c.years));
  let through=base.through;
  let unresolved:CupTitle|null=null;
  let lastSource:string|null=null;
  for(const row of [...additions].sort((a,b)=>a.season-b.season)){
    if(row.season<=through||used.has(row.season)) continue;
    if(row.season!==through+1) break;
    const name=aliases[key(row.winner)]||row.winner;
    const found=clubs.filter(c=>key(c.name)===key(name));
    // Never add a possibly aliased club twice; a first-time winner needs identity review.
    if(found.length!==1){unresolved=row;break;}
    found[0].years.push(row.season);used.add(row.season);through=row.season;lastSource=row.source;
  }
  const last=clubs.find(c=>c.years.includes(through))!;
  return {through,lastWinner:`${last.name} · ${through}`,source:base.source,archiveSource:base.archiveSource,lastSource,unresolved,
    winners:clubs.map(c=>({name:c.name,country:c.country,count:c.years.length,years:[...c.years].sort((a,b)=>a-b).join(", ")})).sort((a,b)=>b.count-a.count)};
}
