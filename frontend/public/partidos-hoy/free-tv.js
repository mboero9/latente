/**
 * Official free-to-access live TV directories reviewed 2026-11-17.
 * All links point to the broadcaster/operator, never a pirate stream.
 * A free channel is NOT confirmation of rights for today's fixture.
 * Geo-restrictions, registration and selected PPV events are possible.
 * Keep this list curated; do not label live-stream availability as "on air".
 */
let countries = [];

const phrases = {
  es:{title:"📺 Canales abiertos y streaming gratuito por país",intro:"Accesos oficiales a señales de aire, televisión pública y algunos servicios deportivos gratuitos. No todos transmiten fútbol ni todos los partidos de hoy.",label:"Elegí el país",watch:"Ir a la transmisión oficial ↗",notice:"Estas son señales o portales oficiales, no una confirmación de qué partido emite cada canal. Verificá la grilla, los derechos de ese evento y la región. Algunas emisiones exigen registro o tienen bloqueo geográfico. Latente no retransmite videos.",count:"opciones verificadas",updated:"Fuentes revisadas: noviembre de 2026"},
  en:{title:"📺 Free broadcast TV and streaming by country",intro:"Official links to free-to-air stations, public TV and selected free sports services. Not all of them broadcast football or today's matches.",label:"Choose country",watch:"Open official stream ↗",notice:"These are official broadcasters or portals, not confirmation of a match broadcast. Check schedules, rights and your region. Some services require registration or have geo-restrictions. Latente does not retransmit video.",count:"reviewed options",updated:"Sources reviewed: November 2026"},
  pt:{title:"📺 TV aberta e streaming gratuito por país",intro:"Links oficiais para TV aberta, pública e alguns serviços esportivos gratuitos. Nem todos transmitem futebol ou os jogos de hoje.",label:"Escolha o país",watch:"Abrir transmissão oficial ↗",notice:"Estas são emissoras ou portais oficiais, não confirmação da transmissão de um jogo. Confira programação, direitos e região. Alguns serviços exigem cadastro ou bloqueiam por país. O Latente não retransmite vídeos.",count:"opções verificadas",updated:"Fontes revisadas: novembro de 2026"}
};
const byId = id => document.getElementById(id);
let selectedCountry = "AR";
export async function initFreeTvDirectory() {
  const select = byId("free-tv-country");
  if(!select) return;
  try {
    const response = await fetch("/partidos-hoy/free-tv-data.json",{headers:{Accept:"application/json"}});
    if (!response.ok) throw new Error("TV directory unavailable");
    const payload = await response.json();
    if (!Array.isArray(payload.countries)) throw new Error("Invalid TV directory");
    countries = payload.countries;
  } catch (_) {
    byId("free-tv-count").textContent = "No se pudo cargar el directorio de canales.";
    return;
  }
  for(const country of countries) {
    const option = document.createElement("option");
    option.value = country.code;
    option.textContent = country.flag+" "+country.name;
    select.appendChild(option);
  }
  try {
    const saved = localStorage.getItem("latente-tv-country");
    if(countries.some(c => c.code === saved)) selectedCountry = saved;
  } catch (_) {}
  select.value = selectedCountry;
  select.addEventListener("change", () => {
    selectedCountry = select.value;
    try { localStorage.setItem("latente-tv-country",selectedCountry); } catch (_) {}
    renderFreeTvDirectory(byId("agenda-language")?.value||"es");
  });
  renderFreeTvDirectory(byId("agenda-language")?.value||"es");
}
export function renderFreeTvDirectory(language="es") {
  const country = countries.find(c=>c.code===selectedCountry)||countries[0];
  if (!country) return;
  const t = phrases[language]||phrases.es;
  const section = byId("canales-gratis");
  if(!section) return;
  byId("free-tv-heading").textContent = t.title;
  byId("free-tv-intro").textContent = t.intro;
  byId("free-tv-country-label").textContent = t.label;
  byId("free-tv-notice").textContent = t.notice;
  byId("free-tv-updated").textContent = t.updated;
  byId("free-tv-count").textContent = country.channels.length+" "+t.count+" · "+country.flag+" "+country.name;
  const grid = byId("free-tv-list");
  const fragment = document.createDocumentFragment();
  for (const channel of country.channels) {
    const card=document.createElement("article");
    card.className="free-tv-channel";
    const kind=document.createElement("span");kind.className="free-tv-kind";kind.textContent=channel.kind;
    const brand=document.createElement("div");brand.className="free-tv-brand";
    const initials=document.createElement("span");initials.className="free-tv-initials";
    const words=channel.name.replace(/[^\p{L}\p{N}]+/gu," ").trim().split(/\s+/u);
    initials.textContent=(words.length>1?words.slice(0,2).map(word=>word.charAt(0)).join(""):channel.name.slice(0,3)).toUpperCase();
    brand.appendChild(initials);
    let icon=channel.logoSrc||"";
    if(!icon) {
      try {
        const site=new URL(channel.url);
        if(site.protocol==="https:" && !/youtube\.com$/.test(site.hostname)) icon=site.origin+"/favicon.ico";
      } catch (_) {}
    }
    if(icon) {
      const img=document.createElement("img");
      img.src=icon; img.alt=""; img.loading="lazy"; img.decoding="async"; img.width=60; img.height=60;
      img.addEventListener("error",()=>{img.remove();});
      brand.appendChild(img);
    }
    const heading=document.createElement("div");heading.className="free-tv-brand-title";
    const h=document.createElement("h3");h.textContent=channel.name;
    const detail=document.createElement("p");detail.textContent=channel.note;
    const anchor=document.createElement("a");
    anchor.href=channel.url;
    anchor.target="_blank";
    anchor.rel="noopener noreferrer";
    anchor.referrerPolicy="no-referrer";
    anchor.textContent=t.watch;
    anchor.setAttribute("aria-label",t.watch+": "+channel.name);
    heading.append(kind,h);
    card.append(brand,heading,detail,anchor);
    fragment.appendChild(card);
  }
  grid.replaceChildren(fragment);
}
