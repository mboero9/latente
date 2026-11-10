/** Build-time, source-linked F1 snapshot. No visitor requests to external APIs.
 * A failed/partial refresh keeps the last verified snapshot and its date.
 * Run on the existing frontend deployments; this does not consume API-Sports quota.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ORIGIN = "https://www.formula1.com";
const DRIVERS = {colapinto: ["FRACOL01", "franco-colapinto", "43"], gasly: ["PIEGAS01", "pierre-gasly", "10"], verstappen:["MAXVER01","max-verstappen","3"], antonelli:["ANDANT01","kimi-antonelli","12"], hamilton:["LEWHAM01","lewis-hamilton","44"], norris:["LANNOR01","lando-norris","1"]};
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const NAMES = {australia:"Australia",china:"China",japan:"Japón",miami:"Miami",canada:"Canadá",monaco:"Mónaco",
  "barcelona-catalunya":"Barcelona",austria:"Austria","great-britain":"Gran Bretaña",belgium:"Bélgica",
  hungary:"Hungría",netherlands:"Países Bajos",italy:"Italia",spain:"España",azerbaijan:"Azerbaiyán",
  bahrain:"Bahréin",singapore:"Singapur","united-states":"Estados Unidos",mexico:"México",brazil:"Brasil",
  "las-vegas":"Las Vegas",qatar:"Qatar","abu-dhabi":"Abu Dhabi"};
const CODES = {"united-states":"USA","great-britain":"GBR",bahrain:"BHR",brazil:"BRA",mexico:"MEX",
  singapore:"SIN",azerbaijan:"AZE","las-vegas":"LVG","abu-dhabi":"ABU",spain:"ESP"};

export function plain(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "").replace(/<[^>]+>/g," ")
    .replace(/&nbsp;|&#160;/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"')
    .replace(/&#(?:x([\da-f]+)|(\d+));/gi,(_,hex,dec)=>{
      const n=parseInt(hex||dec,hex?16:10);return n<=0x10ffff?String.fromCodePoint(n):"";
    }).replace(/\s+/g," ").trim();
}
export function tableRows(html) {
  // Limit parsing to real table cells, excluding scripts/JSON hydration data.
  const tables=[...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)];
  return tables.flatMap(t=>[...t[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
    .map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>c[1])));
}
const number = value => /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : null;
const position = value => /^\d{1,2}$/.test(value) && +value>0 && +value<=30 ? +value : null;
export function lapTime(value) {return /^\d:[0-5]\d\.\d{3}$/.test(value) ? value : null;}

export function parseSeason(html, season, now = new Date()) {
  const races=[];
  for(const cells of tableRows(html)) {
    if(cells.length!==5)continue;
    const href=[...cells[0].matchAll(/href=["']([^"']+)["']/gi)].map(m=>m[1])
      .find(h=>new RegExp(`^/en/results/${season}/races/\\d+/[a-z-]+/race-result$`).test(h));
    if(!href)continue;
    const [day,month]=plain(cells[1]).split(" ");
    const monthIndex=MONTHS.indexOf(month);
    if(monthIndex<0||!/^\d{1,2}$/.test(day))continue;
    const date=`${season}-${String(monthIndex+1).padStart(2,"0")}-${day.padStart(2,"0")}`;
    if(date>now.toISOString().slice(0,10))continue;
    const posText=plain(cells[3]), points=number(plain(cells[4]));
    if(points===null || (!position(posText)&&!["DNF","DNS","DSQ","DQ","NC"].includes(posText)))continue;
    const parts=href.split("/"), slug=parts.at(-2), id=parts.at(-3);
    races.push({id,name:NAMES[slug]||slug.replaceAll("-"," "),code:CODES[slug]||slug.slice(0,3).toUpperCase(),
      date,source:ORIGIN+href, result:{position:position(posText),status:position(posText)?"FIN":posText,
        points,team:plain(cells[2]),laps:null,time:null,fastest_lap:null}});
  }
  const unique=new Map(races.map(r=>[r.id,r]));
  return [...unique.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
export function parseStandings(html) {
  const out={};
  for(const row of tableRows(html)) {
    if(row.length!==5)continue;
    for(const [key,[id]]of Object.entries(DRIVERS))if(row[1].includes(`/drivers/${id}/`)) {
      const rank=position(plain(row[0])), points=number(plain(row[4]));
      if(rank&&points!==null)out[key]={position:rank,points,team:plain(row[3])};
    }
  }
  return out;
}
export function parseDetails(html, kind) {
  const out={};
  for(const cells of tableRows(html)) {
    const row=cells.map(plain);
    for(const [key,[, ,num]]of Object.entries(DRIVERS)) {
      if(!row[2]?.toLowerCase().includes(key) || (["colapinto","gasly"].includes(key)&&row[1]!==num))continue;
      if(kind==="race"&&row.length===7) {
        const rank=position(row[0]);
        out[key]={position:rank,status:rank?"FIN":(["DNF","DNS","DSQ","DQ"].includes(row[5])?row[5]:"NC"),
          laps:number(row[4]),time:row[5]||null,points:number(row[6])};
      }
      if(kind==="laps"&&row.length===8)out[key]={fastest_lap:lapTime(row[6])};
    }
  }
  return out;
}
async function get(url) {
  const target=new URL(url);
  if(target.origin!==ORIGIN||!/^\/en\/results\/\d{4}\//.test(target.pathname))throw Error("Unexpected source URL");
  const response=await fetch(url,{signal:AbortSignal.timeout(9000),redirect:"error",
    headers:{"User-Agent":"Latente/1.0 (https://latente.cfd)",Accept:"text/html"}});
  if(!response.ok||!response.headers.get("content-type")?.includes("text/html"))throw Error(`F1 HTTP ${response.status}`);
  const body=await response.text();if(body.length>5000000)throw Error("Oversized source");return body;
}
export async function collectSnapshot({request=get,now=new Date(),previous=null}={}) {
  const season=now.getUTCFullYear();
  const urls=Object.fromEntries(Object.entries(DRIVERS).map(([key,[id,slug]])=>[key,`${ORIGIN}/en/results/${season}/drivers/${id}/${slug}`]));
  const [colHtml,gasHtml,standingHtml]=await Promise.all([request(urls.colapinto),request(urls.gasly),request(`${ORIGIN}/en/results/${season}/drivers`)]);
  const col=parseSeason(colHtml,season,now),gas=parseSeason(gasHtml,season,now),standings=parseStandings(standingHtml);
  if(!col.length||!gas.length||!standings.colapinto||!standings.gasly)throw Error("Incomplete official season tables");
  const ids=new Map(gas.map(r=>[r.id,r]));
  const races=col.map(r=>({id:r.id,name:r.name,code:r.code,date:r.date,source:r.source,
    colapinto:r.result,gasly:ids.get(r.id)?.result||null}));
  // Never silently replace a complete season with a partial response.
  if(previous?.season===season&&races.length<previous.races.length)throw Error("Partial season response");
  // Bounded concurrency: two races / four source requests at a time.
  const recent=races;
  for(let i=0;i<recent.length;i+=2)await Promise.all(recent.slice(i,i+2).map(async race=>{
    const lapURL=race.source.replace(/race-result$/,"fastest-laps");
    const results=await Promise.allSettled([request(race.source),request(lapURL)]);
    if(results[0].status!=="fulfilled")throw Error("Race classification unavailable");
    const detail=parseDetails(results[0].value,"race");
    if(!detail.colapinto||!detail.gasly)throw Error("Incomplete race classification");
    for(const key of ["colapinto","gasly"]) {
      if(race[key]&&detail[key]?.points!==null)Object.assign(race[key],detail[key]);
    }
    race.comparisons={};
    for(const key of ["verstappen","antonelli","hamilton","norris"])if(detail[key]) {
      race.comparisons[key]={...detail[key],team:"",fastest_lap:null};
    }
    if(results[1].status==="fulfilled") {
      const laps=parseDetails(results[1].value,"laps");
      for(const key of Object.keys(DRIVERS)) {
        const result=race[key]||race.comparisons[key];
        if(result&&laps[key])Object.assign(result,laps[key]);
      }
      race.fastest_laps_source=lapURL;
    } else {
      // A temporary timing outage must not erase already verified lap times.
      const prior=previous?.races?.find(r=>r.id===race.id);
      for(const key of Object.keys(DRIVERS)) {
        const result=race[key]||race.comparisons[key];
        const old=prior?.[key]||prior?.comparisons?.[key];
        if(result&&old?.fastest_lap)result.fastest_lap=old.fastest_lap;
      }
      if(prior?.fastest_laps_source)race.fastest_laps_source=prior.fastest_laps_source;
    }
  }));
  return {version:1,season,updated_at:now.toISOString(),through:races.at(-1).date,
    standings,season_sources:urls,standings_source:`${ORIGIN}/en/results/${season}/drivers`,races};
}
async function main() {
  const file=new URL("../public/data/colapinto.json",import.meta.url);
  let previous=null;try{previous=JSON.parse(await readFile(file,"utf8")).data;}catch{}
  try {
    const data=await collectSnapshot({previous});
    await mkdir(new URL("../public/data/",import.meta.url),{recursive:true});
    await writeFile(file,JSON.stringify({data,meta:{mode:"archive",source:"Formula 1 · resultados oficiales",fetched_at:data.updated_at}},null,2)+"\n");
    console.log(`[colapinto] ${data.races.length} GP verified through ${data.through}`);
  }catch(error){
    if(!previous)throw error;
    console.warn(`[colapinto] Source unavailable; keeping verified snapshot through ${previous.through}`);
  }
}
if(process.argv[1]===fileURLToPath(import.meta.url))await main();
