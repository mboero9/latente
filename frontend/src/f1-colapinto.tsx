import { useState } from "preact/hooks";
import { useApi } from "./api";
import { F1Portrait, F1TeamLogo } from "./f1-media";
import { ageAt, finishLabel, headToHead, lapDifference } from "./f1-colapinto-data";
import { COMPARISON_DRIVERS, DRIVER_NAMES, comparisonResult } from "./f1-colapinto-data";
import type { ComparisonDriver, AlpineDriver, AlpineRace, ColapintoData } from "./f1-colapinto-data";
import "./f1-colapinto.css";

const PHOTO="https://media.formula1.com/image/upload/c_fill,w_720/q_auto/v1740000001/common/f1/2026/alpine/fracol01/2026alpinefracol01right.webp";
const date=(value:string)=>new Date(value+"T12:00:00Z").toLocaleDateString("es-AR",{day:"2-digit",month:"short",timeZone:"America/Argentina/Buenos_Aires"});
const pilots:AlpineDriver[]=["colapinto","gasly"];

function FinishChart({races,drivers=pilots}:{races:AlpineRace[];drivers?:ComparisonDriver[]}) {
  const x=(i:number)=>40+i*292/Math.max(1,races.length-1),y=(position:number)=>20+(position-1)*5.1;
  return <svg class="colapinto-chart" viewBox="0 0 370 168" role="img" aria-labelledby="colapinto-chart-title colapinto-chart-desc">
    <title id="colapinto-chart-title">Posiciones finales: {drivers.map(d=>DRIVER_NAMES[d]).join(", ")} en los últimos {races.length} Grandes Premios</title>
    <desc id="colapinto-chart-desc">Menor posición es mejor. Los abandonos y las ausencias se muestran separados y no se conectan con la línea.</desc>
    {[1,10,20].map(p=><g key={p}><line x1="32" x2="345" y1={y(p)} y2={y(p)} class="colapinto-grid"/><text x="3" y={y(p)+4}>P{p}</text></g>)}
    {drivers.map((driver,di)=><g key={driver} class={`colapinto-series colapinto-series-${driver}`}>
      {races.slice(1).map((race,i)=>{
        const previous=comparisonResult(races[i],driver)?.position,current=comparisonResult(race,driver)?.position;
        return previous!=null&&current!=null?<line key={race.id} x1={x(i)} y1={y(previous)} x2={x(i+1)} y2={y(current)} stroke-dasharray={di?"5 3":undefined}/>:null;
      })}
      {races.map((race,i)=>{
        const result=comparisonResult(race,driver),position=result?.position;
        return position!=null?<g key={race.id}><title>{race.name}: {driver} P{position}</title>
          {di?<rect x={x(i)-3} y={y(position)-3} width="6" height="6"/>:<circle cx={x(i)} cy={y(position)} r="3.7"/>}
        </g>:<text key={race.id} x={x(i)} y={139+di*11} text-anchor="middle" class="colapinto-missing">{result?.status||"—"}</text>;
      })}
    </g>)}
    {races.map((r,i)=><text key={r.id} x={x(i)} y="165" text-anchor="middle">{r.code}</text>)}
  </svg>;
}
function LapChart({races}:{races:AlpineRace[]}) {
  const deltas=races.map(lapDifference),scale=Math.max(.2,...deltas.map(x=>Math.abs(x??0)));
  return <svg class="colapinto-chart colapinto-laps-chart" viewBox={`0 0 370 ${28+races.length*19}`} role="img" aria-labelledby="colapinto-laps-title colapinto-laps-desc">
    <title id="colapinto-laps-title">Diferencia de vueltas rápidas por Gran Premio</title>
    <desc id="colapinto-laps-desc">Tiempo de Colapinto menos tiempo de Gasly, en segundos. Negativo favorece a Colapinto; positivo a Gasly. Sin datos se muestra un guion.</desc>
    <text x="62" y="12">← Colapinto más rápido</text><text x="205" y="12">Gasly más rápido →</text>
    <line x1="187" x2="187" y1="20" y2={23+races.length*19} class="colapinto-zero"/>
    {races.map((race,i)=>{
      const d=deltas[i],width=Math.abs(d??0)*108/scale,y=24+i*19;
      return <g key={race.id}><text x="3" y={y+11}>{race.code}</text>
        {d!==null&&<rect x={d<0?187-width:187} y={y} width={Math.max(width,1)} height="12" rx="3" class={d<=0?"colapinto-lap-col":"colapinto-lap-gas"}/>}
        <text x="367" y={y+11} text-anchor="end">{d===null?"—":`${d>0?"+":""}${d.toFixed(3)} s`}</text>
        <title>{race.name}: {d===null?"vuelta rápida no disponible para ambos pilotos":`${d.toFixed(3)} segundos`}</title>
      </g>;
    })}
  </svg>;
}
function RaceDetails({race}:{race:AlpineRace}) {
  return <div class="colapinto-race-detail" aria-live="polite">
    <div class="colapinto-detail-heading"><strong>{race.name}</strong><span>{date(race.date)}</span></div>
    <div class="colapinto-driver-results">{pilots.map(driver=>{
      const result=race[driver];
      return <div key={driver} class={`colapinto-driver-result colapinto-result-${driver}`}>
        <h4>{driver==="colapinto"?"43 · Colapinto":"10 · Gasly"}</h4>
        <strong class="colapinto-finish">{finishLabel(result)}</strong>
        <dl><div><dt>Tiempo / diferencia</dt><dd>{result?.time||"—"}</dd></div>
          <div><dt>Vueltas</dt><dd>{result?.laps??"—"}</dd></div>
          <div><dt>Mejor vuelta</dt><dd>{result?.fastest_lap||"—"}</dd></div></dl>
      </div>;
    })}</div>
    <p class="colapinto-note">La diferencia de carrera es respecto al ganador; “+1 lap” significa una vuelta de diferencia.</p>
    <div class="colapinto-source-links"><a href={race.source} target="_blank" rel="noopener noreferrer">Resultado oficial ↗</a>
      {race.fastest_laps_source&&<a href={race.fastest_laps_source} target="_blank" rel="noopener noreferrer">Tiempos oficiales ↗</a>}</div>
  </div>;
}

