/**
 * Official free-to-access live TV directories reviewed 2026-11-17.
 * All links point to the broadcaster/operator, never a pirate stream.
 * A free channel is NOT confirmation of rights for today's fixture.
 * Geo-restrictions, registration and selected PPV events are possible.
 * Keep this list curated; do not label live-stream availability as "on air".
 */
const countries = [
  { code:"AR",flag:"🇦🇷",name:"Argentina", channels:[
    {name:"Telefe",kind:"Aire",url:"https://www.mitelefe.com/telefe-en-vivo",note:"Señal oficial. Algunos deportes o eventos pueden estar restringidos por derechos."},
    {name:"TV Pública · Canal 7",kind:"Aire público",url:"https://www.tvpublica.com.ar/vivo/",note:"Señal del canal público; los partidos requieren programación confirmada."},
    {name:"DeporTV",kind:"Deportes públicos",url:"https://deportv.gob.ar/vivo",note:"Deporte argentino, torneos y disciplinas seleccionadas."},
    {name:"eltrece",kind:"Aire",url:"https://www.eltrecetv.com.ar/vivo/",note:"Señal oficial de televisión abierta; consultar programación."},
    {name:"El Nueve · Canal 9",kind:"Aire",url:"https://www.elnueve.com.ar/en-vivo",note:"Transmisión en vivo oficial de Canal 9; confirmar la programación."},
    {name:"América TV",kind:"Aire",url:"https://www.americatv.com.ar/",note:"Acceso desde la web oficial; consultar señal y programación."},
    {name:"LPF Play",kind:"Streaming deportivo",url:"https://www.lpfplay.com/",note:"Torneos seleccionados de ascenso y fútbol femenino; no es el Pack Fútbol."}
  ]},
  { code:"CL",flag:"🇨🇱",name:"Chile",channels:[
    {name:"TVN",kind:"TV pública",url:"https://www.tvn.cl/en-vivo",note:"Señal pública chilena y programación online."},
    {name:"24 Horas / TVN",kind:"Streaming público",url:"https://www.24horas.cl/envivo",note:"Señales oficiales TVN, 24 Horas y emisiones disponibles."}
  ]},
  { code:"UY",flag:"🇺🇾",name:"Uruguay",channels:[
    {name:"Canal 5 · Medios Públicos",kind:"TV pública",url:"https://mediospublicos.uy/programacion/",note:"Programación oficial. Algunas emisiones también están en Antel TV; no todas las señales están abiertas online."}
  ]},
  { code:"BR",flag:"🇧🇷",name:"Brasil",channels:[
    {name:"TV Brasil · EBC",kind:"TV pública",url:"https://tvbrasil.ebc.com.br/",note:"La programación pública incluye acceso online mediante servicios oficiales EBC."},
    {name:"CazéTV",kind:"Streaming deportivo",url:"https://www.youtube.com/@CazeTV",note:"Eventos deportivos gratuitos seleccionados cuando tiene los derechos; comprobar la señal actual."}
  ]},
  { code:"CO",flag:"🇨🇴",name:"Colombia",channels:[
    {name:"Señal Colombia",kind:"TV pública",url:"https://rtvcplay.co/en-vivo/senal-colombia",note:"Señal oficial de RTVCPlay; su acceso puede estar restringido al territorio colombiano."},
    {name:"RTVCPlay",kind:"Streaming público",url:"https://rtvcplay.co/",note:"Acceso a señales públicas y emisiones disponibles según país."}
  ]},
  { code:"PE",flag:"🇵🇪",name:"Perú",channels:[
    {name:"TVPerú · IRTP Play",kind:"TV pública",url:"https://www.irtpplay.gob.pe/",note:"Plataforma oficial con TVPerú, TVPerú Noticias y señales del IRTP."},
    {name:"TVPerú",kind:"TV pública",url:"https://www.tvperu.gob.pe/",note:"Portal oficial y programación."}
  ]},
  { code:"BO",flag:"🇧🇴",name:"Bolivia",channels:[
    {name:"Bolivia TV 7.1",kind:"TV pública",url:"https://www.boliviatv.bo/principal/vivo71.php",note:"Señal estatal en directo desde su portal."},
    {name:"Bolivia TV 7.2",kind:"TV pública",url:"https://www.boliviatv.bo/principal/vivo72.php",note:"Segunda señal oficial disponible en directo."}
  ]},
  { code:"MX",flag:"🇲🇽",name:"México",channels:[
    {name:"Canal Once",kind:"TV pública",url:"https://canalonce.mx/en-vivo-on-mexico",note:"Señal del Instituto Politécnico Nacional en su plataforma oficial."},
    {name:"Canal 22",kind:"TV pública",url:"https://www.canal22.org.mx/streaming-22-1.html",note:"Señal 22.1 en vivo de televisión cultural pública."}
  ]},
  { code:"ES",flag:"🇪🇸",name:"España",channels:[
    {name:"RTVE Play · La 1 y La 2",kind:"TV pública",url:"https://www.rtve.es/play/videos/directo/",note:"Canales oficiales en directo y programación según territorio."},
    {name:"Teledeporte · RTVE",kind:"Deportes públicos",url:"https://www.rtve.es/play/teledeporte/",note:"Deportes en vivo cuando RTVE posee derechos para el evento."}
  ]},
  { code:"PT",flag:"🇵🇹",name:"Portugal",channels:[
    {name:"RTP1 · RTP Play",kind:"TV pública",url:"https://www.rtp.pt/play/direto/rtp1",note:"Señal en directo del servicio público portugués."},
    {name:"RTP Internacional",kind:"TV pública",url:"https://www.rtp.pt/play/direto/RTPinternacional",note:"Señal internacional; disponibilidad según país y derechos."}
  ]},
  { code:"IT",flag:"🇮🇹",name:"Italia",channels:[
    {name:"RaiPlay · Rai 1/2/3",kind:"TV pública",url:"https://www.raiplay.it/dirette",note:"Canales públicos en directo, sujetos a restricciones territoriales."},
    {name:"Rai Sport",kind:"Deportes públicos",url:"https://www.raiplay.it/dirette",note:"Seleccioná Rai Sport en el directorio oficial de RaiPlay."}
  ]},
  { code:"DE",flag:"🇩🇪",name:"Alemania",channels:[
    {name:"Das Erste · ARD",kind:"TV pública",url:"https://www.ardmediathek.de/live",note:"Señal pública gratuita en territorio habilitado."},
    {name:"ARD · deportes en vivo",kind:"Deportes públicos",url:"https://www.ardmediathek.de/sammlung/die-sport-livestreams-der-ard/livestreams-ard-",note:"Emisiones deportivas oficiales de eventos seleccionados."}
  ]},
  { code:"US",flag:"🇺🇸",name:"Estados Unidos",channels:[
    {name:"PBS · TV local",kind:"TV pública",url:"https://www.pbs.org/",note:"Algunas emisoras locales tienen streaming gratis en PBS; según código postal, estación y territorio."}
  ]},
  { code:"AU",flag:"🇦🇺",name:"Australia",channels:[
    {name:"ABC iview",kind:"TV pública",url:"https://iview.abc.net.au/category/watch-live",note:"Señales en vivo gratuitas para usuarios dentro de Australia."}
  ]},
  { code:"NZ",flag:"🇳🇿",name:"Nueva Zelanda",channels:[
    {name:"TVNZ+",kind:"TV abierta / streaming",url:"https://www.tvnz.co.nz/sport",note:"Emisiones deportivas gratuitas seleccionadas; algunos eventos son pagos y hay restricción territorial."}
  ]}
];

