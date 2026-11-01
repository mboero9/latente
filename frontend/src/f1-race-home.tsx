import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import { F1TeamLogo } from "./f1-media";
import { SportNavLogo } from "./sport-nav-logo";
import { uiLocale } from "./ui-locale";
import "./f1-race-home.css";

type RaceDriver = {
  rank:number; number:number|null; driver:string; team:string|null;
  gap:string|null; interval:string|null; lap_time:string|null;
  fastest_lap:string|null; tyre:string|null; tyre_laps:number|null;
  pits:number|null; in_pit:boolean;
};
type RaceSession = { kind:string; start_at:string; end_at:string; status:string };
type RaceFeed = {
  active:boolean; state?:string; session?:string; updated_at?:string;
  provider?:string; reason_code?:string; drivers?:RaceDriver[];
  total_laps?:number|null; race_finished?:boolean;
  completed?:{available:boolean; kind:string|null}|null;
  weekend?:{event:string; session:RaceSession; official_schedule_source:string}|null;
};
const textByLocale = {
  es:{live:"EN VIVO",hold:"CARRERA INTERRUMPIDA",waiting:"Carrera programada · esperando posiciones verificadas",
    unavailable:"La fuente aún no entrega la clasificación en vivo. No mostramos posiciones inventadas.",
    updated:"Actualizado",source:"Fuente",rank:"P",driver:"Piloto",gap:"Dif.",pits:"Boxes",fast:"Vuelta",
    more:"Ver los 22 pilotos",less:"Mostrar menos",watch:"Dónde ver el GP",sport:"Ver Fórmula 1",
    leader:"Líder",race:"Carrera",follows:"Las posiciones cambian automáticamente según el proveedor.",
    link:"📺 Dónde ver los partidos de hoy · Canales y plataformas por país",options:"Ver opciones ↗"},
  en:{live:"LIVE",hold:"RACE INTERRUPTED",waiting:"Race window · awaiting verified positions",
    unavailable:"The provider has not published live standings yet. No positions are fabricated.",
    updated:"Updated",source:"Source",rank:"P",driver:"Driver",gap:"Gap",pits:"Pits",fast:"Lap",
    more:"View all 22 drivers",less:"Show fewer",watch:"Where to watch",sport:"Formula 1",
    leader:"Leader",race:"Race",follows:"Positions automatically follow the provider.",
    link:"📺 Where to watch today's matches · Channels and apps by country",options:"View options ↗"},
  pt:{live:"AO VIVO",hold:"CORRIDA INTERROMPIDA",waiting:"Corrida programada · aguardando posições verificadas",
    unavailable:"A fonte ainda não disponibilizou a classificação ao vivo. Não inventamos posições.",
    updated:"Atualizado",source:"Fonte",rank:"P",driver:"Piloto",gap:"Dif.",pits:"Boxes",fast:"Volta",
    more:"Ver os 22 pilotos",less:"Mostrar menos",watch:"Onde assistir",sport:"Fórmula 1",
    leader:"Líder",race:"Corrida",follows:"As posições são atualizadas conforme a fonte.",
    link:"📺 Onde assistir aos jogos de hoje · Canais e apps por país",options:"Ver opções ↗"},
} as const;
const locale=()=>uiLocale().startsWith("pt")?"pt":uiLocale().startsWith("en")?"en":"es";
const stamp=(raw?:string)=>{
  if (!raw) return "";
  const date=new Date(raw);
  return Number.isNaN(date.getTime())?"":new Intl.DateTimeFormat(uiLocale(),{
    hour:"2-digit",minute:"2-digit",hourCycle:"h23",
    timeZone:"America/Argentina/Buenos_Aires",
  }).format(date);
};
const time=(raw?:string|null)=>raw&&raw.trim()?raw.replace(/^\+/,"+"):"—";
export function F1RaceMobileSpotlight(){
  const {result}=useApi<RaceFeed>("/api/f1/live-timing",20000);
  const [clock,setClock]=useState(()=>Date.now());
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    const timer=window.setInterval(()=>setClock(Date.now()),15000);
    return ()=>window.clearInterval(timer);
  },[]);
  const feed=result?.data;
  const session=feed?.weekend?.session;
  const starts=session?.kind==="race"?Date.parse(session.start_at):NaN;
  const ends=session?.kind==="race"?Date.parse(session.end_at):NaN;
  const insideWindow=Number.isFinite(starts)&&Number.isFinite(ends)&&
    clock>=starts&&clock<ends;
  // Verify an actual race, never promote a practice/qualifying classification.
  const sessionLabel=(feed?.session||"").trim();
  const explicitlyNotRace=/practice|quali|clasific|classific|sprint|entrenamiento/i.test(sessionLabel);
  const isRace=!explicitlyNotRace && (
    /race|grand prix|gran premio|carrera|corrida/i.test(sessionLabel) ||
    (session?.kind==="race" && insideWindow));
  const confirmed=Boolean(feed?.active && isRace && feed?.drivers?.length);
  // A historical completed GP (e.g. Austin) must never end today's Mexico GP.
  // Only the *current* event's provider-finished signal can dismiss the board.
  const finished=Boolean(feed?.race_finished);
  const visible=confirmed || (insideWindow&&!finished);
  const t=textByLocale[locale()];
  if (!visible) return <a class="watch-home-cta f1-home-regular-link" href="#/tv">
    <span>{t.link}</span><span aria-hidden="true">{t.options}</span>
  </a>;
  const valid=(feed?.drivers||[]).filter(row=>
    Number.isInteger(row.rank)&&row.rank>=1&&row.rank<=30&&
    typeof row.driver==="string"&&Boolean(row.driver.trim()))
    .sort((a,b)=>a.rank-b.rank);
  const rows=confirmed?(expanded?valid:valid.slice(0,8)):[];
  const podium=confirmed?valid.slice(0,3):[];
  const source=feed?.weekend?.official_schedule_source||"https://www.formula1.com/en/racing/2026";
  const updated=stamp(feed?.updated_at);
  const title=feed?.weekend?.event||"Fórmula 1 · Gran Premio";
  return <section class="f1-race-home panel" aria-label="Fórmula 1 carrera y posiciones" aria-live="off">
    <header class="f1-race-home-hero">
      <span class="f1-race-home-brand"><SportNavLogo slug="f1" fallback="F1"/></span>
      <div class="f1-race-home-title">
        <span class="f1-race-home-kicker">LATENTE · FORMULA 1</span>
        <h2 data-no-translate>{title}</h2>
        <p>{t.race} · {stamp(session?.start_at)} ARG</p>
      </div>
      <span class="f1-race-home-flag" aria-hidden="true">🏁</span>
    </header>
    <div class="f1-race-home-status">
      <span class={"f1-race-home-pill"+(confirmed?" f1-race-home-pill--live":"")}>
        <span class="f1-race-home-led"/>
        {confirmed?(feed?.state==="INTERRUPTED"?t.hold:t.live):t.waiting}
      </span>
      {confirmed&&updated&&<small>{t.updated}: {updated} ARG</small>}
    </div>
    {podium.length===3&&<div class="f1-race-home-podium" aria-label="Primeras tres posiciones">
      {podium.map(row=><div class="f1-race-home-podium-place" key={row.driver}>
        <b>P{row.rank}</b><F1TeamLogo name={row.team||""}/>
        <strong data-no-translate>{row.driver.split(" ").slice(-1)[0]}</strong>
        <small>{row.rank===1?t.leader:time(row.gap)}</small>
      </div>)}
    </div>}
    {confirmed?<div class="f1-race-home-table" role="table" aria-label="Posiciones actuales de carrera">
      <div class="f1-race-home-table-head" role="row">
        <span role="columnheader">{t.rank}</span>
        <span role="columnheader">{t.driver}</span>
        <span role="columnheader">{t.gap}</span>
      </div>
      {rows.map(row=><div class={"f1-race-home-row"+(row.rank<=3?" f1-race-home-row--front":"")}
        role="row" key={row.driver}>
        <strong role="cell" class="f1-race-home-rank">{row.rank}</strong>
        <div role="cell" class="f1-race-home-driver">
          <span class="f1-race-home-driver-name" data-no-translate>{row.driver} <small>#{row.number??"—"}</small></span>
          <span class="f1-race-home-team"><F1TeamLogo name={row.team||""}/>
            <span data-no-translate>{row.team||"F1"}</span></span>
          <span class="f1-race-home-metrics">
            {row.tyre&&<span>● {row.tyre}{row.tyre_laps!=null?` · ${row.tyre_laps}L`:""}</span>}
            {row.pits!=null&&<span>{t.pits}: {row.pits}</span>}
            {row.in_pit&&<span>BOX</span>}
            {(row.lap_time||row.fastest_lap)&&<span>{t.fast}: {time(row.lap_time||row.fastest_lap)}</span>}
          </span>
        </div>
        <div role="cell" class="f1-race-home-gap">
          <b>{row.rank===1?t.leader:time(row.gap)}</b>
          {row.interval&&<small>{time(row.interval)}</small>}
        </div>
      </div>)}
    </div>:<p class="f1-race-home-awaiting" role="status">{t.unavailable}</p>}
    {confirmed&&valid.length>8&&<button class="f1-race-home-more" type="button"
      aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      {expanded?t.less:t.more} ({valid.length})
    </button>}
    <p class="f1-race-home-disclaimer">{t.follows}</p>
    <footer class="f1-race-home-foot">
      <a href="#/sport/f1">{t.sport} ↗</a>
      <a href={"#/tv/f1/"+encodeURIComponent(title)+"/race"}>{t.watch} ↗</a>
      <a href={source} target="_blank" rel="noopener noreferrer">F1 ↗</a>
    </footer>
    {confirmed&&<small class="f1-race-home-source">{t.source}: {feed?.provider||"F1"}</small>}
  </section>;
}
