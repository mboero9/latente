import {useEffect,useState} from "preact/hooks";
import "./latente-news.css";

type Article = {kind:string;sport:string;id:string;title:string;source:string;source_url:string;published_at?:string;date?:string;image?:string;source_image?:string;verified?:boolean};
type Feed = {date_arg?:string;items?:Article[]};
const names:Record<string,string>={futbol:"Fútbol",nba:"NBA",rugby:"Rugby",tenis:"Tenis",nfl:"NFL",nhl:"NHL",f1:"Fórmula 1",mlb:"MLB",wnba:"WNBA",basketball:"Básquet",cricket:"Cricket",golf:"Golf",boxing:"Boxeo",mma:"MMA · UFC",motogp:"MotoGP",hockey:"Hockey césped",handball:"Handball",volleyball:"Vóley",badminton:"Bádminton",poker:"Póker",afl:"Fútbol australiano"};
const emojis:Record<string,string>={futbol:"⚽",nba:"🏀",rugby:"🏉",tenis:"🎾",nfl:"🏈",nhl:"🏒",f1:"🏎️",mlb:"⚾",wnba:"🏀",basketball:"🏀",cricket:"🏏",golf:"⛳",boxing:"🥊",mma:"🥋",motogp:"🏍️",hockey:"🏑",handball:"🤾",volleyball:"🏐",badminton:"🏸",poker:"♠",afl:"🏉"};
const sources:Record<string,string>={futbol:"https://www.bbc.com/sport/football",nba:"https://www.nba.com/news",rugby:"https://www.world.rugby/news",tenis:"https://www.atptour.com/en/news",nfl:"https://www.nfl.com/news/",nhl:"https://www.nhl.com/news",f1:"https://www.formula1.com/en/latest",mlb:"https://www.mlb.com/news",wnba:"https://www.wnba.com/news",basketball:"https://www.fiba.basketball/en/news",cricket:"https://www.icc-cricket.com/news",golf:"https://www.pgatour.com/news",boxing:"https://www.bbc.com/sport/boxing",mma:"https://www.ufc.com/news",motogp:"https://www.motogp.com/en/news",hockey:"https://www.cahockey.org.ar/",handball:"https://www.ihf.info/media-center/news",volleyball:"https://www.fivb.com/",badminton:"https://bwfbadminton.com/news/",poker:"https://www.pokernews.com/news/",afl:"https://www.afl.com.au/news"};
// National hockey archive is source-backed and explicitly dated; it is not a live feed.
const hockeyArchive:Article[]=[
{kind:"noticias",sport:"hockey",id:"cah-3964",title:"Buenos Aires, campeón nacional de damas y caballeros",source:"Confederación Argentina de Hockey",source_url:"https://www.cahockey.org.ar/noticia/buenos-aires-campe%C3%93n-por-partida-doble/3964",date:"2026-10-19",verified:true},
{kind:"noticias",sport:"hockey",id:"cah-3963",title:"Finales confirmadas en el Argentino de Selecciones",source:"Confederación Argentina de Hockey",source_url:"https://www.cahockey.org.ar/noticia/finales-confirmadas-en-el-argentino-de-selecciones/3963",date:"2026-10-18",verified:true}
];