const phrases = {
  es:{title:"📺 Canales abiertos y streaming gratuito por país",intro:"Accesos oficiales a señales de aire, televisión pública y algunos servicios deportivos gratuitos. No todos transmiten fútbol ni todos los partidos de hoy.",label:"Elegí el país",watch:"Ir a la transmisión oficial ↗",notice:"Estas son señales o portales oficiales, no una confirmación de qué partido emite cada canal. Verificá la grilla, los derechos de ese evento y la región. Algunas emisiones exigen registro o tienen bloqueo geográfico. Latente no retransmite videos.",count:"opciones verificadas",updated:"Fuentes revisadas: noviembre de 2026"},
  en:{title:"📺 Free broadcast TV and streaming by country",intro:"Official links to free-to-air stations, public TV and selected free sports services. Not all of them broadcast football or today's matches.",label:"Choose country",watch:"Open official stream ↗",notice:"These are official broadcasters or portals, not confirmation of a match broadcast. Check schedules, rights and your region. Some services require registration or have geo-restrictions. Latente does not retransmit video.",count:"reviewed options",updated:"Sources reviewed: November 2026"},
  pt:{title:"📺 TV aberta e streaming gratuito por país",intro:"Links oficiais para TV aberta, pública e alguns serviços esportivos gratuitos. Nem todos transmitem futebol ou os jogos de hoje.",label:"Escolha o país",watch:"Abrir transmissão oficial ↗",notice:"Estas são emissoras ou portais oficiais, não confirmação da transmissão de um jogo. Confira programação, direitos e região. Alguns serviços exigem cadastro ou bloqueiam por país. O Latente não retransmite vídeos.",count:"opções verificadas",updated:"Fontes revisadas: novembro de 2026"}
};
const byId = id => document.getElementById(id);
let selectedCountry = "AR";
export function initFreeTvDirectory() {
  const select = byId("free-tv-country");
  if(!select) return;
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
}
export function renderFreeTvDirectory(language="es") {
  const country = countries.find(c=>c.code===selectedCountry)||countries[0];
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
    const h=document.createElement("h3");h.textContent=channel.name;
    const detail=document.createElement("p");detail.textContent=channel.note;
    const anchor=document.createElement("a");
    anchor.href=channel.url;
    anchor.target="_blank";
    anchor.rel="noopener noreferrer";
    anchor.referrerPolicy="no-referrer";
    anchor.textContent=t.watch;
    anchor.setAttribute("aria-label",t.watch+": "+channel.name);
    card.append(kind,h,detail,anchor);
    fragment.appendChild(card);
  }
  grid.replaceChildren(fragment);
}
