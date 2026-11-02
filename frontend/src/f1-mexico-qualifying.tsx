import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import { F1TeamLogo } from "./f1-media";
import { SportNavLogo } from "./sport-nav-logo";
import { uiLocale } from "./ui-locale";
import "./f1-mexico-qualifying.css";

type Row = {
  rank:number;grid_rank:number|null;driver:string;team:string;number:number|null;
  q1:string|null;q2:string|null;q3:string|null;best:string|null;
};
type MexicoQualifying = {
  event:string;available:boolean;stage:"q1"|"q2"|"q3"|null;
  final:boolean;grid_confirmed:boolean;rows:Row[];provider:string;
  updated_at:string|null;reason_code:string|null;official_url:string;stale?:boolean;
};
const official = "https://www.formula1.com/en/results/2026/races/1298/mexico/qualifying";
const labels = {
  es: {heading:"México 2026",qualifying:"Clasificación de largada",waiting:"Esperando los tiempos verificados del proveedor.",
    live:"TIEMPOS PROVISIONALES",finished:"CLASIFICACIÓN COMPLETA",pending:"CLASIFICACIÓN EN CURSO",
    missing:"El proveedor aún no publicó todos los puestos y tiempos.",
    noFeed:"No hay datos disponibles con el plan de F1 configurado.",
    source:"Fuente",updated:"Actualizado",viewAll:"Ver los 22 puestos",less:"Mostrar menos",
    provisional:"Orden de clasificación provisional. La grilla de carrera puede cambiar por sanciones.",
    complete:"Orden de clasificación final; la grilla de carrera sigue sujeta a sanciones.",
    q:"Sesión",official:"Resultados oficiales",time:"Mejor vuelta",grid:"PARRILLA PUBLICADA",gridNotice:"Parrilla publicada por el proveedor; las sanciones pueden modificarla."},
  en: {heading:"Mexico 2026",qualifying:"Qualifying & starting order",waiting:"Awaiting provider-verified timing.",
    live:"PROVISIONAL TIMES",finished:"COMPLETE QUALIFYING",pending:"QUALIFYING IN PROGRESS",
    missing:"The provider has not published every position and time yet.",
    noFeed:"Timing unavailable under the configured F1 plan.",
    source:"Source",updated:"Updated",viewAll:"Show all 22",less:"Show fewer",
    provisional:"Provisional qualifying order. Race grid may change due to penalties.",
    complete:"Final qualifying order; race grid remains subject to penalties.",
    q:"Session",official:"Official results",time:"Best lap",grid:"GRID PUBLISHED",gridNotice:"Provider-published grid; penalties may still change it."},
  pt: {heading:"México 2026",qualifying:"Classificação de largada",waiting:"Aguardando tempos verificados.",
    live:"TEMPOS PROVISÓRIOS",finished:"CLASSIFICAÇÃO COMPLETA",pending:"CLASSIFICAÇÃO EM ANDAMENTO",
    missing:"O fornecedor ainda não publicou todas as posições e tempos.",
    noFeed:"Sem dados disponíveis no plano de F1 configurado.",
    source:"Fonte",updated:"Atualizado",viewAll:"Ver os 22",less:"Mostrar menos",
    provisional:"Ordem provisória. O grid pode mudar por penalidades.",
    complete:"Ordem final da classificação; o grid pode mudar por penalidades.",
    q:"Sessão",official:"Resultados oficiais",time:"Melhor volta",grid:"GRID PUBLICADO",gridNotice:"Grid publicado pelo fornecedor; penalidades podem alterá-lo."},
};
const locale = () => uiLocale().startsWith("pt")?"pt":uiLocale().startsWith("en")?"en":"es";
const stamp = (raw:string|null) => {
  if (!raw) return null;
  const value = new Date(raw);
  return Number.isNaN(value.getTime()) ? null : value.toLocaleTimeString(uiLocale(),{
    timeZone:"America/Argentina/Buenos_Aires",hour:"2-digit",minute:"2-digit",hourCycle:"h23",
  });
};
export function F1MexicoQualifying() {
  const [expanded,setExpanded] = useState(false);
  const [clock,setClock] = useState(()=>Date.now());
  useEffect(()=>{
    const timer=window.setInterval(()=>setClock(Date.now()),15000);
    return ()=>window.clearInterval(timer);
  },[]);
  const {result,loading,error} = useApi<MexicoQualifying>("/api/f1/mexico-qualifying",45000);
  const data = result?.data;
  const t = labels[locale()];
  // This block covers the actual 2026 Mexico weekend, not a later unrelated GP.
  const now = clock;
  if (now < Date.parse("2026-10-31T20:30:00Z") ||
      now >= Date.parse("2026-11-01T20:00:00Z")) return null;
  const rows = (data?.rows||[]).filter(r=>r.rank>=1&&r.rank<=22);
  const ordered = data?.grid_confirmed?[...rows].sort((a,b)=>(a.grid_rank??99)-(b.grid_rank??99)):rows;
  const shown = expanded?ordered:ordered.slice(0,10);
  const top = ordered.slice(0,3);
  const state = data?.grid_confirmed?t.grid:data?.final?t.finished:data?.available?t.live:t.pending;
  const missing = ["plan_required","missing_key","quota_exhausted","authentication_failed"].includes(data?.reason_code||"");
  const info = data?.stale ? t.missing : data?.available?t.missing:missing?t.noFeed:t.waiting;
  return <section class="f1-mexico-qualifying panel" aria-label="F1 México 2026 clasificación" id="f1-mexico-qualifying">
    <div class="f1-mexico-hero">
      <span class="f1-mexico-logo"><SportNavLogo slug="f1" fallback="F1"/></span>
      <div class="f1-mexico-titles">
        <span class="f1-mexico-kicker">LATENTE · FORMULA 1</span>
        <h2>{t.heading}</h2>
        <p>{t.qualifying}</p>
      </div>
      <span class="f1-mexico-flag" role="img" aria-label="México">🇲🇽</span>
    </div>
    <div class="f1-mexico-state">
      <span class={data?.final?"f1-mexico-pill f1-mexico-pill--final":
        data?.available&&!data.stale?"f1-mexico-pill f1-mexico-pill--live":"f1-mexico-pill"}>
        <span class="f1-mexico-led"/>{state}{data?.stale?" · SIN ACTUALIZAR":""}
      </span>
      {data?.stage&&<span class="f1-mexico-stage">{t.q} {data.stage.toUpperCase()}</span>}
    </div>
    {top.length>=3&&<div class="f1-mexico-podium" aria-label="Tres mejores de la clasificación">
      {top.map((r,i)=><div class="f1-mexico-podium-place" key={r.driver}>
        <span class="f1-mexico-podium-rank">P{data?.grid_confirmed?(r.grid_rank??r.rank):i+1}</span>
        <F1TeamLogo name={r.team}/>
        <strong data-no-translate>{r.driver.split(" ").slice(-1)[0]}</strong>
        <small>{r.best||"—"}</small>
      </div>)}
    </div>}
    {shown.length>0?<div class="f1-mexico-list" role="table" aria-label={t.qualifying}>
      <div class="f1-mexico-list-header" role="row">
        <span role="columnheader">P</span>
        <span role="columnheader">{t.qualifying}</span>
        <span role="columnheader">{t.time}</span>
      </div>
      {shown.map(r=><div class={"f1-mexico-row"+(r.rank<=3?" f1-mexico-row--podium":"")} role="row" key={r.rank+"-"+r.driver}>
        <span role="cell" class="f1-mexico-position">{data?.grid_confirmed?(r.grid_rank??r.rank):r.rank}</span>
        <div role="cell" class="f1-mexico-driver">
          <div class="f1-mexico-driver-title"><strong data-no-translate>{r.driver}</strong><small>#{r.number??"—"}</small></div>
          <div class="f1-mexico-team"><F1TeamLogo name={r.team}/><span data-no-translate>{r.team||"F1"}</span></div>
          <div class="f1-mexico-times"><span>Q1 <b>{r.q1||"—"}</b></span><span>Q2 <b>{r.q2||"—"}</b></span><span>Q3 <b>{r.q3||"—"}</b></span></div>
        </div>
        <span role="cell" class="f1-mexico-best">{r.best||"—"}</span>
      </div>)}
    </div>:<div class="f1-mexico-awaiting" role="status"><span>🏁</span><p>{error||info}{loading?" · …":""}</p></div>}
    {rows.length>10&&<button type="button" class="f1-mexico-more" aria-expanded={expanded}
      onClick={()=>setExpanded(!expanded)}>{expanded?t.less:`${t.viewAll} (${rows.length}/22)`}</button>}
    <p class="f1-mexico-disclaimer">{data?.grid_confirmed?t.gridNotice:data?.final?t.complete:t.provisional}
      {rows.length>0&&rows.length<22&&" "+t.missing}</p>
    <div class="f1-mexico-foot">
      <span>{t.updated}: {stamp(data?.updated_at||null)||"—"} ARG</span>
      <a href={data?.official_url||official} target="_blank" rel="noopener noreferrer">{t.official} ↗</a>
    </div>
    {data?.provider&&rows.length>0&&<small class="f1-mexico-source">{t.source}: {data.provider}</small>}
  </section>;
}
