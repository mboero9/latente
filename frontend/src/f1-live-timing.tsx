import { useEffect, useState } from "preact/hooks";
import { activeF1HomeSession, visibleF1HomeSession } from "./f1-home-session";
import { activityPhase } from "./activity-lifecycle";
import { useApi } from "./api";
import { F1TeamLogo, F1Portrait } from "./f1-media";
import { SportNavLogo } from "./sport-nav-logo";
import { uiLocale } from "./ui-locale";
import "./f1-live-timing.css";

type F1LiveDriver = {
  rank:number;number:number|null;driver:string;team:string|null;
  tyre:string|null;tyre_laps:number|null;pits:number|null;in_pit:boolean;
  gap:string|null;interval:string|null;lap_time:string|null;fastest_lap:string|null;
};
type F1Session = {
  kind:"practice"|"qualifying"|"race";number:number|null;
  start_at:string;end_at:string;
  status:"scheduled_window"|"upcoming"|"finished_window";
};
type F1Weekend = {
  event:string;session:F1Session;next_session?:F1Session|null;
  official_schedule_source:string;schedule_is_live_confirmation:false;
};
type CompletedRow = {rank:number;driver:string;number:string;team:string;
  q1:string|null;q2:string|null;q3:string|null;time:string;photo?:string|null;};
type CompletedResults = {available:boolean;authorized:boolean;kind:"qualifying"|"race"|null;
  rows:CompletedRow[];provider?:string;official_url:string;stale?:boolean;positions_only?:boolean;grid?:boolean;};