const aliases:Record<string,string[]>={
  futbol:["futbol","football","soccer"],tenis:["tenis","tennis","atp","wta"],
  f1:["f1","formula1","formula-1"],nba:["nba"],basketball:["basketball","nba","wnba"],
  nhl:["nhl","ice-hockey"],hockey:["hockey","field-hockey","fieldhockey"],
  mma:["mma","ufc"],boxing:["boxing","boxeo"],mlb:["mlb","baseball"],
  nfl:["nfl","american-football"],volleyball:["volleyball","volley","voley"],
  badminton:["badminton","bwf"],poker:["poker"],motogp:["motogp","moto-gp"]
};
const canonicalSport=(v:string)=>v==="tennis"?"tenis":v;
const matchSport=(item:Article,sport:string)=>(aliases[sport]||[sport]).includes(item.sport.toLowerCase());
const safeImage=(s?:string)=>Boolean(s&&(/^\/social\/hora\/img\/[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(s)||/^https:\/\/[a-z0-9][a-z0-9.-]+\//i.test(s)));
const labelDate=(s?:string)=>{if(!s)return "Sin fecha";const d=new Date(s);return isNaN(d.getTime())?s:d.toLocaleDateString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",day:"2-digit",month:"short",year:"numeric"});};
function NewsCard({article,first}:{article:Article;first:boolean}){
 // Only a photograph provided by the article's publisher may occupy the image.
 // Original Latente editorial plates are never used in the news thumbnails.
 const [photo,setPhoto]=useState(article.source_image||"");
 const [broken,setBroken]=useState(false);
 useEffect(()=>{
   let active=true;
   const direct=safeImage(article.source_image)?article.source_image:"";
   setPhoto(direct||"");
   setBroken(false);
   if(direct)return;
   const controller=new AbortController();
   const query=new URLSearchParams({url:article.source_url,title:article.title});
   void fetch("/api/news/photo?"+query.toString(),{signal:controller.signal})
     .then(r=>r.ok?r.json():null)
     .then(payload=>{if(active&&payload&&safeImage(payload.image))setPhoto(payload.image);})
     .catch(()=>{});
   return()=>{active=false;controller.abort();};
 },[article.id,article.source_url,article.source_image,article.title]);
 const showPhoto=safeImage(photo)&&!broken;
 return <a class={"latente-news-card"+(first?" latente-news-featured":"")+(showPhoto?" latente-news-has-photo":"")} href={article.source_url} target="_blank" rel="noopener noreferrer">
   {showPhoto&&<div class="latente-news-image latente-news-photo">
     <img src={photo} loading="lazy" decoding="async" alt={"Fotografía de "+article.source+": "+article.title} referrerPolicy="no-referrer" onError={()=>setBroken(true)}/>
     <span class="latente-news-chip">{emojis[article.sport]||"✦"} {names[article.sport]||article.sport}</span>
     <span class="latente-news-photo-credit">{article.source}</span>
   </div>}
   <div class="latente-news-copy">
     {!showPhoto&&<span class="latente-news-text-category">{emojis[article.sport]||"📰"} {names[article.sport]||article.sport}</span>}
     <small>{labelDate(article.published_at||article.date)} · {article.source}</small>
     <h3>{article.title}</h3><span>Leer noticia ↗</span>
   </div>
 </a>;
}
export function LatenteNews({sport,compact=false,vertical=false}:{sport?:string;compact?:boolean;vertical?:boolean}){
 const scope=canonicalSport(sport||"all");
 const [data,setData]=useState<Feed|null>(null);
 const [loading,setLoading]=useState(true);
 const [category,setCategory]=useState("all");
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

 const pool=(data?.items||[]).concat(scope==="hockey"?hockeyArchive:[])
   .filter(a=>a.kind==="noticias"&&a.verified===true&&a.title&&a.source&&/^https:\/\/[^/\s]+\//.test(a.source_url));
 const ordered=[...new Map(pool.map(a=>[a.source_url,a])).values()]
   .sort((a,b)=>(b.published_at||b.date||"").localeCompare(a.published_at||a.date||""));
 const categoryItems=scope==="all"&&category!=="all"?ordered.filter(a=>matchSport(a,category)):ordered;
 const exact=scope==="all"?categoryItems:categoryItems.filter(a=>matchSport(a,scope));
 // Never label unrelated headlines as sport-specific. If this edition lacks
 // coverage, show other sports under an explicit editorial label.
 const related=scope!=="all"&&exact.length===0?ordered.slice(0,4):[];
 const fallback=related.length>0;
 const spread=scope==="all"&&category==="all"
   ?[...new Map(exact.map(a=>[a.sport,a])).values(),...exact].filter((a,i,all)=>all.findIndex(x=>x.source_url===a.source_url)===i)
   :exact;
 const count=vertical?5:compact?6:4;
 const cards=spread.length?spread:related;
 const visible=more?cards:cards.slice(0,count);
 const categories=[...new Set(ordered.map(x=>x.sport))];
 const old=Boolean(data?.date_arg&&Date.now()-new Date(data.date_arg+"T12:00:00-03:00").getTime()>36*3600000);
 return <section class={"latente-news panel"+(compact?" latente-news-home":"")+(vertical?" latente-news--vertical":"")} aria-label={"Noticias Latente "+(names[scope]||"deportivas")}>
   <header class="latente-news-header"><div class="latente-news-title">
     <div class="latente-news-brand"><img src="/images/brand/latente-logo-420.webp" width="111" height="37" loading="lazy" decoding="async" alt="Latente" /><strong>NOTICIAS</strong></div>
     <span class="eyebrow">ACTUALIDAD DEPORTIVA</span>
     <h2>{scope==="all"?"Resumen general":names[scope]||scope}</h2>
     <p>Fotos de los medios · titulares con fuente.</p></div>
     <a href="/social/hora/">Ver todas ↗</a></header>
   {scope==="all"&&categories.length>1&&<nav class="latente-news-tabs" aria-label="Filtrar noticias">
     <button type="button" class={category==="all"?"active":""} aria-pressed={category==="all"} onClick={()=>{setCategory("all");setMore(false);}}>Todos</button>
     {categories.map(id=><button type="button" key={id} class={category===id?"active":""} aria-pressed={category===id} onClick={()=>{setCategory(id);setMore(false);}}>{emojis[id]||"✦"} {names[id]||id}</button>)}</nav>}
   {data?.date_arg&&<small class="latente-news-edition">{old?"Archivo":"Edición"}: {labelDate(data.date_arg)} · No son noticias en vivo</small>}
   {fallback&&<p class="latente-news-fallback-label">Aún sin titulares de {names[scope]||scope} en esta edición. Otras noticias deportivas:</p>}
   {visible.length?<div class="latente-news-grid">{visible.map((a,i)=><NewsCard key={a.id} article={a} first={i===0}/>)}</div>:
     <div class="latente-news-no-data"><span aria-hidden="true">{emojis[scope]||"📰"}</span><div><strong>{loading?"Consultando última edición…":"No hay titulares confirmados en la edición disponible."}</strong><p>Volvé a consultar cuando se publique una nueva edición.</p></div>
       <a href={sources[scope]||"/social/hora/"} target="_blank" rel="noopener noreferrer">Fuente oficial ↗</a></div>}
   <footer class="latente-news-footer"><span>Fuentes externas identificadas · Lectura en sitio original</span>
     {cards.length>count&&<button type="button" onClick={()=>setMore(v=>!v)}>{more?"Mostrar menos":"Más noticias"} ↗</button>}
     {scope!=="all"&&<a href={sources[scope]||"/social/hora/"} target="_blank" rel="noopener noreferrer">Más actualidad ↗</a>}
   </footer>
 </section>;
}
