import {useEffect,useRef,useState} from "preact/hooks";
import "./latente-news.css";
import { SportNavLogo } from "./sport-nav-logo";

type Article = {kind:string;sport:string;id:string;title:string;source:string;source_url:string;published_at?:string;date?:string;image?:string;source_image?:string;thumb_image?:string;summary?:string;photo_verified?:boolean;language?:string;verified?:boolean};
type Feed = {date_arg?:string;items?:Article[]};
const names:Record<string,string>={futbol:"Fútbol",nba:"NBA",rugby:"Rugby",tenis:"Tenis",padel:"Pádel",nfl:"NFL",nhl:"NHL",f1:"Fórmula 1",mlb:"MLB",wnba:"WNBA",basketball:"Básquet",cricket:"Cricket",golf:"Golf",boxing:"Boxeo",mma:"MMA · UFC",motogp:"MotoGP",hockey:"Hockey césped",handball:"Handball",volleyball:"Vóley",badminton:"Bádminton",poker:"Póker",afl:"Fútbol australiano"};
const emojis:Record<string,string>={futbol:"⚽",mls:"⚽",nba:"🏀",rugby:"🏉",tenis:"🎾",padel:"🎾",nfl:"🏈",nhl:"🏒",f1:"🏎️",mlb:"⚾",wnba:"🏀",basketball:"🏀",cricket:"🏏",golf:"⛳",boxing:"🥊",mma:"🥋",motogp:"🏍️",hockey:"🏑",handball:"🤾",volleyball:"🏐",badminton:"🏸",poker:"♠",afl:"🏉",motor:"🏁",otros:"🏅"};
const sources:Record<string,string>={futbol:"https://www.bbc.com/sport/football",nba:"https://www.nba.com/news",rugby:"https://www.world.rugby/news",tenis:"https://www.atptour.com/en/news",padel:"https://www.padeladdict.com/",nfl:"https://www.nfl.com/news/",nhl:"https://www.nhl.com/news",f1:"https://www.formula1.com/en/latest",mlb:"https://www.mlb.com/news",wnba:"https://www.wnba.com/news",basketball:"https://www.fiba.basketball/en/news",cricket:"https://www.icc-cricket.com/news",golf:"https://www.pgatour.com/news",boxing:"https://www.bbc.com/sport/boxing",mma:"https://www.ufc.com/news",motogp:"https://www.motogp.com/en/news",hockey:"https://www.cahockey.org.ar/",handball:"https://www.ihf.info/media-center/news",volleyball:"https://www.fivb.com/",badminton:"https://bwfbadminton.com/news/",poker:"https://www.pokernews.com/news/",afl:"https://www.afl.com.au/news"};
// National hockey archive is source-backed and explicitly dated; it is not a live feed.
const hockeyArchive:Article[]=[]; // old October archive excluded from current coverage

