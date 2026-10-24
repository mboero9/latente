import { useState } from "preact/hooks";
import { useApi } from "./api";
import { F1TeamLogo } from "./f1-media";
import { uiLocale } from "./ui-locale";
import "./f1-live-timing.css";

type F1LiveDriver = {
  rank:number;number:number|null;driver:string;team:string|null;
  tyre:string|null;tyre_laps:number|null;pits:number|null;in_pit:boolean;
  gap:string|null;interval:string|null;lap_time:string|null;fastest_lap:string|null;
};
type F1LiveResponse = {
  active:boolean; configured:boolean; session?:string;state?:string;
  drivers:F1LiveDriver[];total_laps?:number|null;
  updated_at?:string;provider?:string;
};
const lang=()=>uiLocale().startsWith("pt")?"pt":uiLocale().startsWith("en")?"en":"es";
const content={
  es:{live:"EN VIVO",interrupted:"INTERRUMPIDA",position:"Posiciones",
    driver:"Piloto",tyre:"Neum.",pits:"Boxes",gap:"Diferencia",
    lap:"Vuelta",last:"Últ.",fast:"Mejor",full:"Ver todos",less:"Ver menos",
    official:"Clasificación actualizada según cobertura del proveedor; no incluye velocidad ni DRS sin datos verificados.",
    pit:"EN BOXES",source:"Fuente",time:"Consulta"},
  en:{live:"LIVE",interrupted:"INTERRUPTED",position:"Running order",
    driver:"Driver",tyre:"Tyre",pits:"Pits",gap:"Gap",
    lap:"Lap",last:"Last",fast:"Best",full:"Show all",less:"Show less",
    official:"Timing depends on provider coverage; speed and DRS are omitted without verified data.",
    pit:"IN PIT",source:"Source",time:"Fetched"},
  pt:{live:"AO VIVO",interrupted:"INTERROMPIDA",position:"Posições",
    driver:"Piloto",tyre:"Pneu",pits:"Boxes",gap:"Diferença",
    lap:"Volta",last:"Últ.",fast:"Melhor",full:"Ver todos",less:"Ver menos",
    official:"Os dados dependem da cobertura; velocidade e DRS não são exibidos sem confirmação.",
    pit:"NOS BOXES",source:"Fonte",time:"Consulta"},
};
const abbrev=(name:string)=>name.trim().split(/\s+/).slice(-1)[0]||name;
const tyreNames:Record<string,string>={SOFT:"S",MEDIUM:"M",HARD:"H",INTERMEDIATE:"I",WET:"W"};
const formatTime=(value:string|null)=>value||"—";

/** Shown strictly while a source confirms an active F1 session. */
export function F1LiveTiming({compact=true}:{compact?:boolean}){
  const {result}=useApi<F1LiveResponse>("/api/f1/live-timing",20000);
  const [all,setAll]=useState(false);
  const data=result?.data;
  if(!data?.active || !data.drivers?.length) return null;
  const t=content[lang()];
  const rows=(all?data.drivers:data.drivers.slice(0,compact?8:22));
  const canExpand=compact&&data.drivers.length>8;
  const fetched=data.updated_at?new Date(data.updated_at):null;
  const fetchedLabel=fetched&&!Number.isNaN(fetched.getTime())
    ? fetched.toLocaleTimeString(uiLocale(),{hour:"2-digit",minute:"2-digit",timeZone:"America/Argentina/Buenos_Aires"})
    : null;
  return <section class="f1-live-mini panel" aria-label="F1 live timing">
    <div class="f1-live-mini-head">
      <div><span class="f1-live-mini-status">● {data.state==="INTERRUPTED"?t.interrupted:t.live}</span>
        <h2>🏎 {t.position} · F1</h2>
        <small data-no-translate>{data.session}</small>
      </div>
      <a href="#/sport/f1" aria-label="Abrir Fórmula 1">↗</a>
    </div>
    <div class="f1-live-mini-table" role="region" aria-label={t.position}>
      <div class="f1-live-mini-labels" aria-hidden="true">
        <span>#</span><span>{t.driver}</span><span>{t.tyre}</span><span>{t.pits}</span><span>{t.gap}</span>
      </div>
      {rows.map(driver=><div class="f1-live-mini-row" key={driver.rank+"-"+driver.driver}>
        <strong class="f1-live-mini-rank">{driver.rank}</strong>
        <div class="f1-live-mini-pilot">
          <div><span class="f1-live-mini-number">#{driver.number??"—"}</span>
            <strong data-no-translate>{abbrev(driver.driver)}</strong></div>
          <small><F1TeamLogo name={driver.team||""}/><span data-no-translate>{driver.team||"F1"}</span></small>
          {(driver.lap_time||driver.fastest_lap)&&<span class="f1-live-mini-laps">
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
        <div class="f1-live-mini-gap"><b>{driver.rank===1?"LÍDER":formatTime(driver.gap)}</b>
          {driver.interval&&<small>{driver.interval}</small>}</div>
      </div>)}
    </div>
    {canExpand&&<button class="f1-live-mini-toggle" type="button" aria-expanded={all}
      onClick={()=>setAll(!all)}>{all?t.less:t.full} ({data.drivers.length})</button>}
    <small class="f1-live-mini-foot">{t.official}</small>
    <small class="f1-live-mini-foot">{t.source}: {data.provider||"F1"}
      {fetchedLabel&&` · ${t.time} ${fetchedLabel} ARG`}</small>
  </section>;
}
