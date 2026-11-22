"use strict";
const SPORTS=["futbol","nba","rugby","tenis","nfl","nhl","f1","mlb","wnba","basketball","golf","cricket","boxing","mma","motogp"];
const LABEL={futbol:"FÚTBOL",nba:"NBA",rugby:"RUGBY",tenis:"TENIS",nfl:"NFL",nhl:"NHL",f1:"FORMULA 1",mlb:"MLB",wnba:"WNBA",basketball:"BÁSQUET",golf:"GOLF",cricket:"CRICKET",boxing:"BOXEO",mma:"MMA",motogp:"MOTOGP"};
function element(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=value;return node;}
function renderSection(target,items,type){
  target.replaceChildren();
  if(!items.length){target.append(element("p","empty","No hay novedades verificadas de esta categoría por ahora."));return;}
  for(const sport of SPORTS){
    const subset=items.filter(c=>c.kind===type&&c.sport===sport);
    for(const c of subset){
      const article=element("article","card");
      if(type==="noticias"){
        const img=element("img");
        img.alt="Fotografía original de la noticia";
        img.loading="lazy";img.decoding="async";img.width=640;img.height=360;
        img.src=c.thumb_image||"/api/news/thumb?"+new URLSearchParams({url:c.source_url,title:c.title}).toString();
        img.onerror=()=>img.remove();
        article.append(img);
      }else if(c.image){
        const img=element("img");img.src=c.image;img.loading="lazy";img.decoding="async";
        img.alt=(LABEL[sport]||sport)+": "+c.title;article.append(img);
      }
      const body=element("div","content");
      body.append(element("span","sport","# "+(LABEL[sport]||sport)+" | "+(type==="noticias"?"NOTICIAS":"PARTIDOS")));
      body.append(element("h3","",c.title));
      if(type==="noticias"&&c.summary)body.append(element("p","detail",c.summary));
      else body.append(element("p","detail",c.detail+" | "+c.competition));
      body.append(element("p","small","Fuente: "+c.source+" | "+c.date));
      const controls=element("div","actions");
      if(type!=="noticias"&&c.image){const view=element("a","","Ver imagen");view.href=c.image;view.target="_blank";view.rel="noopener";controls.append(view);}
      const source=element("a","","Ver fuente");source.href=c.source_url;source.target="_blank";source.rel="noopener noreferrer";controls.append(source);
      const copy=element("button","","Copiar texto");copy.type="button";
      copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(c.caption);copy.textContent="Copiado ✓";}catch{copy.textContent="No se pudo copiar";}});
      controls.append(copy);body.append(controls);article.append(body);target.append(article);
    }
  }
}
async function load(){
  try{
    const res=await fetch("/social/hora/data.json",{cache:"no-store"});
    if(!res.ok)throw new Error("HTTP "+res.status);
    const data=await res.json();
    const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/Argentina/Buenos_Aires",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
    const today=`${parts.year}-${parts.month}-${parts.day}`;
    const now=Date.now();
    const items=(Array.isArray(data.items)?data.items:[]).filter(c=>{
      if(c.kind==="partidos")return c.date===today;
      if(c.kind!=="noticias")return false;
      const stamp=Date.parse(c.published_at||"");
      if(Number.isFinite(stamp))return stamp<=now&&now-stamp<=48*3600*1000;
      return c.date===today;
    });
    renderSection(document.getElementById("noticias"),items,"noticias");
    renderSection(document.getElementById("partidos"),items,"partidos");
    const stamp=data.source_checked_at?new Date(data.source_checked_at).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires"}):"sin fecha";
    document.getElementById("updated").textContent="Fecha de la edición: "+(data.date_arg||"sin confirmar")+" | Última publicación web: "+stamp+" (ARG) | "+items.length+" gráficas verificadas";
  }catch{
    document.getElementById("updated").textContent="No se pudo consultar la edición. Conservá los datos de Latente y volvé a intentar desde la web.";
    document.getElementById("noticias").append(element("p","empty","Información temporalmente no disponible."));
  }
}
load();
// Recheck the published edition and discard expired fixtures without a page reload.
window.setInterval(load,60_000);