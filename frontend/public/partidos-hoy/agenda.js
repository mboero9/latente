import { initFreeTvDirectory, renderFreeTvDirectory } from "./free-tv.js";
import {TIME_ZONE, argentinaDay, validFixtures, selectAgenda, dateLabel, fixtureSummary, agendaText} from "./agenda-model.js";

const byId = id => document.getElementById(id);
const originals = new Map([...document.querySelectorAll("[data-i18n]")].map(el=>[el.dataset.i18n,el.textContent]));
const phrases = {
  skip:["Skip to fixtures","Pular para os jogos"],results:["Scores","Resultados"],guides:["Guides","Guias"],language:["Language","Idioma"],
  eyebrow:["FOOTBALL · MATCHDAY","FUTEBOL · A RODADA"],heading:["Today's football fixtures: Argentina times and scores","Jogos de hoje: horários da Argentina e resultados"],
  intro:["Choose what to follow today: Argentine football, cups and international leagues. Check kick-off times, match status and available viewing options to verify where to watch.","Escolha o que acompanhar hoje: futebol argentino, copas e ligas internacionais. Confira horários, status dos jogos e as opções de transmissão disponíveis para verificar onde assistir."],
  today:["Today's schedule","A agenda de hoje"],zone:["Argentina time · UTC−3","Horários da Argentina · UTC−3"],filter:["Show","Mostrar"],featured:["Featured","Destaques"],argentina:["Argentine football","Futebol argentino"],all:["All available","Todos os disponíveis"],refresh:["Refresh","Atualizar"],
  loading:["Loading today's fixtures…","Consultando os jogos de hoje…"],whatsapp:["Share schedule on WhatsApp ↗","Compartilhar agenda no WhatsApp ↗"],copy:["Copy schedule","Copiar agenda"],preview:["View the text to publish","Ver o texto para publicar"],
  sharing:["Share this schedule in your group, channel or sports account. The link lets readers check later updates. The text includes up to eight live or upcoming fixtures first.","Compartilhe esta agenda em seu grupo, canal ou perfil esportivo. O link permite conferir atualizações posteriores. O texto inclui até oito jogos, priorizando os ao vivo e os próximos."],
  watchHeading:["Where can you watch today's matches?","Onde assistir aos jogos de hoje?"],watchText:["The viewing link for each match opens options by country and competition. Check the operator's schedule: holding league rights does not guarantee coverage of every fixture. Latente does not offer video broadcasts.","O link de transmissão de cada jogo abre as opções por país e competição. Confira a programação do operador: ter direitos de uma liga não garante a transmissão de todos os jogos. O Latente não oferece transmissões de vídeo."],watchGuide:["Open the viewing guide ↗","Consultar o guia de transmissões ↗"],
  argentinaHeading:["Follow Argentine football beyond the score","Acompanhe o futebol argentino além do placar"],argentinaText:["To understand a matchday, look at points, games played and remaining fixtures together. On Latente, move from a score to the competition calendar, standings or match details.","Para entender uma rodada, confira pontos, jogos disputados e confrontos pendentes. No Latente, passe do resultado ao calendário do torneio, à classificação ou aos detalhes do jogo."],
  firstDivision:["Argentine First Division ↗","Primeira Divisão argentina ↗"],secondDivision:["Primera Nacional ↗","Primera Nacional ↗"],table:["Standings ↗","Classificação ↗"],argentinaGuide:["How to follow the competition ↗","Como acompanhar o torneio ↗"],
  coverageHeading:["How to read the schedule","Como interpretar a agenda"],coverageText:["Times refer to the current day in Argentina. Scheduled matches may move; suspended or postponed matches must not be read as finished. Scores and coverage depend on the latest data received from the provider.","Os horários correspondem ao dia da Argentina. Jogos agendados podem mudar de horário; jogos suspensos ou adiados não devem ser considerados encerrados. Placares e cobertura dependem dos últimos dados recebidos do provedor."],
  freshnessText:["The schedule checks for data every minute while visible. Check the latest update time: opening the page does not guarantee the provider has published a change.","A agenda consulta os dados a cada minuto enquanto está visível. Confira o horário da última atualização: abrir a página não garante que o provedor já tenha publicado uma mudança."],
  methodology:["Sources and methodology ↗","Fontes e metodologia ↗"],moreSports:["More sports on Latente","Mais esportes no Latente"],liveResults:["Live scores","Resultados ao vivo"],sources:["Sources","Fontes"],privacy:["Privacy","Privacidade"],independent:["Latente · Independent sports portal","Latente · Portal esportivo independente"],
};
originals.set("sharing","Podés compartir esta agenda en tu grupo, canal o cuenta deportiva. El enlace permite consultar los datos que se actualicen después de publicarla. El texto incluye hasta ocho encuentros y prioriza los que están en juego y los próximos.");
const dynamic = {
  es:{empty:"No hay partidos de este filtro en los datos recibidos para hoy.",error:"No pudimos renovar la agenda. Reintentá con Actualizar.",retained:"Se conserva la última copia recibida para hoy.",demo:"Esta fuente está en modo demostración; no publicamos esos partidos como reales.",updated:"Último dato recibido",queried:"Consulta realizada",showing:"Partidos mostrados",received:"Recibidos para esta fecha",limited:"Esta vista incluye hasta 300 encuentros. Explorá los demás en Resultados.",details:"Detalle",watch:"Dónde ver",copied:"Agenda copiada. Ya podés pegarla en tu publicación.",copyError:"No pudimos compartir. Podés seleccionar y copiar el texto que aparece abajo.",shareGroup:"Compartir agenda",textLabel:"Agenda para publicar",freeTv:"TV abierta gratis"},
  en:{empty:"No fixtures in this filter have been received for today.",error:"The schedule could not be refreshed. Use Refresh to try again.",retained:"Showing the last copy received for today.",demo:"This source is in demo mode; these fixtures are not published as real.",updated:"Latest data received",queried:"Checked at",showing:"Fixtures shown",received:"Received for this date",limited:"This view includes up to 300 fixtures. Explore the rest in Scores.",details:"Details",watch:"Where to watch",copied:"Schedule copied. You can paste it into your post.",copyError:"Sharing failed. Select and copy the text shown below.",shareGroup:"Share schedule",textLabel:"Schedule to publish",freeTv:"Free public TV"},
  pt:{empty:"Nenhum jogo deste filtro foi recebido para hoje.",error:"Não foi possível atualizar a agenda. Tente novamente em Atualizar.",retained:"Mostrando a última cópia recebida para hoje.",demo:"Esta fonte está em modo demonstração; estes jogos não são publicados como reais.",updated:"Último dado recebido",queried:"Consulta realizada",showing:"Jogos exibidos",received:"Recebidos para esta data",limited:"Esta página inclui até 300 jogos. Explore os demais em Resultados.",details:"Detalhes",watch:"Onde assistir",copied:"Agenda copiada. Agora você pode colá-la na publicação.",copyError:"Não foi possível compartilhar. Selecione e copie o texto abaixo.",shareGroup:"Compartilhar agenda",textLabel:"Agenda para publicar",freeTv:"TV aberta grátis"},
};
let language = "es";
try {
  const selected = new URLSearchParams(location.search).get("lang") || localStorage.getItem("latente-language");
  if (["en","pt"].includes(selected)) language = selected;
} catch (_) {}
let matches = [], loadedDay = "", updateTime = "", queryTime = "", total = 0, busy = false, failure = "";
const tr = key => language === "es" ? (originals.get(key) || dynamic.es[key]) : (phrases[key]?.[language === "en" ? 0 : 1] || dynamic[language][key] || originals.get(key));
const locale = () => language === "en" ? "en-US" : language === "pt" ? "pt-BR" : "es-AR";
const clock = value => new Intl.DateTimeFormat(locale(),{timeZone:TIME_ZONE,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(new Date(value));
const scope = () => byId("agenda-scope").value;
const visibleMatches = () => selectAgenda(matches,scope());
const title = () => `${tr("today")} · Latente`;
const publicPath = () => `/partidos-hoy/${language === "es" ? "" : `?lang=${language}`}`;

function render() {
  const day = argentinaDay();
  document.documentElement.lang = language === "pt" ? "pt-BR" : language;
  document.title = `${tr("heading")} | Latente`;
  document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=tr(el.dataset.i18n);});
  byId("agenda-language").value = language;
  renderFreeTvDirectory(language);
  byId("agenda-date").textContent = dateLabel(day,language);
  byId("agenda-text").setAttribute("aria-label",tr("textLabel"));
  document.querySelector(".agenda-share").setAttribute("aria-label",tr("shareGroup"));
  const rows = loadedDay === day ? visibleMatches() : [];
  byId("agenda-status").textContent = busy && !loadedDay ? tr("loading") : failure
    ? `${tr(failure)} ${matches.length && loadedDay === day ? tr("retained") : ""}`
    : loadedDay && !rows.length ? tr("empty") : "";
  const stamp = updateTime || queryTime;
  byId("agenda-freshness").textContent = stamp && loadedDay === day
    ? `${tr(updateTime ? "updated" : "queried")}: ${clock(stamp)} · UTC−3` : "";
  const list = byId("agenda-list"), fragment = document.createDocumentFragment();
  rows.forEach(m=>{
    const summary = fixtureSummary(m,language);
    const card = document.createElement("article");card.className="agenda-match";
    const time = document.createElement("time");time.dateTime=m.kickoff;time.textContent=summary.time;
    const content = document.createElement("div");
    const teams = document.createElement("strong");teams.textContent=`${m.home.name} ${summary.score || "vs"} ${m.away.name}`;
    const detail = document.createElement("p");detail.textContent=`${m.league.name} · ${summary.state}`;
    if (summary.live) detail.className="agenda-live";
    content.append(teams,detail);
    const actions = document.createElement("div");actions.className="agenda-match-actions";
    for (const [key,path] of [["details",`/#/match/${m.id}`],["watch",`/#/watch/${m.id}`],["freeTv","#canales-gratis"]]) {
      const a = document.createElement("a");a.href=path;a.textContent=tr(key);a.setAttribute("aria-label",`${tr(key)}: ${m.home.name} vs ${m.away.name}`);actions.appendChild(a);
    }
    card.append(time,content,actions);fragment.appendChild(card);
  });
  list.replaceChildren(fragment);list.setAttribute("aria-busy",String(busy));
  byId("agenda-count").textContent = loadedDay === day
    ? `${tr("showing")}: ${rows.length}. ${tr("received")}: ${total}. ${total>matches.length ? tr("limited") : ""}` : "";
  byId("agenda-refresh").disabled=busy;
  for (const id of ["agenda-whatsapp","agenda-copy"]) byId(id).disabled=!rows.length;
  byId("agenda-text").value = rows.length ? `${agendaText(rows,day,scope(),language)}\n${window.LatenteShare?.urlFor(publicPath(),"copy","agenda") || "https://latente.ar/partidos-hoy/"}` : "";
}