export function ColapintoPanel({complete=false}:{complete?:boolean}) {
  const {result,loading,error,retry}=useApi<ColapintoData>("/data/colapinto.json",300000);
  const [selected,setSelected]=useState<string|null>(null),[all,setAll]=useState(false);
  const [drivers,setDrivers]=useState<ComparisonDriver[]>(["colapinto","gasly"]);
  const data=result?.data?.version===1?result.data:null;
  const races=data?.races||[],recent=complete?races:races.slice(-10),latest=races.at(-1);
  const chosen=races.find(r=>r.id===selected)||latest;
  const duel=headToHead(recent),finished=races.filter(r=>r.colapinto.position!==null);
  const best=finished.length?Math.min(...finished.map(r=>r.colapinto.position!)):null;
  const stale=data?Date.now()-Date.parse(data.updated_at)>3*86400000:false;
  return <section id={complete?"f1-comparison":"colapinto-home"} class={`colapinto-panel panel${complete?" colapinto-complete":""}`} aria-labelledby="colapinto-heading">
    <header class="colapinto-hero">
      <div class="colapinto-hero-top"><span class="colapinto-kicker">ARGENTINA EN FÓRMULA 1</span>
        <a href="https://www.alpinef1.com/drivers/franco-colapinto" target="_blank" rel="noopener noreferrer" class="colapinto-team" aria-label="Franco Colapinto en el sitio oficial de Alpine"><F1TeamLogo name="Alpine"/></a></div>
      <div class="colapinto-identity"><F1Portrait name="Franco Colapinto" photo={PHOTO}/>
        <div class="colapinto-identity-copy"><span class="colapinto-number-badge"><strong>43</strong><F1TeamLogo name="Alpine"/></span><h2 id="colapinto-heading">{complete?"Comparación completa F1":<>Franco<br/>Colapinto</>}</h2><span class="colapinto-origin">Pilar, Argentina · {ageAt("2003-05-27")} años</span></div></div>
    </header>
    <div class="colapinto-body">
      <dl class="colapinto-bio"><div><dt>Nacimiento</dt><dd>27 mayo 2003</dd></div><div><dt>Altura</dt><dd>1,74 m</dd></div>
        <div><dt>Debut en F1</dt><dd>Monza · 2024</dd></div><div><dt>Compañero</dt><dd>Pierre Gasly · #10</dd></div></dl>
      {data?<>
        <div class="colapinto-section-heading"><h3>Temporada {data.season}</h3><span>P{data.standings.colapinto.position} en el Mundial</span></div>
        <div class="colapinto-stats">
          <div><strong>{races.filter(r=>r.colapinto.status!=="DNS").length}</strong><span>Grandes Premios</span></div>
          <div><strong>{data.standings.colapinto.points}</strong><span>Puntos totales</span></div>
          <div><strong>{best===null?"—":`P${best}`}</strong><span>Mejor llegada</span></div>
          <div><strong>{finished.filter(r=>r.colapinto.position!<=10).length}</strong><span>Top 10 en GP</span></div>
        </div>
        <div class="colapinto-section-heading colapinto-compare-heading"><h3>{complete?"Comparar pilotos · todos los GP":"Colapinto vs. Gasly"}</h3><span>{complete?`${recent.length} GP de la temporada`:`Últimos ${recent.length} GP`}</span></div>
        {!complete&&<a class="colapinto-comparison-link" href="#/sport/f1/estadisticas">Ver comparación completa en F1 <span aria-hidden="true">↗</span></a>}
        {complete&&<fieldset class="colapinto-driver-options"><legend>Seleccioná los pilotos para comparar</legend>
          {COMPARISON_DRIVERS.map(driver=><label key={driver} class={`colapinto-option colapinto-option-${driver}`}><input type="checkbox" checked={drivers.includes(driver)} onChange={()=>setDrivers(previous=>previous.includes(driver)?previous.filter(d=>d!==driver):[...previous,driver])}/><span>{DRIVER_NAMES[driver]}</span></label>)}
        </fieldset>}
        {!complete&&<div class="colapinto-legend"><span><i class="colapinto-key-col"/>Colapinto</span><span><i class="colapinto-key-gas"/>Gasly</span></div>}
        <div class="colapinto-duel"><span><b>{data.standings.colapinto.points} — {data.standings.gasly.points}</b> puntos de temporada</span>
          <span><b>{duel.colapinto} — {duel.gasly}</b> cara a cara · {duel.compared} llegadas comparables</span></div>
        <h4 class="colapinto-chart-heading">Posición de llegada <span>↑ más arriba, mejor</span></h4>
        {(!complete||drivers.length>0)?<div class="colapinto-chart-scroll"><div style={complete?{minWidth:`${Math.max(370,recent.length*36)}px`}:undefined}><FinishChart races={recent} drivers={complete?drivers:pilots}/></div></div>:<p role="status">Seleccioná al menos un piloto para ver el gráfico.</p>}
        <p class="colapinto-note">El cara a cara compara solo GP de esta muestra con posición final de ambos. DNF: abandono · DNS: no largó · NC: sin clasificar.</p>
        {(!complete||(drivers.includes("colapinto")&&drivers.includes("gasly")))&&<>
        <h4 class="colapinto-chart-heading">Vueltas rápidas <span>COL − GAS · segundos</span></h4>
        <LapChart races={recent}/>
        <p class="colapinto-note">Mejor vuelta individual en cada GP. Neumáticos, clima y momento de la vuelta pueden variar; no representa el ritmo promedio de carrera.</p></>}
        {!complete&&<>
        <label class="colapinto-race-picker">Ver carrera
          <select value={chosen?.id} onChange={e=>setSelected(e.currentTarget.value)} aria-label="Elegir Gran Premio para comparar tiempos">
            {[...recent].reverse().map(r=><option value={r.id} key={r.id}>{r.name} · {date(r.date)}</option>)}
          </select>
        </label>
        {chosen&&<RaceDetails race={chosen}/>}</>}
        {complete&&<CompleteResults races={races} drivers={drivers}/>}
        {!complete&&<details class="colapinto-season" open={all} onToggle={e=>setAll(e.currentTarget.open)}>
          <summary>Ver las {races.length} carreras de la temporada</summary>
          <div class="colapinto-table-wrap"><table><caption>Resultados finales de Grandes Premios {data.season}</caption>
            <thead><tr><th scope="col">GP</th><th scope="col">Fecha</th><th scope="col">COL</th><th scope="col">GAS</th></tr></thead>
            <tbody>{[...races].reverse().map(r=><tr key={r.id}><th scope="row"><a href={r.source} target="_blank" rel="noopener noreferrer">{r.name} ↗</a></th><td>{date(r.date)}</td>
              <td>{finishLabel(r.colapinto)}</td><td>{finishLabel(r.gasly)}</td></tr>)}</tbody>
          </table></div>
        </details>}
        <p class="colapinto-updated">Datos hasta el GP del {date(data.through)} {data.season}. Verificados {new Date(data.updated_at).toLocaleDateString("es-AR",{timeZone:"America/Argentina/Buenos_Aires"})}.</p>
        {(stale||error)&&<p class="colapinto-note" role="status">Mostramos la última información verificada; la actualización más reciente todavía no está disponible.</p>}
        <div class="colapinto-source-links"><a href={data.season_sources.colapinto} target="_blank" rel="noopener noreferrer">Carreras de Colapinto ↗</a>
          <a href={data.standings_source} target="_blank" rel="noopener noreferrer">Mundial F1 ↗</a></div>
        <p class="colapinto-note">Fuente: Formula 1. Los puntos del Mundial incluyen sprints; los gráficos muestran solo Grandes Premios. Los guiones indican datos no disponibles.</p>
      </>:<div class="colapinto-loading" role="status">{loading?"Cargando carreras y tiempos…":"No pudimos cargar los resultados."}{!loading&&<button type="button" onClick={retry}>Reintentar</button>}</div>}
      <a class="colapinto-footer-link" href="#/sport/f1">Toda la Fórmula 1 en Latente <span aria-hidden="true">↗</span></a>
    </div>
  </section>;
}