type F1LiveResponse = {
  active:boolean;configured:boolean;session?:string;state?:string;
  drivers:F1LiveDriver[];total_laps?:number|null;
  updated_at?:string;provider?:string;weekend?:F1Weekend|null;
  reason_code?:string;positions_only?:boolean;event?:string;
  race_finished?:boolean;refresh_seconds?:number;
  completed?:CompletedResults|null;
};
const lang=()=>uiLocale().startsWith("pt")?"pt":uiLocale().startsWith("en")?"en":"es";
const content={
  es:{live:"EN VIVO",interrupted:"INTERRUMPIDA",schedule:"HORARIO OFICIAL",
    published:"RESULTADOS PUBLICADOS",publishedTitle:"Resultados",unofficial:"Resultados de la sesión, publicados por el proveedor.",
    positionsOnly:"La fuente todavía no informa tiempos de vuelta; se muestran las diferencias disponibles.",
    officialResults:"Ver resultados oficiales F1",stale:"Datos anteriores conservados durante una interrupción.",
    position:"Posiciones",driver:"Piloto",tyre:"Neum.",pits:"Boxes",gap:"Diferencia",
    last:"Últ.",fast:"Mejor",full:"Ver todos",less:"Ver menos",pit:"EN BOXES",
    source:"Fuente",time:"Consulta",leader:"LÍDER",
    practice:"Práctica libre",qualifying:"Clasificación",race:"Carrera",next:"Después",
    upcoming:"Próxima sesión",window:"En horario de sesión",
    waiting:"Todavía no hay tiempos en vivo verificados para esta sesión.",
    awaiting:"Los tiempos de esta sesión todavía no están disponibles.",
    planUnavailable:"El plan de F1 actual no habilita los datos de esta sesión.",
    quotaUnavailable:"El proveedor de F1 alcanzó su límite de consultas. Se reanudará al renovarse la cuota.",
    providerUnavailable:"El proveedor de F1 no está entregando tiempos en este momento.",
    official:"Los horarios son oficiales. La sesión programada no confirma por sí sola que haya telemetría disponible.",
    timing:"Posiciones y tiempos según la actualización del proveedor.",
    calendar:"Calendario oficial",toF1:"Ir a la sección F1",grid:"Parrilla de salida",gridCaveat:"Orden provisional: puede cambiar por sanciones."},
  en:{live:"LIVE",interrupted:"INTERRUPTED",schedule:"OFFICIAL SCHEDULE",
    published:"RESULTS PUBLISHED",publishedTitle:"Results",unofficial:"Session results published by the provider.",
    positionsOnly:"The source has not reported lap times yet; available gaps are shown.",
    officialResults:"Official F1 results",stale:"Previous data retained during provider outage.",
    position:"Running order",driver:"Driver",tyre:"Tyre",pits:"Pits",gap:"Gap",
    last:"Last",fast:"Best",full:"Show all",less:"Show less",pit:"IN PIT",
    source:"Source",time:"Fetched",leader:"LEADER",
    practice:"Free practice",qualifying:"Qualifying",race:"Race",next:"Next",
    upcoming:"Next session",window:"Scheduled session window",
    waiting:"Verified live timing is not yet available for this session.",
    awaiting:"Timing for this session is not available yet.",
    planUnavailable:"The current F1 plan does not include data for this session.",
    quotaUnavailable:"The F1 provider has reached its request limit. Updates resume when the quota resets.",
    providerUnavailable:"The F1 provider is not delivering timing data right now.",
    official:"Official scheduled times do not in themselves confirm a live timing feed.",
    timing:"Positions and timing follow the provider's updates.",
    calendar:"Official timetable",toF1:"Go to F1",grid:"Starting grid",gridCaveat:"Provisional order: penalties may change the grid."},
  pt:{live:"AO VIVO",interrupted:"INTERROMPIDA",schedule:"HORÁRIO OFICIAL",
    published:"RESULTADOS PUBLICADOS",publishedTitle:"Resultados",unofficial:"Resultados da sessão publicados pelo provedor.",
    positionsOnly:"A fonte ainda não informa tempos de volta; as diferenças disponíveis são exibidas.",
    officialResults:"Resultados oficiais F1",stale:"Dados anteriores mantidos durante uma interrupção.",
    position:"Posições",driver:"Piloto",tyre:"Pneu",pits:"Boxes",gap:"Diferença",
    last:"Últ.",fast:"Melhor",full:"Ver todos",less:"Ver menos",pit:"NOS BOXES",
    source:"Fonte",time:"Consulta",leader:"LÍDER",
    practice:"Treino livre",qualifying:"Classificação",race:"Corrida",next:"Depois",
    upcoming:"Próxima sessão",window:"Horário previsto da sessão",
    waiting:"Ainda não há tempos ao vivo verificados para esta sessão.",
    awaiting:"Os tempos desta sessão ainda não estão disponíveis.",
    planUnavailable:"O plano atual de F1 não inclui dados desta sessão.",
    quotaUnavailable:"O provedor de F1 atingiu o limite de consultas. As atualizações voltam quando a cota for renovada.",
    providerUnavailable:"O provedor de F1 não está fornecendo tempos neste momento.",
    official:"Horários oficiais não confirmam, por si só, a disponibilidade de telemetria.",
    timing:"Posições e tempos conforme as atualizações do provedor.",
    calendar:"Calendário oficial",toF1:"Ir à seção F1",grid:"Grid de largada",gridCaveat:"Ordem provisória: penalidades podem alterá-la."},
};
const tyreNames:Record<string,string>={SOFT:"S",MEDIUM:"M",HARD:"H",INTERMEDIATE:"I",WET:"W"};
const abbrev=(name:string)=>name.trim().replace(/\s+(?:Jr\.?|Sr\.?|Junior)$/i,"").split(/\s+/).slice(-1)[0]||name;
const formatTime=(value:string|null)=>value||"—";
const argentinaTime=(stamp:string,includeDay=false)=>{
  const date=new Date(stamp);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(uiLocale(),{
    timeZone:"America/Argentina/Buenos_Aires",
    ...(includeDay?{day:"numeric",month:"short"}:{}),
    hour:"2-digit",minute:"2-digit",hourCycle:"h23",
  }).format(date);
};
const sessionName=(s:F1Session,t:typeof content.es)=>
  s.kind==="practice"?`${t.practice} ${s.number??""}`.trim():
  s.kind==="qualifying"?t.qualifying:t.race;