async function load() {
  if (busy || document.hidden) return;
  busy=true;failure="";
  const day=argentinaDay();
  if (loadedDay !== day) {matches=[];loadedDay="";updateTime="";queryTime="";}
  render();
  try {
    const params=new URLSearchParams({date:day,tz:TIME_ZONE,limit:"300"});
    let response;
    for (let attempt=0;attempt<3;attempt++) {
      response=await fetch(`/api/fixtures?${params}`,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(15000)});
      if (![429,502,503,504].includes(response.status)||attempt===2) break;
      const retry=Number(response.headers.get("Retry-After"));
      await new Promise(resolve=>setTimeout(resolve,Math.min(5000,Math.max(1200,Number.isFinite(retry)?retry*1000:1200*(attempt+1)))));
    }
    if (!response?.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error("unavailable");
    const body=await response.json();
    if (!Array.isArray(body.data) || !body.meta) throw new Error("invalid");
    if (body.meta.mode==="demo") {failure="demo";matches=[];loadedDay="";return;}
    if (argentinaDay()!==day) return;
    matches=validFixtures(body.data,day);loadedDay=day;
    total=Number.isSafeInteger(body.meta.total)?body.meta.total:matches.length;
    updateTime=Number.isFinite(Date.parse(body.meta.updated_at))?body.meta.updated_at:"";
    queryTime=new Date().toISOString();
  } catch (_) {failure="error";}
  finally {busy=false;render();}
}

