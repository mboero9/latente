"use strict";
/* Titulares y partidos en vivo desde la API de Latente. No depende de ninguna tarea programada.
   Los titulares van sin foto: es del medio que los publicó. */
const SPORTS=["futbol","nba","rugby","tenis","f1","padel","nfl","nhl","mlb","wnba","basketball","golf","cricket","boxing","mma","motogp","hockey","handball","volleyball","badminton","poker","afl"];
const LABEL={futbol:"FÚTBOL",nba:"NBA",rugby:"RUGBY",tenis:"TENIS",f1:"FÓRMULA 1",padel:"PÁDEL",nfl:"NFL",nhl:"NHL",mlb:"MLB",wnba:"WNBA",basketball:"BÁSQUET",golf:"GOLF",cricket:"CRICKET",boxing:"BOXEO",mma:"MMA",motogp:"MOTOGP",hockey:"HOCKEY CÉSPED",handball:"HANDBALL",volleyball:"VÓLEY",badminton:"BÁDMINTON",poker:"PÓKER",afl:"FÚTBOL AUSTRALIANO"};
const SCOREBOARDS={nba:"nba",nfl:"nfl",nhl:"nhl",tenis:"tennis"};
const TZ="America/Argentina/Buenos_Aires",MAX_AGE=36*3600*1000,MAX_MATCHES=9;
const FINAL=new Set(["FT","AET","PEN"]);
function element(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=value;return node;}
const hour=raw=>new Date(raw).toLocaleTimeString("es-AR",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const day=raw=>new Date(raw).toLocaleDateString("en-CA",{timeZone:TZ});
async function api(path){
  const response=await fetch(path,{cache:"no-store"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  return response.json();
}
const isArticle=url=>{try{return new URL(url).protocol==="https:";}catch{return false;}};
async function news(sport){
  const {items}=await api("/api/news/activity/"+sport),now=Date.now();
  return (Array.isArray(items)?items:[]).filter(n=>{
    const age=now-Date.parse(n.published_at||"");
    return n.verified===true&&n.title&&n.source&&isArticle(n.source_url)&&age>=-600000&&age<=MAX_AGE;
  }).map(n=>({sport,type:"NOTICIAS",title:n.title,detail:n.summary||"",note:n.source+" | "+day(n.published_at).split("-").slice(1).reverse().join("/")+" "+hour(n.published_at),url:n.source_url,external:true}));
}
/** Un marcador se muestra solo cuando el partido terminó: un parcial no es un resultado. */
function match(sport,m,league,url,today){
  const start=m.kickoff||m.date,home=m.home?.name||m.home,away=m.away?.name||m.away;
  if(!start||!Number.isFinite(Date.parse(start))||day(start)!==today||typeof home!=="string"||typeof away!=="string")return null;
  const h=m.home_goals??m.home_score,a=m.away_goals??m.away_score,over=(m.completed===true||FINAL.has(m.status))&&Number.isInteger(h)&&Number.isInteger(a);
  return {sport,type:"PARTIDOS",title:home+" vs. "+away,detail:over?"Final: "+h+" – "+a:"Hora: "+hour(start)+" (ARG)",note:league||LABEL[sport],url,external:false};
}
async function matches(sport,today){
  if(sport==="futbol"){
    const {data,meta}=await api("/api/fixtures?date="+today+"&tz="+encodeURIComponent(TZ)+"&limit="+MAX_MATCHES);
    if(meta?.mode!=="api"||!Array.isArray(data))return [];
    return data.map(m=>match(sport,m,m.league?.name,"/#/match/"+m.id,today)).filter(Boolean);
  }
  const {data}=await api("/api/scoreboard/"+SCOREBOARDS[sport]+"?day="+today);
  if(!data?.available||data.stale||!Array.isArray(data.games))return [];
  return data.games.map(m=>match(sport,m,typeof m.league==="string"?m.league:"","/#/sport/"+SCOREBOARDS[sport],today)).filter(Boolean).slice(0,MAX_MATCHES);
}
function card(c){
  const article=element("article","card"),body=element("div","content"),controls=element("div","actions");
  body.append(element("span","sport","# "+LABEL[c.sport]+" | "+c.type),element("h3","",c.title));
  if(c.detail)body.append(element("p","detail",c.detail));
  body.append(element("p","small",(c.external?"Fuente: ":"")+c.note));
  const link=element("a","",c.external?"Leer en el medio":"Ver en Latente");link.href=c.url;
  if(c.external){link.target="_blank";link.rel="noopener noreferrer";}
  const copy=element("button","","Copiar texto");copy.type="button";
  copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText([LABEL[c.sport]+" | "+c.title,c.detail,(c.external?"Fuente: ":"")+c.note,new URL(c.url,location.origin).href].filter(Boolean).join("\n"));copy.textContent="Copiado ✓";}catch{copy.textContent="No se pudo copiar";}});
  controls.append(link,copy);body.append(controls);article.append(body);return article;
}
/** Consulta de a tres deportes, para no cargar el servidor, y conserva el orden editorial. */
async function gather(sports,read){
  const found=new Map(),queue=[...sports];let failed=0;
  await Promise.all(Array.from({length:3},async()=>{
    for(let sport;(sport=queue.shift());)try{found.set(sport,await read(sport));}catch{failed++;}
  }));
  return {items:sports.flatMap(sport=>found.get(sport)||[]),failed,all:failed===sports.length};
}
function show(id,result,empty){
  const target=document.getElementById(id);
  if(result.all&&target.querySelector(".card"))return; // sin conexión, queda lo último que se vio
  target.replaceChildren(...(result.items.length?result.items.map(card):[element("p","empty",result.all?"No se pudo consultar. Volvé a intentar en unos minutos.":empty)]));
}
let busy=false;
async function load(){
  if(busy||document.hidden)return;
  busy=true;
  try{
    const today=day(new Date());
    const [n,m]=await Promise.all([gather(SPORTS,news),gather(["futbol",...Object.keys(SCOREBOARDS)],sport=>matches(sport,today))]);
    show("noticias",n,"No hay titulares de las últimas 36 horas.");
    show("partidos",m,"No hay partidos para hoy en las competencias que seguimos.");
    document.getElementById("updated").textContent=n.all&&m.all?"No se pudo consultar la información. Se vuelve a intentar solo.":"Actualizado a las "+hour(new Date())+" (ARG) | "+n.items.length+" titulares | "+m.items.length+" partidos";
  }finally{busy=false;}
}
load();
window.setInterval(load,15*60*1000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!document.querySelector(".card"))load();});
