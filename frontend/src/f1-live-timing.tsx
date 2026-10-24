import { useState } from "preact/hooks";
import { useApi } from "./api";
import { F1TeamLogo } from "./f1-media";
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
type F1LiveResponse = {
  active:boolean;configured:boolean;session?:string;state?:string;
  drivers:F1LiveDriver[];total_laps?:number|null;
  updated_at?:string;provider?:string;weekend?:F1Weekend|null;
};
const lang=()=>uiLocale().startsWith("pt")?"pt":uiLocale().startsWith("en")?"en":"es";
const content={
  es:{live:"EN VIVO",interrupted:"INTERRUMPIDA",schedule:"HORARIO OFICIAL",
    position:"Posiciones",driver:"Piloto",tyre:"Neum.",pits:"Boxes",gap:"Diferencia",
    last:"Últ.",fast:"Mejor",full:"Ver todos",less:"Ver menos",pit:"EN BOXES",
    source:"Fuente",time:"Consulta",leader:"LÍDER",
    practice:"Práctica libre",qualifying:"Clasificación",race:"Carrera",next:"Después",
    upcoming:"Próxima sesión",window:"En horario de sesión",
    waiting:"Todavía no hay tiempos en vivo verificados para esta sesión.",
    awaiting:"Para mostrar posiciones y tiempos en directo se necesita habilitar el servicio comercial de F1.",
    official:"Los horarios son oficiales. La sesión programada no confirma por sí sola que haya telemetría disponible.",
    timing:"La tabla depende de la cobertura comercial; no inventamos velocidad ni DRS.",
    calendar:"Calendario oficial"},
  en:{live:"LIVE",interrupted:"INTERRUPTED",schedule:"OFFICIAL SCHEDULE",
    position:"Running order",driver:"Driver",tyre:"Tyre",pits:"Pits",gap:"Gap",
    last:"Last",fast:"Best",full:"Show all",less:"Show less",pit:"IN PIT",
    source:"Source",time:"Fetched",leader:"LEADER",
    practice:"Free practice",qualifying:"Qualifying",race:"Race",next:"Next",
    upcoming:"Next session",window:"Scheduled session window",
    waiting:"Verified live timing is not yet available for this session.",
    awaiting:"A commercially licensed F1 data feed is required for live positions and lap times.",
    official:"Official scheduled times do not in themselves confirm a live timing feed.",
    timing:"Timing depends on licensed coverage; speed and DRS are not invented.",
    calendar:"Official timetable"},
  pt:{live:"AO VIVO",interrupted:"INTERROMPIDA",schedule:"HORÁRIO OFICIAL",
    position:"Posições",driver:"Piloto",tyre:"Pneu",pits:"Boxes",gap:"Diferença",
    last:"Últ.",fast:"Melhor",full:"Ver todos",less:"Ver menos",pit:"NOS BOXES",
    source:"Fonte",time:"Consulta",leader:"LÍDER",
    practice:"Treino livre",qualifying:"Classificação",race:"Corrida",next:"Depois",
    upcoming:"Próxima sessão",window:"Horário previsto da sessão",
    waiting:"Ainda não há tempos ao vivo verificados para esta sessão.",
    awaiting:"É necessário habilitar o serviço comercial da F1 para posições e tempos ao vivo.",
    official:"Horários oficiais não confirmam, por si só, a disponibilidade de telemetria.",
    timing:"Os tempos dependem do provedor licenciado; velocidade e DRS não são inventados.",
    calendar:"Calendário oficial"},
};
const tyreNames:Record<string,string>={SOFT:"S",MEDIUM:"M",HARD:"H",INTERMEDIATE:"I",WET:"W"};
const abbrev=(name:string)=>name.trim().split(/\s+/).slice(-1)[0]||name;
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
export function F1LiveTiming({compact=true}:{compact?:boolean}){
  const {result}=useApi<F1LiveResponse>("/api/f1/live-timing",20000);
  const [all,setAll]=useState(false);
  const data=result?.data;
  const weekend=data?.weekend;
  const verified=Boolean(data?.active && data.drivers?.length);
  if(!verified && !weekend) return null;
  const t=content[lang()];
  const planned=weekend?.session;
  const kind=verified?(actualKind(data?.session)||planned?.kind||"race"):(planned?.kind||"race");
  const displayName=verified&&data?.session
    ? data.session
    : planned?sessionName(planned,t):"F1";
  const rows=verified?(all?data!.drivers:data!.drivers.slice(0,compact?8:22)):[];
  const canExpand=verified&&compact&&(data?.drivers.length||0)>8;
  const fetched=data?.updated_at?new Date(data.updated_at):null;
  const fetchedLabel=fetched&&!Number.isNaN(fetched.getTime())
    ? fetched.toLocaleTimeString(uiLocale(),{hour:"2-digit",minute:"2-digit",timeZone:"America/Argentina/Buenos_Aires"})
    : null;
  return <section class="f1-live-mini panel" aria-label="F1 session and live timing">
    <div class="f1-live-mini-head">
      <span class="f1-live-mini-brand" aria-hidden="true">
        <SportNavLogo slug="f1" fallback="F1"/>
      </span>
      <div class="f1-live-mini-head-copy">
        <span class={verified?"f1-live-mini-status f1-live-mini-status--live":"f1-live-mini-status f1-live-mini-planned"}>
          <span class="f1-live-mini-dot" aria-hidden="true"/>
          {verified?(data?.state==="INTERRUPTED"?t.interrupted:t.live):t.schedule}
        </span>
        <h2>{displayName}</h2>
        {weekend&&<small data-no-translate>{weekend.event}</small>}
        {planned&&<small class="f1-live-mini-date">{argentinaTime(planned.start_at,true)}–{argentinaTime(planned.end_at)} ARG</small>}
      </div>
      <a class="f1-live-mini-link" href="#/sport/f1" aria-label="Abrir Fórmula 1">↗</a>
    </div>
    {!verified&&planned&&<div class="f1-live-mini-awaiting" role="status">
      <strong>{planned.status==="scheduled_window"?t.window:t.upcoming}</strong>
      <span>{t.waiting}</span>
      {!data?.configured&&<small>{t.awaiting}</small>}
    </div>}
    {verified&&<div class="f1-live-mini-table" role="region" aria-label={t.position}>
      <div class="f1-live-mini-labels" aria-hidden="true">
        <span>#</span><span>{t.driver}</span><span>{t.tyre}</span><span>{t.pits}</span><span>{kind==="race"?t.gap:t.fast}</span>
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
        <div class="f1-live-mini-tyre">
          {driver.tyre&&tyreNames[driver.tyre]
            ? <span class={`f1-live-compound f1-live-compound-${driver.tyre.toLowerCase()}`} title={driver.tyre}>{tyreNames[driver.tyre]}</span>
            : <span>—</span>}
          {driver.tyre_laps!=null&&<small>{driver.tyre_laps} L</small>}
        </div>
        <span class="f1-live-mini-pits">{driver.in_pit?t.pit:(driver.pits??"—")}</span>
        <div class="f1-live-mini-gap">
          <b>{kind==="race"?(driver.rank===1?t.leader:formatTime(driver.gap)):
            formatTime(driver.lap_time||driver.fastest_lap)}</b>
          {kind==="race"
            ? driver.interval&&<small>{driver.interval}</small>
            : driver.rank>1&&driver.gap&&<small>+{driver.gap.replace(/^\+/,"")}</small>}
        </div>
      </div>)}
    </div>}
    {canExpand&&<button class="f1-live-mini-toggle" type="button" aria-expanded={all}
      onClick={()=>setAll(!all)}>{all?t.less:t.full} ({data!.drivers.length})</button>}
    {weekend?.next_session&&<div class="f1-live-mini-next">
      <span>{t.next}: <strong>{sessionName(weekend.next_session,t)}</strong></span>
      <span>{argentinaTime(weekend.next_session.start_at,true)} ARG</span>
    </div>}
    <small class="f1-live-mini-foot">{verified?t.timing:t.official}</small>
    {verified&&<small class="f1-live-mini-foot">{t.source}: {data?.provider||"F1"}
      {fetchedLabel&&` · ${t.time} ${fetchedLabel} ARG`}</small>}
    {weekend&&<a class="f1-live-mini-source" href={weekend.official_schedule_source}
      target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}
  </section>;
}