const actualKind=(name:string|undefined):F1Session["kind"]|null=>{
  const value=(name||"").toLowerCase();
  if (/practice|práctica|treino/.test(value)) return "practice";
  if (/quali|clasific|classific/.test(value)) return "qualifying";
  if (/^race$|carrera|corrida|grand prix/.test(value)) return "race";
  return null;
};

/** The official session schedule is visible even without a licensed timing feed.
 * A red LIVE indicator and drivers appear only when the provider confirms both. */
export function F1LiveTiming({compact=true,homePlacement}:{compact?:boolean;homePlacement?:"mobile"|"desktop"}){
  const [mobile,setMobile]=useState(()=>window.matchMedia("(max-width: 1100px)").matches);
  useEffect(()=>{
    if (!homePlacement) return;
    const media=window.matchMedia("(max-width: 1100px)");
    const resize=()=>setMobile(media.matches);
    resize();
    media.addEventListener("change",resize);
    return ()=>media.removeEventListener("change",resize);
  },[homePlacement]);
  const inViewport=!homePlacement || homePlacement===(mobile?"mobile":"desktop");
  // Only the visible placement polls; resizing hands the feed to the other one.
  const {result}=useApi<F1LiveResponse>(inViewport?"/api/f1/live-timing":null,20000);
  const [all,setAll]=useState(false);
  const [clock,setClock]=useState(()=>Date.now());
  useEffect(()=>{
    if (!inViewport) return;
    const timer=window.setInterval(()=>setClock(Date.now()),5000);
    return ()=>window.clearInterval(timer);
  },[inViewport]);
  const data=result?.data;
  const weekend=data?.weekend;
  const liveKind=activeF1HomeSession(data,clock);
  const homeKind=visibleF1HomeSession(data,clock);
  if (!inViewport || (homePlacement && !homeKind)) return null;
  const verified=Boolean(data?.active && data.drivers?.length) && Boolean(liveKind);
  const completed=data?.completed;
  // Show a paid-provider starting grid between qualifying and the race.
  // Unlike a published qualifying result, grid positions may reflect penalties.
  const published=Boolean(!verified && completed?.available && completed.rows.length>0 &&
    ((completed.grid && weekend?.session?.kind==="race" &&
      weekend?.session?.status==="upcoming") ||
     (completed.kind==="qualifying" && weekend?.session?.kind==="race" &&
      weekend?.session?.status==="upcoming")));
  // Hide the weekend sidebar after the race: historical results remain on the F1 page.
  if (!homePlacement && (!weekend || weekend.session.status==="finished_window" && !weekend.next_session)) return null;
  const t=content[lang()];
  const unavailable=data?.reason_code==="plan_required"?t.planUnavailable:
    data?.reason_code==="quota_exhausted"?t.quotaUnavailable:
    ["authentication_failed","provider_unavailable","provider_rejected","invalid_response"].includes(data?.reason_code||"")
      ?t.providerUnavailable:t.waiting;
  const planned=homePlacement && weekend?.session.kind!==homeKind?undefined:weekend?.session;
  const kind=verified?(actualKind(data?.session)||planned?.kind||"race"):(planned?.kind||"race");
  const displayName=verified&&data?.session
    ? actualKind(data.session)==="qualifying"?t.qualifying:
      actualKind(data.session)==="race"?t.race:
      actualKind(data.session)==="practice"?`${t.practice} ${data.session.match(/\d/)?.[0]||""}`.trim():data.session
    : published?(completed?.grid?t.grid:completed?.kind==="qualifying"?t.qualifying:t.race)
    : planned?sessionName(planned,t):"F1";
  const orderedDrivers=verified?[...data!.drivers].sort((a,b)=>a.rank-b.rank):[];
  const rows=all?orderedDrivers:orderedDrivers.slice(0,compact?8:22);
  const timingOnly=data?.provider==="ESPN F1" || Boolean(verified &&
    !data!.drivers.some(driver=>driver.tyre || driver.tyre_laps!=null || driver.pits!=null || driver.in_pit));
  const missingLaps=verified&&!data!.drivers.some(driver=>driver.lap_time||driver.fastest_lap);
  const orderedGrid=published?[...completed!.rows].sort((a,b)=>a.rank-b.rank):[];
  const completedRows=all?orderedGrid:orderedGrid.slice(0,compact?8:22);
  const canExpand=compact&&(verified?(data?.drivers.length||0)>8:published&&(completed?.rows.length||0)>8);
  const fetched=data?.updated_at?new Date(data.updated_at):null;
  const fetchedLabel=fetched&&!Number.isNaN(fetched.getTime())
    ? fetched.toLocaleTimeString(uiLocale(),{hour:"2-digit",minute:"2-digit",timeZone:"America/Argentina/Buenos_Aires"})
    : null;
  return <section class={"f1-live-mini panel"+(homePlacement?` f1-home-session--${homePlacement}`:"")} aria-label="F1 session and live timing">
    <div class="f1-live-mini-head">
      <span class="f1-live-mini-brand" aria-hidden="true">
        <SportNavLogo slug="f1" fallback="F1"/>
      </span>
      <div class="f1-live-mini-head-copy">
        <span class={verified?"f1-live-mini-status f1-live-mini-status--live":
          published?"f1-live-mini-status f1-live-mini-status--published":
          "f1-live-mini-status f1-live-mini-planned"}>
          <span class="f1-live-mini-dot" aria-hidden="true"/>
          {verified?(data?.state==="INTERRUPTED"?t.interrupted:t.live):
            published?t.published:t.schedule}
        </span>
        <h2>{displayName}</h2>
        {(verified?data?.event||weekend?.event:weekend?.event)&&<small data-no-translate>{verified?data?.event||weekend?.event:weekend?.event}</small>}
        {planned&&<small class="f1-live-mini-date">{argentinaTime(planned.start_at,true)}–{argentinaTime(planned.end_at)} ARG</small>}
      </div>
      <a class="f1-live-mini-link" href="#/sport/f1" aria-label="Abrir Fórmula 1">↗</a>
    </div>
    {!verified&&!published&&planned&&<div class="f1-live-mini-awaiting" role="status">
      <strong>{activityPhase(planned,clock)==="active"?t.window:t.upcoming}</strong>
      <span>{unavailable}</span>
      {!data?.configured&&<small>{t.awaiting}</small>}
    </div>}
    {verified&&<div class="f1-live-mini-table" data-timing-only={timingOnly||undefined} data-gaps-only={timingOnly&&missingLaps||undefined} role="region" aria-label={t.position}>
      <div class="f1-live-mini-labels" aria-hidden="true">
        <span>#</span><span>{t.driver}</span>
        {!timingOnly&&<><span>{t.tyre}</span><span>{t.pits}</span></>}
        {timingOnly&&!missingLaps&&<span>{kind==="race"?t.last:t.fast}</span>}
        <span>{timingOnly?t.gap:kind==="race"?t.gap:t.fast}</span>
      </div>
      {rows.map(driver=><div class="f1-live-mini-row" key={driver.rank+"-"+driver.driver}>
        <strong class="f1-live-mini-rank">{driver.rank}</strong>
        <div class="f1-live-mini-pilot">
          <div><span class="f1-live-mini-number">#{driver.number??"—"}</span>
            <strong data-no-translate>{abbrev(driver.driver)}</strong></div>
          <small><F1TeamLogo name={driver.team||""}/><span data-no-translate>{driver.team||"F1"}</span></small>
          {kind==="race"&&(driver.lap_time||driver.fastest_lap)&&<span class="f1-live-mini-laps">
            {driver.lap_time&&<span>{t.last}: {formatTime(driver.lap_time)}</span>}
            {driver.fastest_lap&&<span>{t.fast}: {formatTime(driver.fastest_lap)}</span>}
          </span>}
        </div>
        {!timingOnly&&<><div class="f1-live-mini-tyre">
          {driver.tyre&&tyreNames[driver.tyre]
            ? <span class={`f1-live-compound f1-live-compound-${driver.tyre.toLowerCase()}`} title={driver.tyre}>{tyreNames[driver.tyre]}</span>
            : <span>—</span>}
          {driver.tyre_laps!=null&&<small>{driver.tyre_laps} L</small>}
        </div>
        <span class="f1-live-mini-pits">{driver.in_pit?t.pit:(driver.pits??"—")}</span></>}
        {timingOnly&&!missingLaps&&<div class="f1-live-mini-lap"><b>{formatTime(driver.lap_time||driver.fastest_lap)}</b></div>}
        <div class="f1-live-mini-gap">
          <b>{timingOnly?(driver.rank===1?t.leader:formatTime(driver.gap)):kind==="race"?(driver.rank===1?t.leader:formatTime(driver.gap)):
            formatTime(driver.lap_time||driver.fastest_lap)}</b>
          {kind==="race"
            ? driver.interval&&<small>{driver.interval}</small>
            : !timingOnly&&driver.rank>1&&driver.gap&&<small>+{driver.gap.replace(/^\+/,"")}</small>}
        </div>
      </div>)}
    </div>}
    {missingLaps&&<small class="f1-live-mini-foot">{t.positionsOnly}</small>}
    {published&&<div class="f1-live-mini-results" data-positions-only={completed?.grid||completed?.positions_only||undefined} role="region" aria-label={completed?.grid?t.grid:t.publishedTitle}>
      <h3>{completed?.grid?t.grid:`${t.publishedTitle} · ${completed!.kind==="qualifying"?t.qualifying:t.race}`}</h3>
      <div class="f1-live-mini-result-labels" aria-hidden="true">
        <span>#</span><span>{t.driver}</span><span>{completed!.kind==="qualifying"?"Q1 / Q2 / Q3":t.gap}</span>
      </div>
      {completedRows.map(row=><div class="f1-live-mini-result-row" key={row.rank+"-"+row.driver}>
        <strong>{row.rank}</strong>
        <div class="f1-live-mini-result-driver"><div class="f1-live-mini-driver-identity"><F1Portrait name={row.driver} photo={row.photo}/><strong data-no-translate>{abbrev(row.driver)}</strong></div>
          <small class="f1-live-mini-constructor"><F1TeamLogo name={row.team}/><span data-no-translate>{row.team||"F1"}</span></small>
        </div>
        <div class="f1-live-mini-result-time"><b>{row.time}</b>
          {completed!.kind==="qualifying"&&
            <small>Q1 {row.q1||"—"} · Q2 {row.q2||"—"} · Q3 {row.q3||"—"}</small>}
        </div>
      </div>)}
      <small class="f1-live-mini-foot">{completed?.grid?t.gridCaveat:t.unofficial} · {completed?.provider||"F1"}</small>
      {completed!.stale&&<small class="f1-live-mini-foot">{t.stale}</small>}
    </div>}
    {canExpand&&<button class="f1-live-mini-toggle" type="button" aria-expanded={all}
      onClick={()=>setAll(!all)}>{all?t.less:t.full} ({verified?data!.drivers.length:completed!.rows.length})</button>}
    {weekend?.next_session&&<div class="f1-live-mini-next">
      <span>{t.next}: <strong>{sessionName(weekend.next_session,t)}</strong></span>
      <span>{argentinaTime(weekend.next_session.start_at,true)} ARG</span>
    </div>}
    <small class="f1-live-mini-foot">{verified?t.timing:t.official}</small>
    {verified&&<small class="f1-live-mini-foot">{t.source}: {data?.provider||"F1"}
      {fetchedLabel&&` · ${t.time} ${fetchedLabel} ARG`}</small>}
    {(weekend||published)&&<a class="f1-live-mini-source f1-live-mini-official-results"
      href={completed?.official_url||weekend?.official_schedule_source||"https://www.formula1.com/en/racing/2026"}
      target="_blank" rel="noopener noreferrer">{t.officialResults} ↗</a>}
    {weekend&&<a class="f1-live-mini-source" href={weekend.official_schedule_source}
      target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}
    <a class="f1-live-mini-section-link" href="#/sport/f1">{t.toF1} ↗</a>
  </section>
}


