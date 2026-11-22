import { useState } from "preact/hooks";
import { F1TeamLogo } from "./f1-media";
import { selectRaceFinish, resultTime } from "./f1-race-finish-model";
import type { FinishRow, RaceFinish } from "./f1-race-finish-model";
import "./f1-race-finish.css";

const portraits:Record<string,string>={
  "Max Verstappen":"max-verstappen", "Lando Norris":"lando-norris",
  "Oscar Piastri":"oscar-piastri", "Franco Colapinto":"franco-colapinto",
};
function FinishPhoto({driver}:{driver:FinishRow}) {
  const [failed,setFailed]=useState(false);
  const photo=portraits[driver.driver]?`/images/f1/results-2026/${portraits[driver.driver]}.webp`:driver.photo;
  return <div class="f1-finish-photo">{photo&&!failed
    ? <img src={photo} alt={`Foto de ${driver.driver}`} width="720" height="2069" decoding="async" onError={()=>setFailed(true)}/>
    : <span>{driver.driver.split(/\s+/).map(x=>x[0]).join("")}</span>}</div>;
}
export function F1RaceFinish({season,reference}:{season:number;reference?:RaceFinish|null}) {
  const [expanded,setExpanded]=useState(false);
  const race=selectRaceFinish(season,reference);
  if(!race) return null;
  const podium=race.results.filter(row=>row.position<=3).sort((a,b)=>a.position-b.position);
  const franco=race.results.find(row=>/colapinto/i.test(row.driver));
  const date=new Intl.DateTimeFormat("es-AR",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(race.date));
  const source=race.source||"https://www.formula1.com/en/results/"+season+"/races";
  return <section class="f1-finish" aria-labelledby="f1-finish-title" data-no-translate>
    <header class="f1-finish-header">
      <div><span class="f1-finish-eyebrow">BANDERA A CUADROS · {date}</span>
        <h2 id="f1-finish-title">{race.name}</h2><p>{race.circuit}</p></div>
      <span class="f1-finish-status">CARRERA FINALIZADA</span>
    </header>
    <div class="f1-finish-podium" aria-label="Los tres primeros de la carrera">{podium.map(row=>
      <article class={`f1-finish-driver f1-finish-driver--${row.position}`} key={row.driver}
        style={{"--driver-colour":/mclaren/i.test(row.team)?"#f68b36":/red bull/i.test(row.team)?"#6797ed":"#62d4c1"}}>
        <div class="f1-finish-position"><strong>{row.position}</strong><span>{row.position===1?"GANADOR":"PODIO"}</span></div>
        <FinishPhoto driver={row}/>
        <div class="f1-finish-identity"><small>{row.driver.split(" ").slice(0,-1).join(" ")}</small>
          <h3>{row.driver.split(" ").slice(-1)}</h3>
          <span class="f1-finish-team"><F1TeamLogo name={row.team}/>{row.team}</span>
          <strong class="f1-finish-time">{resultTime(row)}</strong>
          <span class="f1-finish-time-label">{row.position===1?(row.time?"Tiempo total":"Tiempo total pendiente de publicación"):"Diferencia con el ganador"}</span>
          {row.points!=null&&<span class="f1-finish-points">{row.points} PTS</span>}
        </div>
      </article>)}</div>
    {franco&&<article class="f1-finish-colapinto" aria-label="Resultado y tiempos de Franco Colapinto">
      <FinishPhoto driver={franco}/>
      <div class="f1-finish-franco-name"><span class="f1-finish-eyebrow">ARGENTINA · #{43}</span>
        <h3>Franco <strong>Colapinto</strong></h3><span class="f1-finish-team"><F1TeamLogo name={franco.team}/>{franco.team}</span></div>
      <dl class="f1-finish-franco-stats"><div><dt>POSICIÓN</dt><dd>P{franco.position}</dd></div>
        <div><dt>DIF. GANADOR</dt><dd>{resultTime(franco)}</dd></div>
        {franco.points!=null&&<div><dt>PUNTOS</dt><dd>+{franco.points}</dd></div>}
        {franco.laps!=null&&<div><dt>VUELTAS</dt><dd>{franco.laps}</dd></div>}</dl>
    </article>}
    <div class="f1-finish-bottom"><p>{race.provisional?"Clasificación provisional · sujeta a confirmación oficial.":"Resultados publicados de la carrera."} Diferencias respecto del ganador.</p>
      <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?"Ocultar clasificación":"Ver clasificación y tiempos"}</button></div>
    {expanded&&<div class="f1-finish-results" role="region" aria-label="Clasificación de la carrera" tabIndex={0}>
      <table><thead><tr><th scope="col">P</th><th scope="col">Piloto</th><th scope="col">Tiempo / diferencia</th></tr></thead>
        <tbody>{race.results.map(row=><tr class={/colapinto/i.test(row.driver)?"f1-finish-row-franco":undefined} key={row.position}>
          <td>{row.position}</td><th scope="row">{row.driver}<small>{row.team}</small></th><td>{resultTime(row)}</td>
        </tr>)}</tbody></table>
      <p>{race.results.length} resultados publicados en esta placa.</p>
    </div>}
    <footer class="f1-finish-footer"><span>LATENTE · latente.ar</span><a href={source} target="_blank" rel="noopener noreferrer">Fuente de resultados</a>
      {race.timingSource&&race.timingSource!==source&&<a href={race.timingSource} target="_blank" rel="noopener noreferrer">Tiempos publicados</a>}
      <a href={/las vegas/i.test(race.name)?"https://www.formula1.com/en/results/2026/races/1300/las-vegas/race-result":`https://www.formula1.com/en/results/${season}/races`} target="_blank" rel="noopener noreferrer">Clasificación oficial F1</a></footer>
  </section>;
}