async function share(method) {
  const day=argentinaDay(), rows=visibleMatches();
  byId("agenda-share-status").textContent="";
  if (loadedDay!==day || !rows.length) {void load();return;}
  try {
    if (!window.LatenteShare) throw new Error("unavailable");
    await window.LatenteShare.share({method,title:title(),url:publicPath(),kind:"agenda",text:agendaText(rows,day,scope(),language)});
    if (method==="copy") byId("agenda-share-status").textContent=tr("copied");
  } catch (_) {byId("agenda-share-status").textContent=tr("copyError");byId("agenda-text").closest("details").open=true;}
}
byId("agenda-language").addEventListener("change",e=>{
  language=e.target.value;
  try {localStorage.setItem("latente-language",language);} catch (_) {}
  const url=new URL(location.href);if(language==="es")url.searchParams.delete("lang");else url.searchParams.set("lang",language);
  history.replaceState(null,"",url);byId("agenda-share-status").textContent="";render();
});
byId("agenda-scope").addEventListener("change",()=>{byId("agenda-share-status").textContent="";render();});
byId("agenda-refresh").addEventListener("click",()=>void load());
byId("agenda-whatsapp").addEventListener("click",()=>void share("whatsapp"));
byId("agenda-copy").addEventListener("click",()=>void share("copy"));
document.addEventListener("visibilitychange",()=>{if(!document.hidden)void load();});
setInterval(()=>void load(),60000);
initFreeTvDirectory();render();void load();
