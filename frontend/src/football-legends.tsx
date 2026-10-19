import { useState } from "preact/hooks";
import { HistoricFlag } from "./historic-flags";
import {
 LEGENDS,LEGEND_SOURCES,LEGEND_SNAPSHOT,
 goalContributions,goalContributionsPerGame,
 type Legend,
} from "./football-legends-data";

/** Existing, Wikimedia-sourced portraits only. Links to licensing details
 * remain visible even if Wikimedia blocks hotlinking; fallback initials.
 */
function LegendPortrait({player,large=false}:{player:Legend;large?:boolean}) {
 const [failed,setFailed]=useState(false);
 return <span class={large?"legends-portrait legends-portrait-large":"legends-portrait"}
  title={player.portraitCredit}>
  {!failed?<img loading="lazy" decoding="async" referrerPolicy="no-referrer"
    src={`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(player.portraitFile)}`}
    alt={`Retrato de ${player.name}`} onError={()=>setFailed(true)}/>:
    <span class="legends-portrait-fallback" aria-label={`Foto no disponible: ${player.name}`}>
      {player.shortName.split(" ").map(s=>s[0]).join("").slice(0,2)}
    </span>}
 </span>;
}
const integer=(n:number|null|undefined)=>n===null||n===undefined?"—":new Intl.NumberFormat("es-AR").format(n);
const decimal=(n:number|null)=>n===null?"—":new Intl.NumberFormat("es-AR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);

function LegendHeader({player,large=false}:{player:Legend;large?:boolean}){
 return <div class="legend-face">
  <LegendPortrait player={player} large={large}/>
  <div class="legend-face-copy"><strong>{player.name}</strong>
   <span><HistoricFlag country={player.country} compact/>{player.country}</span>
   {large&&<small>{player.era}</small>}
  </div>
 </div>;
}
const TableMetric=({name,value,help}:{name:string;value:(p:Legend)=>string;help?:string})=>
 <tr><th scope="row" title={help||name}>{name}
   {help&&<small class="legend-metric-help">{help}</small>}
  </th>{LEGENDS.map(p=><td key={p.id} class="legend-metric-value">{value(p)}</td>)}
 </tr>;
const labels={
 "Messi":"Lionel Messi", "Maradona":"Diego Maradona",
 "C. Ronaldo":"Cristiano Ronaldo", "Pelé":"Pelé",
};
function LegendsSummary({compact}:{compact:boolean}) {
 return <section id="leyendas-historicas" class={compact?"legends-compare legends-compact":"legends-compare legends-full"}
   aria-label="Comparación histórica de Messi, Maradona, Cristiano Ronaldo y Pelé">
  <div class="legends-heading">
   <div><span class="eyebrow">ESPECIALES · HISTÓRICOS DEL FÚTBOL</span>
    <h2>⚽ Cuatro leyendas frente a frente</h2>
    <p>Messi · Maradona · Cristiano Ronaldo · Pelé</p></div>
   {compact&&<a href="#/legends" class="legends-full-link">
    Ver comparación completa <span aria-hidden="true">↗</span></a>}
  </div>
  <div class="legends-people">
   {LEGENDS.map(p=><article key={p.id} class="legends-person">
      <LegendHeader player={p} large={!compact}/>
      <div class="legends-person-results">
       <span><strong>{integer(p.goals)}</strong><small>Goles*</small></span>
       <span><strong>{integer(p.worlds)}</strong><small>Mundiales</small></span>
      </div>
      {!compact&&<div class="legends-person-sub">
       {p.active?"Carrera en curso · cifras a octubre 2026":"Carrera finalizada"}
      </div>}
    </article>)}
  </div>
  {compact&&<div class="legends-short-description">
   <span>🏆 Pelé: 3 Mundiales</span>
   <span>🏅 Messi: 8 Balones de Oro</span>
   <span>⚽ Cristiano: 5 Champions</span>
   <span>🇦🇷 Maradona: campeón en 1986</span>
  </div>}
  {!compact&&<><p class="coverage-notice">* Corte para Messi y Cristiano:
    {LEGEND_SNAPSHOT.replaceAll("-","/")} según una única fuente de seguimiento
    de partidos oficiales; sus números pueden haber cambiado después. Para
    Pelé y Maradona se usa un recuento histórico distinto, por lo que las
    estadísticas individuales no constituyen una clasificación universal.
    «—» indica cifra no comparable, no que haya sido cero.</p>
    <div class="legends-comparison-table-wrap" role="region" tabIndex={0}
     aria-label="Comparación detallada; desplazate horizontalmente en celular">
     <table class="legends-comparison-table">
      <thead><tr><th scope="col">Estadística</th>
       {LEGENDS.map(p=><th scope="col" key={p.id}>{p.shortName}
        <small><HistoricFlag country={p.country} compact/>{p.country}</small>
       </th>)}</tr></thead>
      <tbody>
       <tr class="legends-metric-group"><th colSpan={5}>Producción ofensiva · club y selección</th></tr>
       <TableMetric name="Goles oficiales / registrados" value={p=>integer(p.goals)}
        help="Criterios distintos para futbolistas retirados."/>
       <TableMetric name="Asistencias documentadas" value={p=>integer(p.assists)}
        help="Sin serie histórica exhaustiva comparable para Pelé y Maradona."/>
       <TableMetric name="Goles + asistencias" value={p=>integer(goalContributions(p))}
        help="Solo se calcula si están documentados ambos datos."/>
       <TableMetric name="Partidos registrados" value={p=>integer(p.matches)}/>
       <TableMetric name="Goles por partido" value={p=>p.matches?
         decimal(p.goals/p.matches):"—"}/>
       <TableMetric name="Contribuciones de gol / partido" value={p=>
         decimal(goalContributionsPerGame(p))}
        help="(Goles + asistencias) / partidos en la misma fuente."/>
       <tr class="legends-metric-group"><th colSpan={5}>Selecciones y Mundiales</th></tr>
       <TableMetric name="Mundiales ganados" value={p=>integer(p.worlds)}/>
       <TableMetric name="Años campeón" value={p=>p.worldYears}/>
       <TableMetric name="Goles en Mundiales" value={p=>integer(p.worldGoals)}
        help="Se muestra solo cuando la cifra está verificada en el archivo."/>
       <tr class="legends-metric-group"><th colSpan={5}>Títulos destacados con clubes</th></tr>
       <TableMetric name="Ligas nacionales" value={p=>integer(p.domesticLeagues)}
        help="Incluye las distinciones históricas indicadas debajo de cada jugador."/>
       <TableMetric name="UEFA Champions League" value={p=>integer(p.championsLeague)}
        help="El guion indica no aplicable; los ceros son resultados reales."/>
       <TableMetric name="CONMEBOL Libertadores" value={p=>integer(p.libertadores)}/>
       <TableMetric name="Otros títulos mundiales/continentales" value={p=>
          `${p.internationalClubCups} · ${p.internationalClubCupLabel}`}
         help="Categorías diferentes, no son competiciones idénticas."/>
       <tr class="legends-metric-group"><th colSpan={5}>Premios individuales</th></tr>
       <TableMetric name="Balones de Oro competitivos" value={p=>integer(p.ballon)}
        help="Antes de 1995, jugadores no europeos no podían competir en el premio."/>
       <TableMetric name="Botas de Oro europeas" value={p=>integer(p.goldenShoe)}
        help="No se aplicaba de la misma manera en todas las épocas."/>
       <TableMetric name="Laureus · deportista del año" value={p=>integer(p.laureus)}
        help="Premio inaugurado en 2000; no comparable con las carreras históricas."/>
       <TableMetric name="Balón de Oro del Mundial" value={p=>integer(p.worldGoldenBall)}
        help="Premio FIFA instaurado en 1982."/>
       <TableMetric name="The Best FIFA" value={p=>integer(p.theBest)}
        help="Premio moderno instituido después de las carreras históricas."/>
      </tbody>
     </table>
    </div>
    <p class="legends-swipe-tip">Deslizá la tabla hacia los costados para comparar las cuatro columnas en celular.</p>
    <div class="legends-detail-grid">
     {LEGENDS.map(p=><article class="panel legends-person-detail" key={p.id}>
      <div class="legends-detail-heading"><LegendHeader player={p}/></div>
      <p class="legends-clubs"><strong>Clubes:</strong> {p.clubs}</p>
      <h3>🏆 Palmarés con clubes</h3>
      <ul>{p.clubHonours.map(x=><li key={x}>{x}</li>)}</ul>
      <h3>🏅 Selección y premios</h3>
      <ul>{p.honours.map(x=><li key={x}>{x}</li>)}</ul>
      {p.ballonNote&&<p class="legends-caveat">{p.ballonNote}</p>}
      {p.assists===null&&<p class="legends-caveat">
        Asistencias: sin recuento oficial y exhaustivo de toda su carrera.
        No es válido calcular su promedio completo de contribuciones.</p>}
      <a href={p.portraitPage} target="_blank" rel="noopener noreferrer"
       class="legend-photo-credit">Foto y licencia: Wikimedia Commons ↗</a>
     </article>)}
    </div>
    <section class="legends-method" aria-label="Fuentes y metodología">
     <h3>Fuentes y criterios</h3>
     <p>Fotografías verificadas en Wikimedia Commons. El dato de carrera de
       Messi y Cristiano es una instantánea con la misma metodología, no un
       marcador en vivo; los números históricos proceden de registros con
       cobertura diferente. Goles en amistosos de clubes, campeonatos regionales
       y concesiones honoríficas pueden modificar otros recuentos publicados.</p>
     <div class="legends-sources">
      {[
       ["Messi / Cristiano · corte y metodología",LEGEND_SOURCES.modern],
       ["CNN Brasil / SofaScore · registros históricos",LEGEND_SOURCES.historic],
       ["FIFA · Messi y Maradona en Mundiales",LEGEND_SOURCES.fifaMaradonaMessi],
       ["FIFA · los tres Mundiales de Pelé",LEGEND_SOURCES.fifaPele],
       ["FIFA · títulos de Maradona",LEGEND_SOURCES.fifaMaradona],
       ["UEFA · Botas de Oro",LEGEND_SOURCES.uefaShoe],
       ["UEFA · Cristiano en Champions",LEGEND_SOURCES.uefaRonaldo],
       ["FC Barcelona · títulos de Messi",LEGEND_SOURCES.barca],
       ["Laureus · ganadores históricos",LEGEND_SOURCES.laureus],
      ].map(([title,url])=><a href={url} key={url}
       target="_blank" rel="noopener noreferrer">{title} ↗</a>)}
     </div>
    </section>
   </>}
 </section>;
}
export function FootballLegendsCompare({compact=false}:{compact?:boolean}) {
 return <LegendsSummary compact={compact}/>;
}
