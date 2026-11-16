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
      if(c.image||c.source_image){
        const img=element("img");
        img.src=c.source_image||c.image;
        img.alt=(LABEL[sport]||sport)+": "+c.title;img.loading="lazy";img.decoding="async";
        img.onerror=()=>{if(c.image&&img.src!==new URL(c.image,location.origin).href){img.src=c.image;}else{img.replaceWith(element("div","fallback-art",(LABEL[sport]||sport)+" · LATENTE NOTICIAS"));}};
        article.append(img);
      }else{
        article.append(element("div","fallback-art",(LABEL[sport]||sport)+" · LATENTE NOTICIAS"));
      }
      const body=element("div","content");
      body.append(element("span","sport","# "+(LABEL[sport]||sport)+" | "+(type==="noticias"?"NOTICIAS":"PARTIDOS")));
      body.append(element("h3","",c.title));
      body.append(element("p","detail",c.detail+" | "+c.competition));
      body.append(element("p","small","Fuente: "+c.source+" | "+c.date));
      const controls=element("div","actions");
      const view=element("a","","Ver imagen");view.href=c.image;view.target="_blank";view.rel="noopener";controls.append(view);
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
    const items=Array.isArray(data.items)?data.items:[];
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