const aliases:Record<string,string[]>={
  futbol:["futbol","football","soccer"],tenis:["tenis","tennis","atp","wta"],padel:["padel"],
  f1:["f1","formula1","formula-1"],nba:["nba"],basketball:["basketball","nba","wnba"],
  nhl:["nhl","ice-hockey"],hockey:["hockey","field-hockey","fieldhockey"],
  mma:["mma","ufc"],boxing:["boxing","boxeo"],mlb:["mlb","baseball"],
  nfl:["nfl","american-football"],volleyball:["volleyball","volley","voley"],
  badminton:["badminton","bwf"],poker:["poker"],motogp:["motogp","moto-gp"]
};
const canonicalSport=(v:string)=>v==="tennis"?"tenis":v;
const matchSport=(item:Article,sport:string)=>(aliases[sport]||[sport]).includes(item.sport.toLowerCase());
const isDirectArticle=(url:string)=>{
 try {
   const u=new URL(url);
   if(u.protocol!=="https:"||u.hostname==="news.google.com")return false;
   const path=u.pathname.replace(/\/$/,"");
   const parts=path.split("/").filter(Boolean);
   return parts.length>=2&&path.length>24&&!/\/(?:news|latest-news|live-reporting|media-center\/news)$/i.test(path);
 }catch{return false;}
};
function SportNewsLogo({sport}:{sport:string}){
 const slug=sport==="tenis"?"tennis":sport;
 return <span class="latente-news-sport-logo" aria-hidden="true">
   <SportNavLogo slug={slug} fallback={emojis[sport]||"📰"}/>
 </span>;
}
export function NewsFilters({categories,category,onSelect,labels}:{categories:string[];category:string;onSelect:(sport:string)=>void;labels?:{heading:string;all:string;names:Record<string,string>}}){
 const rail=useRef<HTMLElement>(null);
 const [edges,setEdges]=useState({start:true,end:true});
 useEffect(()=>{
   const node=rail.current;
   if(!node)return;
   const measure=()=>setEdges({start:node.scrollLeft<=2,end:node.scrollLeft+node.clientWidth>=node.scrollWidth-2});
   const observer=new ResizeObserver(measure);
   observer.observe(node);
   node.addEventListener("scroll",measure,{passive:true});
   measure();
   return()=>{observer.disconnect();node.removeEventListener("scroll",measure);};
 },[categories.join(",")]);
 const shift=(direction:number)=>rail.current?.scrollBy({left:direction*rail.current.clientWidth*.75,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
 return <div class="latente-news-filters" data-no-translate={labels?"":undefined}>
   <div class="latente-news-filter-heading"><span>{labels?.heading||"Por actividad"}</span><div class="latente-news-filter-arrows">
     <button type="button" aria-label="Actividades anteriores en noticias" disabled={edges.start} onClick={()=>shift(-1)}>‹</button>
     <button type="button" aria-label="Más actividades en noticias" disabled={edges.end} onClick={()=>shift(1)}>›</button>
   </div></div>
   <nav ref={rail} class="latente-news-tabs" aria-label="Filtrar noticias">
     <button type="button" class={category==="all"?"active":""} aria-pressed={category==="all"} onClick={()=>onSelect("all")}>
       <span class="latente-news-all-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg></span><span>{labels?.all||"Todos"}</span>
     </button>
     {categories.map(id=><button type="button" key={id} class={category===id?"active":""} aria-pressed={category===id} onClick={()=>onSelect(id)}><SportNewsLogo sport={id}/><span>{labels?.names[id]||names[id]||id}</span></button>)}
   </nav>
 </div>;
}
// Country preference applies only within the currently selected sport.
const countrySports:Record<string,string[]>={
 AR:["futbol","rugby","hockey","nba","f1","tenis","basketball"],
 BR:["futbol","volleyball","f1","mma","nba","basketball"],
 US:["nba","nfl","nhl","mlb","wnba","futbol","basketball"],
 CA:["nhl","nba","mlb","futbol","tenis"],
 IN:["cricket","badminton","hockey","futbol","tenis"],
 GB:["futbol","rugby","cricket","f1","tenis"],
 AU:["afl","cricket","rugby","tenis","f1"],
 ES:["futbol","basketball","tenis","f1","motogp"],
 MX:["futbol","boxing","f1","nba","mlb"],
 FR:["futbol","rugby","tenis","f1","basketball"],
 DE:["futbol","f1","handball","basketball","tenis"],
 JP:["mlb","futbol","f1","tenis","basketball"]
};
const countryNames:Record<string,string>={AR:"Argentina",BR:"Brasil",US:"Estados Unidos",CA:"Canadá",IN:"India",GB:"Reino Unido",AU:"Australia",ES:"España",MX:"México",FR:"Francia",DE:"Alemania",JP:"Japón"};
const localTopics:Record<string,Record<string,RegExp>>={
 AR:{
  futbol:/\b(boca|river|racing|independiente|san lorenzo|huracan|estudiantes|liga profesional|primera nacional|copa argentina|torneo clausura|seleccion argentina|argentino?s?)\b/i,
  rugby:/\b(los pumas|pumas|jaguares|urba|argentino?s?)\b/i,
  hockey:/\b(las leonas|los leones|leonas|leones|argentino?s?)\b/i,
  f1:/\b(colapinto|argentino?s?)\b/i
 },
 BR:{futbol:/\b(brasil|brasileirao|brasileir[ao]|flamengo|palmeiras|corinthians|santos|botafogo|fluminense|gremio|cruzeiro|sao paulo|vasco|bahia|atletico mineiro)\b/i},
 US:{futbol:/\b(mls|inter miami|la galaxy|usmnt|united states)\b/i},
 IN:{cricket:/\b(india|indian|ipl|bcci|kohli|rohit|mumbai|chennai|kolkata|delhi)\b/i}
};
const normalizeTopic=(value:string)=>(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const countrySportRank=(sport:string,country:string)=>{
 const idx=(countrySports[country]||["futbol","nba","f1","rugby","tenis","cricket"]).indexOf(sport);
 return idx<0?100:idx;
};
const localStoryScore=(article:Article,country:string)=>{
 const topic=localTopics[country]?.[article.sport];
 if(topic?.test(normalizeTopic(article.title+" "+(article.summary||""))))return 2;
 if(country==="AR"&&article.source==="Olé")return 1;
 if(country==="BR"&&article.source==="ge.globo")return 1;
 return 0;
};
const browserCountry=()=>{
 if(typeof navigator==="undefined")return "ZZ";
 for(const language of navigator.languages||[navigator.language]){
  const region=language.match(/^[a-z]{2,3}[-_]([a-z]{2})\b/i)?.[1];
  if(region)return region.toUpperCase();
 }
 return "ZZ";
};

const labelDate=(s?:string)=>{if(!s)return "Sin fecha";const d=new Date(s);return isNaN(d.getTime())?s:d.toLocaleDateString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",day:"2-digit",month:"short",year:"numeric"});};
// Reject expired static editions AND API headlines, even if a refresh fails.
// Date-only editorial entries are interpreted as midnight in Argentina.
const NEWS_MAX_AGE_MS=36*60*60*1000;
const isRecentArticle=(article:Article)=>{
 const raw=article.published_at||article.date;
 if(!raw)return false;
 const timestamp=Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(raw)?raw+"T00:00:00-03:00":raw);
 const age=Date.now()-timestamp;
 return Number.isFinite(timestamp)&&age>=-10*60*1000&&age<=NEWS_MAX_AGE_MS;
};
function NewsCard({article,first}:{article:Article;first:boolean}){
 // Render a real, first-party 640x360 photo of the cited article. The
 // server returns 404 when unavailable, never an unrelated Latente placard.
 const [broken,setBroken]=useState(false);
 const image=article.thumb_image?.startsWith("/social/hora/thumbs/")
   ? article.thumb_image
   : "/api/news/thumb?"+new URLSearchParams({url:article.source_url,title:article.title}).toString();
 useEffect(()=>setBroken(false),[article.id,image]);
 return <a class={"latente-news-card"+(first?" latente-news-featured":"")+(broken?"":" latente-news-has-photo")} href={article.source_url} target="_blank" rel="noopener noreferrer">
   {!broken&&<div class="latente-news-image latente-news-photo">
     <img src={image} loading="lazy" decoding="async" width="640" height="360" alt={"Fotografía del artículo: "+article.title} onError={()=>setBroken(true)}/>
     <span class="latente-news-chip"><SportNewsLogo sport={article.sport}/> {names[article.sport]||article.sport}</span>
     <span class="latente-news-photo-credit">{article.source}</span>
   </div>}
   <div class="latente-news-copy">
     {broken&&<span class="latente-news-text-category"><SportNewsLogo sport={article.sport}/> {names[article.sport]||article.sport}</span>}
     <small>{labelDate(article.published_at||article.date)} · {article.source}</small>
     <h3>{article.title}</h3>
     {article.summary&&<p class="latente-news-summary">{article.summary}</p>}
     <span>Leer noticia ↗</span>
   </div>
 </a>;
}
export function LatenteNews({sport,compact=false,vertical=false}:{sport?:string;compact?:boolean;vertical?:boolean}){
 const scope=canonicalSport(sport||"all");
 const [data,setData]=useState<Feed|null>(null);
 const [fresh,setFresh]=useState<Article[]>([]);
 const [freshLoading,setFreshLoading]=useState(true);
 const [newsError,setNewsError]=useState(false);
 const [refreshKey,setRefreshKey]=useState(0);
 const [loading,setLoading]=useState(true);
 const [category,setCategory]=useState("all");
 const [visitorCountry,setVisitorCountry]=useState(browserCountry);
 useEffect(()=>{
   const controller=new AbortController();
   void fetch("/api/visitor/country",{signal:controller.signal,cache:"no-store"})
     .then(r=>r.ok?r.json():null)
     .then(payload=>{
       const code=payload?.data?.country;
       if(typeof code==="string"&&/^[A-Z]{2}$/.test(code))setVisitorCountry(code);
     }).catch(()=>{/* Browser locale is a privacy-safe fallback. */});
   return()=>controller.abort();
 },[]);
 const [more,setMore]=useState(false);
 useEffect(()=>{
   let alive=true;const controller=new AbortController();
   const load=async()=>{
     if(document.hidden)return;
     try{const response=await fetch("/social/hora/data.json",{cache:"no-store",signal:controller.signal});
       if(!response.ok)throw new Error("Sin edición");
       const body=await response.json() as Feed;
       if(!Array.isArray(body.items))throw new Error("Formato incorrecto");
       if(alive)setData(body);
     }catch{/* Preserve previous verified edition on network errors. */}
     finally{if(alive)setLoading(false);}
   };
   void load();const timer=window.setInterval(()=>void load(),15*60*1000);
   return()=>{alive=false;controller.abort();window.clearInterval(timer);};
 },[]);
 useEffect(()=>{
   let alive=true;const controller=new AbortController();
   setFreshLoading(true);
   setNewsError(false);
   const get=async()=>{
     if(document.hidden)return;
     try{
       const response=await fetch("/api/news/activity/"+encodeURIComponent(scope)+
         "?country="+encodeURIComponent(visitorCountry),{
         cache:"no-store",signal:controller.signal});
       if(!response.ok)throw new Error("Actualidad temporalmente no disponible");
       const payload=await response.json() as {items?:Article[]};
       if(alive&&Array.isArray(payload.items)){setFresh(payload.items);setNewsError(false);}
     }catch(error){
       // Keep source-backed static edition but report unavailable API explicitly.
       if(alive&&!controller.signal.aborted)setNewsError(true);
     }
     finally{if(alive)setFreshLoading(false);}
   };
   void get();
   const timer=window.setInterval(()=>void get(),30*60*1000);
   return()=>{alive=false;controller.abort();window.clearInterval(timer);};
 },[scope,visitorCountry,refreshKey]);

 const pool=[...fresh,...(data?.items||[])].concat(scope==="hockey"?hockeyArchive:[])
   .filter(a=>a.kind==="noticias"&&a.verified===true&&a.title&&a.source&&isDirectArticle(a.source_url)&&isRecentArticle(a));
 const ordered=[...new Map(pool.map(a=>[a.source_url,a])).values()]
   .sort((a,b)=>
      (scope==="all"&&category==="all"
        ?countrySportRank(a.sport,visitorCountry)-countrySportRank(b.sport,visitorCountry):0)||
      localStoryScore(b,visitorCountry)-localStoryScore(a,visitorCountry)||
      (b.published_at||b.date||"").localeCompare(a.published_at||a.date||"")||
      Number(Boolean(b.photo_verified||b.thumb_image))-
      Number(Boolean(a.photo_verified||a.thumb_image)));
 const categoryItems=scope==="all"&&category!=="all"?ordered.filter(a=>matchSport(a,category)):ordered;
 const exact=scope==="all"?categoryItems:categoryItems.filter(a=>matchSport(a,scope));
 // An activity rail must NEVER use fallback stories from another sport.
 const spread=scope==="all"&&category==="all"
   ?[...new Map(exact.map(a=>[a.sport,a])).values(),...exact].filter((a,i,all)=>all.findIndex(x=>x.source_url===a.source_url)===i)
   :exact;
 const count=vertical?3:compact?6:3;
 const cards=spread;
 const visible=more?cards:cards.slice(0,count);
 const categories=[...new Set(ordered.map(x=>x.sport))];
 const staticRecent=Boolean(data?.items?.some(a=>a.kind==="noticias"&&a.verified===true&&isRecentArticle(a)));
 return <section class={"latente-news panel"+(compact?" latente-news-home":"")+(vertical?" latente-news--vertical":"")} aria-label={"Noticias Latente "+(names[scope]||"deportivas")}>
   <header class="latente-news-header"><div class="latente-news-title">
     <div class="latente-news-brand"><span class="latente-logo latente-news-logo"><img src="/images/brand/latente-logo-420.webp" width="111" height="37" loading="lazy" decoding="async" alt="Latente" /></span><span class="latente-news-wordmark" role="img" aria-label="Noticias"><span>noti</span><span>cias</span><b>.</b></span></div>
     <div class="latente-news-heading-row"><div><span class="eyebrow">ACTUALIDAD DEPORTIVA{countryNames[visitorCountry]?" · "+countryNames[visitorCountry]:""}</span>
     <h2>{scope==="all"?"Resumen general":names[scope]||scope}</h2></div>
     <a href="/social/hora/">Ver todas <span aria-hidden="true"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12 12 4M4 4h8v8"/></svg></span></a></div>
     </div></header>
   {scope==="all"&&categories.length>1&&<NewsFilters categories={categories} category={category} onSelect={id=>{setCategory(id);setMore(false);}}/>}
   {staticRecent&&data?.date_arg&&<small class="latente-news-edition">Edición: {labelDate(data.date_arg)} · Noticias de las últimas 36 horas</small>}

   {scope!=="all"&&<p class="latente-news-coverage-note" role="status">
     {Math.min(exact.length,3)} titulares recientes de {names[scope]||scope} · Imágenes de la fuente cuando estén disponibles
     {freshLoading?" · consultando medios…":""}
   </p>}
   {visible.length?<div class="latente-news-grid">{visible.map((a,i)=><NewsCard key={a.id} article={a} first={i===0}/>)}</div>:
     <div class="latente-news-no-data"><span aria-hidden="true">{emojis[scope]||"📰"}</span><div>
       <strong>{loading||freshLoading?"Consultando medios deportivos…":newsError?"Las noticias no están disponibles temporalmente.":"No encontramos titulares recientes de fuentes identificadas."}</strong>
       <p>{newsError?"La fuente puede estar respondiendo lentamente. Podés reintentar la consulta.":"Volvé a consultar cuando se publiquen noticias nuevas."}</p>
       {newsError&&<button type="button" onClick={()=>setRefreshKey(v=>v+1)}>Reintentar noticias</button>}
       </div><a href={sources[scope]||"/social/hora/"} target="_blank" rel="noopener noreferrer">Fuente oficial ↗</a></div>}
   <footer class="latente-news-footer"><span>Fuentes externas identificadas · Lectura en sitio original</span>
     {cards.length>count&&<button type="button" onClick={()=>setMore(v=>!v)}>{more?"Mostrar menos":"Más noticias"} ↗</button>}
     {scope!=="all"&&<a href={sources[scope]||"/social/hora/"} target="_blank" rel="noopener noreferrer">Más actualidad ↗</a>}
   </footer>
 </section>;
}