function CompleteResults({races,drivers}:{races:AlpineRace[];drivers:ComparisonDriver[]}) {
  if(!drivers.length)return null;
  return <div class="colapinto-full-results">
    <h3>Tiempos y resultados · todos los Grandes Premios</h3>
    <p class="colapinto-note">Elegí los pilotos de arriba. La tabla incluye llegada, tiempo de carrera y mejor vuelta; deslizá hacia los lados en celular.</p>
    <div class="colapinto-table-wrap" role="region" tabIndex={0} aria-label="Comparación de tiempos por Gran Premio">
      <table><caption>Temporada completa · resultados y vueltas rápidas oficiales</caption>
        <thead><tr><th scope="col">Gran Premio</th>{drivers.map(driver=><th scope="col" key={driver}>{DRIVER_NAMES[driver]}</th>)}</tr></thead>
        <tbody>{[...races].reverse().map(race=><tr key={race.id}><th scope="row"><a href={race.source} target="_blank" rel="noopener noreferrer">{race.name} ↗</a><small>{date(race.date)}</small></th>
          {drivers.map(driver=>{const r=comparisonResult(race,driver);return <td key={driver}><strong>{finishLabel(r)}</strong><span>{r?.time||"—"}</span><small>V. rápida: {r?.fastest_lap||"—"}</small></td>;})}</tr>)}</tbody>
      </table>
    </div>
    <p class="colapinto-note">Los tiempos de carrera son respecto del ganador. “—” indica un dato no disponible; un abandono no se toma como posición de llegada.</p>
  </div>;
}
