export const TIME_ZONE = "America/Argentina/Buenos_Aires";
export const LIVE_STATES = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"]);
const FEATURED = new Set([1,2,3,4,9,11,13,39,61,71,78,128,129,130,131,132,133,134,135,140,253]);
const labels = {
  es: {live:"En vivo",finished:"Finalizado",scheduled:"Programado",postponed:"Aplazado",cancelled:"Cancelado",suspended:"Suspendido",unknown:"Estado a confirmar",stale:"Sin confirmación reciente",agenda:"Agenda de fútbol",zone:"Horarios de Argentina (UTC−3)",more:"Más partidos y opciones para verlos en Latente",scope:{featured:"Destacados",argentina:"Fútbol argentino",all:"Todos los disponibles"}},
  en: {live:"Live",finished:"Finished",scheduled:"Scheduled",postponed:"Postponed",cancelled:"Cancelled",suspended:"Suspended",unknown:"Status to confirm",stale:"No recent confirmation",agenda:"Football schedule",zone:"Argentina time (UTC−3)",more:"More fixtures and viewing options on Latente",scope:{featured:"Featured",argentina:"Argentine football",all:"All available"}},
  pt: {live:"Ao vivo",finished:"Encerrado",scheduled:"Agendado",postponed:"Adiado",cancelled:"Cancelado",suspended:"Suspenso",unknown:"Status a confirmar",stale:"Sem confirmação recente",agenda:"Agenda de futebol",zone:"Horários da Argentina (UTC−3)",more:"Mais jogos e opções de transmissão no Latente",scope:{featured:"Destaques",argentina:"Futebol argentino",all:"Todos os disponíveis"}},
};
const locale = lang => lang === "en" ? "en-US" : lang === "pt" ? "pt-BR" : "es-AR";
export function argentinaDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {timeZone:TIME_ZONE,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
  const part = type => parts.find(p=>p.type===type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function validFixtures(data, day) {
  return (Array.isArray(data) ? data : []).filter(m => Number.isSafeInteger(m?.id) && m.id > 0 &&
    typeof m.home?.name === "string" && typeof m.away?.name === "string" &&
    typeof m.league?.name === "string" && Number.isFinite(Date.parse(m.kickoff)) &&
    argentinaDay(new Date(m.kickoff)) === day);
}
export function selectAgenda(matches, scope = "featured") {
  return matches.filter(m => scope === "all" || (scope === "argentina"
    ? m.league.country === "Argentina" : FEATURED.has(m.league_id)))
    .sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff) || a.id-b.id);
}
export function dateLabel(day, language = "es") {
  return new Intl.DateTimeFormat(locale(language), {timeZone:TIME_ZONE,weekday:"long",day:"numeric",month:"long"})
    .format(new Date(`${day}T12:00:00-03:00`));
}
export function fixtureSummary(m, language = "es") {
  const t = labels[language] || labels.es;
  const time = new Intl.DateTimeFormat(locale(language), {timeZone:TIME_ZONE,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(m.kickoff));
  let state = t.unknown;
  if (["NS","TBD"].includes(m.status)) state = t.scheduled;
  if (["FT","AET","PEN","AWD","WO"].includes(m.status)) state = t.finished;
  if (m.status === "PST") state = t.postponed;
  if (["CANC","ABD"].includes(m.status)) state = t.cancelled;
  if (m.status === "SUSP") state = t.suspended;
  if (LIVE_STATES.has(m.status)) state = m.stale ? t.stale : t.live;
  const played = !["NS","TBD","PST","CANC","ABD"].includes(m.status);
  const score = played && Number.isInteger(m.home_goals) && Number.isInteger(m.away_goals)
    ? `${m.home_goals}–${m.away_goals}` : "";
  return {time,state,score,live:LIVE_STATES.has(m.status) && !m.stale};
}
export function agendaText(matches, day, scope, language = "es", limit = 8) {
  const t = labels[language] || labels.es;
  const priority = m => LIVE_STATES.has(m.status) && !m.stale ? 0 : ["NS","TBD"].includes(m.status) ? 1 : 2;
  const lines = [...matches].sort((a,b)=>priority(a)-priority(b)||Date.parse(a.kickoff)-Date.parse(b.kickoff)).slice(0,limit).map(m=>{
    const {time,state,score} = fixtureSummary(m,language);
    return `${time} · ${m.home.name} ${score || "vs"} ${m.away.name} · ${m.league.name} · ${state}`;
  });
  return [`${t.agenda} · ${dateLabel(day,language)}`,t.zone,t.scope[scope] || t.scope.featured,"",...lines,"",t.more].join("\n");
}
