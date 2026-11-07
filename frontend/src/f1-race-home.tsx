import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import { activityPhase, freshActivitySnapshot } from "./activity-lifecycle";
import { saoPauloMobileSession } from "./f1-mobile-weekend";
import { SAO_PAULO_QUALY, SAO_PAULO_GRID, SAO_PAULO_QUALY_PUBLISHED_AT,
  SAO_PAULO_QUALY_SOURCE, SAO_PAULO_GRID_SOURCE } from "./f1-sao-paulo-2026";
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
    leader:"Líder",race:"Carrera",qualifying:"Clasificación · Qualy",qualyLive:"QUALY EN VIVO",qualyWaiting:"Qualy programada · esperando tiempos verificados",qualyFinal:"Qualy finalizada · resultados oficiales",
    gridStatus:"Grilla provisional · sanciones aplicadas",gridHeading:"Grilla de salida",
    qualyInfo:"Resultados por ronda (Q1/Q2/Q3). Las sanciones modifican la grilla de mañana.",
    gridInfo:"Grilla provisional de largada, distinta del orden de clasificación. Sujeta a cambios oficiales.",
    follows:"Las posiciones cambian automáticamente según el proveedor.",
    link:"📺 Dónde ver los partidos de hoy · Canales y plataformas por país",options:"Ver opciones ↗"},
  en:{live:"LIVE",hold:"RACE INTERRUPTED",waiting:"Race window · awaiting verified positions",
    unavailable:"The provider has not published live standings yet. No positions are fabricated.",
    updated:"Updated",source:"Source",rank:"P",driver:"Driver",gap:"Gap",pits:"Pits",fast:"Lap",
    more:"View all 22 drivers",less:"Show fewer",watch:"Where to watch",sport:"Formula 1",
    leader:"Leader",race:"Race",qualifying:"Qualifying",qualyLive:"LIVE QUALIFYING",qualyWaiting:"Qualifying scheduled · awaiting verified timing",qualyFinal:"Qualifying complete · official results",
    gridStatus:"Provisional grid · penalties applied",gridHeading:"Starting grid",
    qualyInfo:"Session-by-session results (Q1/Q2/Q3). Grid penalties change tomorrow's order.",
    gridInfo:"Provisional starting grid, not the qualifying order. Subject to official changes.",
    follows:"Positions automatically follow the provider.",
    link:"📺 Where to watch today's matches · Channels and apps by country",options:"View options ↗"},
  pt:{live:"AO VIVO",hold:"CORRIDA INTERROMPIDA",waiting:"Corrida programada · aguardando posições verificadas",
    unavailable:"A fonte ainda não disponibilizou a classificação ao vivo. Não inventamos posições.",
    updated:"Atualizado",source:"Fonte",rank:"P",driver:"Piloto",gap:"Dif.",pits:"Boxes",fast:"Volta",
    more:"Ver os 22 pilotos",less:"Mostrar menos",watch:"Onde assistir",sport:"Fórmula 1",
    leader:"Líder",race:"Corrida",qualifying:"Classificação",qualyLive:"CLASSIFICAÇÃO AO VIVO",qualyWaiting:"Classificação programada · aguardando tempos verificados",qualyFinal:"Classificação encerrada · resultados oficiais",
    gridStatus:"Grid provisório · punições aplicadas",gridHeading:"Grid de largada",
    qualyInfo:"Resultados por sessão (Q1/Q2/Q3). Punições alteram a ordem de largada de amanhã.",
    gridInfo:"Grid de largada provisório, diferente da classificação. Sujeito a alterações oficiais.",
    follows:"As posições são atualizadas conforme a fonte.",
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
  // Race promotion follows the current scheduled session, never a stale
  // provider LIVE flag from a previous GP. The clock updates without deploys.
  const saoPauloContext=/s[aã]o paulo|brazil|brasil/i.test(feed?.weekend?.event||"");
  const finished=Boolean(feed?.race_finished);
  const featured=saoPauloMobileSession(clock,finished && saoPauloContext);
  const insideWindow=session?.kind==="race" &&
    activityPhase(session,clock,finished)==="active";
  const qualifying=featured?.kind==="qualifying";
  const sessionLabel=(feed?.session||"").trim();
  const explicitlyNotRace=/practice|quali|clasific|classific|sprint|entrenamiento/i.test(sessionLabel);
  const isRace=!explicitlyNotRace && (/race|grand prix|gran premio|carrera|corrida/i.test(sessionLabel) ||
    session?.kind==="race");
  const isQualy=/quali|clasific|classific/i.test(sessionLabel);
  const providerMatches=featured ? saoPauloContext && (qualifying ? isQualy : isRace) : isRace;
  const confirmed=Boolean((featured||insideWindow) && feed?.active && providerMatches &&
    freshActivitySnapshot(feed?.updated_at,clock) && feed?.drivers?.length);
  const visible=Boolean(featured||insideWindow);
  // Qualy cerrada: mostrar la clasificación publicada y no un LIVE obsoleto.
  // El domingo, hasta la largada, mostrar grilla provisional con sanciones.
  const finishedQualy=featured?.kind==="qualifying" && clock>=SAO_PAULO_QUALY_PUBLISHED_AT;
  const gridPreview=featured?.kind==="race" && clock<Date.parse(featured.start_at);
  const showStatic=Boolean(finishedQualy||gridPreview);
  const verifiedLive=confirmed && !showStatic;
  const t=textByLocale[locale()];
  if (!visible) return null;
  const staticRows:RaceDriver[]=(gridPreview?SAO_PAULO_GRID:SAO_PAULO_QUALY).map(row=>({
    ...row,number:null,gap:null,interval:null,fastest_lap:null,
    tyre:null,tyre_laps:null,pits:null,in_pit:false,
  }));
  const valid=(showStatic?staticRows:(feed?.drivers||[])).filter(row=>
    Number.isInteger(row.rank)&&row.rank>=1&&row.rank<=30&&
    typeof row.driver==="string"&&Boolean(row.driver.trim()))
    .sort((a,b)=>a.rank-b.rank);
  const rows=(verifiedLive||showStatic)?(expanded?valid:valid.slice(0,8)):[];
  const podium=(verifiedLive||showStatic)?valid.slice(0,3):[];
  const source=showStatic?(gridPreview?SAO_PAULO_GRID_SOURCE:SAO_PAULO_QUALY_SOURCE):
    featured?.source||feed?.weekend?.official_schedule_source||"https://www.formula1.com/en/racing/2026";
  const updated=stamp(feed?.updated_at);
  const title=featured?.event||feed?.weekend?.event||"Fórmula 1 · Gran Premio";
  const startAt=featured?.start_at||session?.start_at;
  const mode=qualifying?"qualifying":"race";
  return <section class="f1-race-home panel" aria-label="Fórmula 1 carrera y posiciones" aria-live="off">
    <header class="f1-race-home-hero">
      <span class="f1-race-home-brand"><SportNavLogo slug="f1" fallback="F1"/></span>
      <div class="f1-race-home-title">
        <span class="f1-race-home-kicker">LATENTE · FORMULA 1</span>
        <h2 data-no-translate>{title}</h2>
        <p>{gridPreview?t.gridHeading:qualifying?t.qualifying:t.race} · {stamp(startAt)} ARG</p>
      </div>
      <span class="f1-race-home-flag" aria-hidden="true">{qualifying?"⏱":"🏁"}</span>
    </header>
    <div class="f1-race-home-status">
      <span class={"f1-race-home-pill"+(verifiedLive?" f1-race-home-pill--live":"")}>
        <span class="f1-race-home-led"/>
        {showStatic?(gridPreview?t.gridStatus:t.qualyFinal):
          verifiedLive?(feed?.state==="INTERRUPTED"?t.hold:qualifying?t.qualyLive:t.live):
          qualifying?t.qualyWaiting:t.waiting}
      </span>
      {verifiedLive&&updated&&<small>{t.updated}: {updated} ARG</small>}
    </div>
    {podium.length===3&&<div class="f1-race-home-podium" aria-label="Primeras tres posiciones">
      {podium.map(row=><div class="f1-race-home-podium-place" key={row.driver}>
        <b>P{row.rank}</b><F1TeamLogo name={row.team||""}/>
        <strong data-no-translate>{row.driver.split(" ").slice(-1)[0]}</strong>
        <small>{row.rank===1?(qualifying||gridPreview?"Pole":t.leader):
          gridPreview?"Largada":time(qualifying?row.lap_time||row.fastest_lap:row.gap)}</small>
      </div>)}
    </div>}
    {(verifiedLive||showStatic)?<div class="f1-race-home-table" role="table"
      aria-label={gridPreview?"Grilla provisional de largada":qualifying?"Posiciones de clasificación":"Posiciones actuales de carrera"}>
      <div class="f1-race-home-table-head" role="row">
        <span role="columnheader">{t.rank}</span>
        <span role="columnheader">{t.driver}</span>
        <span role="columnheader">{gridPreview?"Qualy":qualifying?t.fast:t.gap}</span>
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
          <b>{gridPreview?"Q"+(SAO_PAULO_QUALY.find(q=>q.driver===row.driver)?.rank??"—"):
            qualifying?time(row.lap_time||row.fastest_lap):row.rank===1?t.leader:time(row.gap)}</b>
          {!qualifying&&!gridPreview&&row.interval&&<small>{time(row.interval)}</small>}
        </div>
      </div>)}
    </div>:<p class="f1-race-home-awaiting" role="status">{t.unavailable}</p>}
    {(verifiedLive||showStatic)&&valid.length>8&&<button class="f1-race-home-more" type="button"
      aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      {expanded?t.less:t.more} ({valid.length})
    </button>}
    <p class="f1-race-home-disclaimer">{showStatic?(gridPreview?t.gridInfo:t.qualyInfo):t.follows}</p>
    <footer class="f1-race-home-foot">
      <a href="#/sport/f1">{t.sport} ↗</a>
      <a href={"#/tv/f1/"+encodeURIComponent(title)+"/"+mode}>{t.watch} ↗</a>
      <a href={source} target="_blank" rel="noopener noreferrer">F1 ↗</a>
    </footer>
    {(verifiedLive||showStatic)&&<small class="f1-race-home-source">
      {t.source}: {showStatic?(gridPreview?"Motorsport.com":"Formula1.com"):(feed?.provider||"F1")}
    </small>}
  </section>;
}
