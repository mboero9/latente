import { uiLocale } from "./ui-locale";
import { useState } from "preact/hooks";
import { HistoricFlag } from "./historic-flags";
import { IdentityImage } from "./identity-image";
import { PLAYERS_IMAGES } from "./media-catalog";
import {LEGEND_GOALS} from "./football-legends-goals";
import { useVerifiedWorldRows } from "./world-scorers";
import {
 LEGENDS,LEGEND_SOURCES,LEGEND_SNAPSHOT,
 goalContributions,goalContributionsPerGame,
 continentalCompetition,continentalTitles,continentalEditionCount,
 continentalGoals,continentalYears,
 type Legend,
} from "./football-legends-data";

/** Local photographs and Wikimedia portraits share the same presentation.
 * Source links remain visible; failed images fall back to initials.
 */
function LegendPortrait({player,large=false}:{player:Legend;large?:boolean}) {
 return <span class={large?"legends-portrait legends-portrait-large":"legends-portrait"}
  title={player.portraitCredit}>
  <IdentityImage sources={[player.portraitUrl,PLAYERS_IMAGES[player.name],
      `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(player.portraitFile)}`]}
    alt={`Retrato de ${player.name}`}
    fallback={<span class="legends-portrait-fallback" aria-label={`Foto no disponible: ${player.name}`}>
      {player.shortName.split(" ").map(s=>s[0]).join("").slice(0,2)}
    </span>}/>
 </span>;
}
const integer=(n:number|null|undefined)=>n===null||n===undefined?"—":new Intl.NumberFormat(uiLocale()).format(n);
const decimal=(n:number|null)=>n===null?"—":new Intl.NumberFormat(uiLocale(),{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);

/** FIFA-restricted uploads open directly on their official YouTube page.
 * Other clips load an embedded player only after a deliberate click.
 */
function HistoricGoalVideo({id}:{id:Legend["id"]}){
 const clip=LEGEND_GOALS[id];
 const [play,setPlay]=useState(false);
 const [coverBroken,setCoverBroken]=useState(false);
 const external=clip.playback==="external";
 const poster=<>
    {!coverBroken?<img loading="lazy" decoding="async"
      src={`https://i.ytimg.com/vi/${clip.youtubeId}/hqdefault.jpg`}
      alt={clip.title} onError={()=>setCoverBroken(true)}/>:
      <span class="legend-goal-missing">Gol histórico</span>}
    <span class="legend-goal-play" aria-hidden="true">▶</span>
    <span class="legend-goal-badge">{external?"VER EN YOUTUBE ↗":"VIDEO OFICIAL"}</span>
   </>;
 return <div class="legend-goal-video">
  {external?<a class="legend-goal-trigger" href={clip.sourceUrl}
    target="_blank" rel="noopener noreferrer"
    aria-label={`Ver gol de ${clip.name} en YouTube, se abre en otra pestaña: ${clip.title}`}>
    {poster}
   </a>:play?<div class="legend-goal-frame">
    <iframe title={clip.title} loading="lazy" allowFullScreen
     referrerPolicy="strict-origin-when-cross-origin"
     allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
     src={`https://www.youtube-nocookie.com/embed/${clip.youtubeId}?autoplay=1&rel=0`}/>
   </div>:<button type="button" class="legend-goal-trigger"
    aria-label={`Reproducir gol: ${clip.title}`}
    onClick={()=>setPlay(true)}>{poster}</button>}
  <strong class="legend-goal-title">{clip.title}</strong>
  <small>{clip.publisher}</small>
  {external&&<small>Este video se reproduce en YouTube.</small>}
  <div class="legend-goal-links">
   <a href={clip.sourceUrl} target="_blank" rel="noopener noreferrer">
    {external?"Abrir video oficial ↗":"Si no se reproduce, ver en YouTube ↗"}
   </a>
   {clip.shortClipUrl&&<a href={clip.shortClipUrl} target="_blank"
       rel="noopener noreferrer">Clip corto FC Barcelona ↗</a>}
  </div>
 </div>;
}
function LegendHeader({player,large=false}:{player:Legend;large?:boolean}){
 return <div class="legend-face">
  <LegendPortrait player={player} large={large}/>
  <div class="legend-face-copy"><strong><span data-no-translate>{player.name}</span></strong>
   <span><HistoricFlag country={player.country} compact/>{player.country}</span>
   {large&&<small>{player.era}</small>}
  </div>
 </div>;
}
const TableMetric=({name,value,help,players}:{name:string;value:(p:Legend)=>string;help?:string;players:Legend[]})=>
 <tr><th scope="row" title={help||name}>{name}
   {help&&<small class="legend-metric-help">{help}</small>}
  </th>{players.map(p=><td key={p.id} class="legend-metric-value">{value(p)}</td>)}
 </tr>;
function LegendsSummary({compact}:{compact:boolean}) {
 const worldRows=useVerifiedWorldRows();
 // Active goal totals share one verified record with the historic archive.
 // The other career statistics remain individually dated editorial snapshots.
 const currentLegends=LEGENDS.map(player=>{
  if(!player.active)return player;
  const verified=worldRows.find(row=>row.name===player.name);
  return verified?{...player,goals:verified.goals}:player;
 });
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
   {currentLegends.map(p=><article key={p.id} class="legends-person">
      <LegendHeader player={p} large={!compact}/>
      <HistoricGoalVideo id={p.id}/>
      <div class="legends-person-results">
       <span><strong>{integer(p.goals)}</strong><small>Goles*</small></span>
       <span><strong>{integer(p.worlds)}</strong><small>Mundiales</small></span>
       <span class="legends-continental-headline">
        <strong>{integer(continentalTitles(p))}</strong>
        <small>{continentalCompetition(p)}</small></span>
      </div>
      {!compact&&<div class="legends-person-sub">
       {p.active?`Carrera en curso · goles al ${worldRows.find(row=>row.name===p.name)?.asOf||"último corte verificado"}`:"Carrera finalizada"}
      </div>}
    </article>)}
  </div>
  {compact&&<div class="legends-short-description">
   <span>🏆 Messi: Mundial 2022 · Copa América 2021/24 · Finalissima 2022</span>
   <span>⚽ Messi: 21 goles en Mundiales hasta 2026</span>
   <span>🇵🇹 Cristiano: EURO 2016 + Nations League 2019 y 2025</span>
   <span>🏆 Pelé: 3 Mundiales</span>
   <span>🏅 Messi: 8 Balones de Oro</span>
   <span>⚽ Cristiano: 5 Champions</span>
   <span>🇦🇷 Maradona: campeón en 1986</span>
  </div>}
  {!compact&&<><p class="coverage-notice">* Los goles de Messi y Cristiano se toman del mismo registro
    de partidos verificados que utiliza el histórico de Latente. Otras estadísticas
    (partidos, asistencias, promedios y premios) mantienen su corte editorial
    {LEGEND_SNAPSHOT.replaceAll("-","/")} y pueden no cubrir los partidos posteriores.
    Para Pelé y Maradona se usa un recuento histórico distinto, por lo que las
    estadísticas individuales no constituyen una clasificación universal.
    «—» indica categoría no aplicable o un dato ausente.
    «—» indica cifra no comparable, no que haya sido cero.
    Para Mundiales y Copa América se usa un corte específico posterior al torneo
    de 2026 de FIFA/CONMEBOL/UEFA y Opta. El conteo de asistencias en los
    Mundiales tiene una definición distinta del total de carrera.
    2026 Finalissima fue cancelada, no cuenta como título.</p>
    <div class="legends-continent-panel" aria-label="Equivalencias entre campeonatos de selecciones">
      <div class="legends-continent-header">
       <span class="eyebrow">⚖️ MISMO NIVEL, DISTINTA CONFEDERACIÓN</span>
       <h3>Copa América o Eurocopa: cada selección tiene su torneo</h3>
       <p>La <strong>Copa América</strong> se juega entre selecciones de CONMEBOL;
          la <strong>Eurocopa UEFA</strong> es la principal competición europea.
          No haber participado por pertenecer a otra confederación no equivale
          a perderla. La <strong>UEFA Nations League</strong> es otro trofeo
          oficial: no es la Eurocopa, y se cuenta por separado.</p>
      </div>
      <div class="legends-continent-grid">
       {currentLegends.map(p=><article class="legends-continent-card" key={p.id}>
        <div class="legends-continent-name"><HistoricFlag country={p.country} compact/>
         <strong>{p.shortName}</strong></div>
        <span>{continentalCompetition(p)}</span>
        <div class="legends-continent-count"><b>{continentalTitles(p)}</b>
         <small>{continentalTitles(p)===1?"título continental":"títulos continentales"}</small></div>
        <small>{continentalYears(p)==="—"?"Sin título continental":continentalYears(p)}</small>
        {p.country==="Portugal"&&<p>Además: <strong>2 UEFA Nations League</strong> (2019 y 2025),
          <strong> 14 goles</strong> en fases finales de EURO.</p>}
       </article>)}
      </div>
    </div>
    <div class="legends-comparison-table-wrap" role="region" tabIndex={0}
     aria-label="Comparación detallada; desplazate horizontalmente en celular">
     <table class="legends-comparison-table">
      <thead><tr><th scope="col">Estadística</th>
       {currentLegends.map(p=><th scope="col" key={p.id}>{p.shortName}
        <small><HistoricFlag country={p.country} compact/>{p.country}</small>
       </th>)}</tr></thead>
      <tbody>
       <tr class="legends-metric-group"><th colSpan={5}>Producción ofensiva · club y selección</th></tr>
       <TableMetric players={currentLegends} name="Goles oficiales / registrados" value={p=>integer(p.goals)}
        help="Criterios distintos para futbolistas retirados."/>
       <TableMetric players={currentLegends} name="Asistencias documentadas" value={p=>integer(p.assists)}
        help="Sin serie histórica exhaustiva comparable para Pelé y Maradona."/>
       <TableMetric players={currentLegends} name="Goles + asistencias" value={p=>integer(goalContributions(p))}
        help="Solo se calcula si están documentados ambos datos."/>
       <TableMetric players={currentLegends} name="Partidos registrados" value={p=>integer(p.matches)}/>
       <TableMetric players={currentLegends} name="Goles por partido" value={p=>p.matches?
         decimal(p.goals/p.matches):"—"}/>
       <TableMetric players={currentLegends} name="Contribuciones de gol / partido" value={p=>
         decimal(goalContributionsPerGame(p))}
        help="(Goles + asistencias) / partidos en la misma fuente."/>
       <tr class="legends-metric-group"><th colSpan={5}>
         🌎 Selecciones: Mundiales, Copa América, Finalissima y Eurocopa
        </th></tr>
       <TableMetric players={currentLegends} name="Títulos oficiales con selección mayor"
        value={p=>integer(p.seniorNationalTitles)}
        help="No incluye Sub-20 ni Juegos Olímpicos; se desglosa en las filas siguientes."/>
       <TableMetric players={currentLegends} name="Mundiales ganados · Copa Mundial FIFA 🏆" value={p=>integer(p.worlds)}/>
       <TableMetric players={currentLegends} name="Mundiales: años campeón" value={p=>p.worldYears}/>
       <TableMetric players={currentLegends} name="Mundiales disputados" value={p=>integer(p.worldAppearances)}/>
       <TableMetric players={currentLegends} name="Partidos en Mundiales" value={p=>integer(p.worldMatches)}
        help="Torneo final masculino; se excluyen las eliminatorias."/>
       <TableMetric players={currentLegends} name="⚽ Goles en Mundiales" value={p=>integer(p.worldGoals)}
        help="Actualizados tras el Mundial FIFA 2026: 21 Messi, 11 Cristiano, 8 Maradona y 12 Pelé (FIFA/Opta)."/>
       <TableMetric players={currentLegends} name="Asistencias en Mundiales" value={p=>integer(p.worldAssists)}
        help="Conteos documentados de Mundial, no equivalentes a las asistencias de toda la carrera; en Maradona el total es incompleto."/>
       <TableMetric players={currentLegends} name="Contribuciones de gol en Mundiales" value={p=>
         p.worldAssists===null?"—":integer((p.worldGoals||0)+p.worldAssists)}
        help="Goles + asistencias contabilizadas dentro de los Mundiales, sin mezclar torneos ni fuentes."/>
       <tr class="legends-metric-group"><th colSpan={5}>
         🏆 Campeonatos continentales: CONMEBOL y UEFA
       </th></tr>
       <TableMetric players={currentLegends} name="Torneo continental que le corresponde"
        value={p=>continentalCompetition(p)}
        help="Copa América y EURO son campeonatos oficiales regionales. Se compara cada jugador según la confederación de su selección."/>
       <TableMetric players={currentLegends} name="Títulos de su copa continental"
        value={p=>integer(continentalTitles(p))}
        help="Messi: 2 Copa América. Cristiano: 1 Eurocopa. Maradona y Pelé: 0. La ausencia de participación regional no se penaliza."/>
       <TableMetric players={currentLegends} name="Goles en su campeonato continental"
        value={p=>integer(continentalGoals(p))}
        help="Copa América para argentinos/brasileños; EURO para Portugal. No incluye eliminatorias."/>
       <TableMetric players={currentLegends} name="Ediciones del torneo continental"
        value={p=>integer(continentalEditionCount(p))}/>
       <TableMetric players={currentLegends} name="Años campeón de su confederación"
        value={p=>continentalYears(p)}/>
       <TableMetric players={currentLegends} name="CONMEBOL Copa América 🏆" value={p=>integer(p.copaAmerica)}
        help="Portugal disputa la Eurocopa, no Copa América; Maradona y Pelé participaron pero no la ganaron."/>
       <TableMetric players={currentLegends} name="Copa América: ediciones campeonas" value={p=>p.copaAmericaYears}/>
       <TableMetric players={currentLegends} name="Copa América: ediciones disputadas" value={p=>integer(p.copaAmericaEditions)}/>
       <TableMetric players={currentLegends} name="Partidos en Copa América" value={p=>integer(p.copaAmericaMatches)}/>
       <TableMetric players={currentLegends} name="⚽ Goles en Copa América" value={p=>integer(p.copaAmericaGoals)}
        help="Messi 14, Maradona 4, Pelé 8, confirmados por CONMEBOL. Portugal no participa."/>
       <TableMetric players={currentLegends} name="Finalissima CONMEBOL–UEFA (2022)" value={p=>integer(p.finalissima)}
        help="Messi: Argentina campeona frente a Italia, 3-0. La edición 2026 fue cancelada."/>
       <TableMetric players={currentLegends} name="Copa Artemio Franchi (1993)" value={p=>integer(p.artemioFranchi)}
        help="Maradona: campeón ante Dinamarca; antecesora oficial del certamen moderno, mostrada por separado."/>
       <TableMetric players={currentLegends} name="Eurocopa UEFA 🏆" value={p=>integer(p.euro)}
        help="Portugal ganó la EURO 2016 con Cristiano; Argentina y Brasil no disputan la Eurocopa."/>
       <TableMetric players={currentLegends} name="Eurocopa UEFA: año de título" value={p=>p.euroYears}/>
       <TableMetric players={currentLegends} name="Eurocopa UEFA: ediciones jugadas" value={p=>integer(p.euroEditions)}
        help="Cristiano participó en seis ediciones consecutivas: 2004, 2008, 2012, 2016, 2020 y 2024."/>
       <TableMetric players={currentLegends} name="Eurocopa UEFA: partidos (fase final)" value={p=>integer(p.euroMatches)}
        help="30 partidos de Cristiano solo en los torneos finales; excluye la clasificación."/>
       <TableMetric players={currentLegends} name="⚽ Eurocopa UEFA: goles (fase final)" value={p=>integer(p.euroGoals)}
        help="Cristiano: 14 goles en la EURO, récord UEFA. Sin incluir goles de clasificación."/>
       <TableMetric players={currentLegends} name="Eurocopa UEFA: veces subcampeón" value={p=>integer(p.euroRunnersUp)}
        help="Portugal fue subcampeón de la EURO 2004; no se cuenta como título."/>
       <TableMetric players={currentLegends} name="UEFA Nations League 🏆" value={p=>integer(p.uefaNationsLeague)}
        help="Cristiano: Portugal campeón en 2019 y 2025 (UEFA)."/>
       <TableMetric players={currentLegends} name="UEFA Nations League: años campeón" value={p=>p.nationsYears}/>
       <TableMetric players={currentLegends} name="Copa FIFA Confederaciones: mejor resultado" value={p=>
          p.confederationsCupBest||"—"}
        help="Portugal acabó tercero en 2017. Cristiano participó, pero no jugó el partido por el tercer puesto; no fue título."/>
       <tr class="legends-metric-group"><th colSpan={5}>🌟 Selección: cifras y categorías juveniles</th></tr>
       <TableMetric players={currentLegends} name="Partidos con selección mayor" value={p=>integer(p.seniorCaps)}
        help="Encuentros internacionales absolutos. Messi: CONMEBOL 06/10/2026; Cristiano: UEFA 27/09/2026."/>
       <TableMetric players={currentLegends} name="Goles con selección mayor" value={p=>integer(p.seniorGoals)}/>
       <TableMetric players={currentLegends} name="Asistencias con selección mayor" value={p=>integer(p.seniorAssists)}
        help="No existe un recuento histórico homogéneo de asistencias absolutas de todas las épocas."/>
       <TableMetric players={currentLegends} name="Mundial FIFA Sub-20 🏆" value={p=>integer(p.worldU20)}
        help="Messi 2005; Maradona 1979. Categoría juvenil, no es un Mundial de mayores."/>
       <TableMetric players={currentLegends} name="Oro olímpico 🥇" value={p=>integer(p.olympicGold)}
        help="Messi ganó los Juegos de Pekín 2008, distintos de la Copa del Mundo de mayores."/>
       <tr class="legends-metric-group"><th colSpan={5}>Títulos destacados con clubes</th></tr>
       <tr><th colSpan={5} class="legends-club-cup-note">La Copa de Europa / Champions League es una competición de
        <strong> clubes</strong>. La Eurocopa UEFA (EURO) es para
        <strong> selecciones nacionales</strong>; se contabiliza arriba para Cristiano.</th></tr>
       <TableMetric players={currentLegends} name="Ligas nacionales" value={p=>integer(p.domesticLeagues)}
        help="Incluye las distinciones históricas indicadas debajo de cada jugador."/>
       <TableMetric players={currentLegends} name="Copa de Europa / UEFA Champions League (clubes)" value={p=>integer(p.championsLeague)}
        help="Es una copa de CLUBES europeos, no la Eurocopa de SELECCIONES. Cristiano ganó 5, Messi ganó 4. El guion indica no aplicable."/>
       <TableMetric players={currentLegends} name="CONMEBOL Libertadores" value={p=>integer(p.libertadores)}/>
       <TableMetric players={currentLegends} name="Otros títulos mundiales/continentales" value={p=>
          `${p.internationalClubCups} · ${p.internationalClubCupLabel}`}
         help="Categorías diferentes, no son competiciones idénticas."/>
       <tr class="legends-metric-group"><th colSpan={5}>Premios individuales</th></tr>
       <TableMetric players={currentLegends} name="Balones de Oro competitivos" value={p=>integer(p.ballon)}
        help="Antes de 1995, jugadores no europeos no podían competir en el premio."/>
       <TableMetric players={currentLegends} name="Botas de Oro europeas" value={p=>integer(p.goldenShoe)}
        help="No se aplicaba de la misma manera en todas las épocas."/>
       <TableMetric players={currentLegends} name="Laureus · deportista del año" value={p=>integer(p.laureus)}
        help="Premio inaugurado en 2000; no comparable con las carreras históricas."/>
       <TableMetric players={currentLegends} name="Balón de Oro del Mundial" value={p=>integer(p.worldGoldenBall)}
        help="Premio FIFA instaurado en 1982."/>
       <TableMetric players={currentLegends} name="The Best FIFA" value={p=>integer(p.theBest)}
        help="Premio moderno instituido después de las carreras históricas."/>
      </tbody>
     </table>
    </div>
    <p class="legends-swipe-tip">Deslizá la tabla hacia los costados para comparar las cuatro columnas en celular.</p>
    <div class="legends-detail-grid">
     {currentLegends.map(p=><article class="panel legends-person-detail" key={p.id}>
      <div class="legends-detail-heading"><LegendHeader player={p}/></div>
      <p class="legends-clubs"><strong>Clubes:</strong> {p.clubs}</p>
      <h3>🏆 Palmarés con clubes</h3>
      <ul>{p.clubHonours.map(x=><li key={x}>{x}</li>)}</ul>
      <h3>🌎 Títulos de selección mayor</h3>
      <p class="legends-national-summary">{p.seniorNationalTitles} título(s) absoluto(s):
       {p.worlds>0&&` Mundial FIFA ${p.worldYears};`}
       {p.copaAmerica!==null&&p.copaAmerica>0&&` Copa América ${p.copaAmericaYears};`}
       {p.finalissima!==null&&p.finalissima>0&&" Finalissima 2022;"}
       {p.artemioFranchi!==null&&p.artemioFranchi>0&&" Copa Artemio Franchi 1993 (precursora);"}
       {p.euro!==null&&p.euro>0&&" Eurocopa 2016;"}
       {p.uefaNationsLeague!==null&&p.uefaNationsLeague>0&&" UEFA Nations League 2019 y 2025;"}
      </p>
      <p class="legends-national-summary">Goles en Mundiales:
       <strong> {integer(p.worldGoals)}</strong> ·
       {continentalCompetition(p)}:
       <strong> {integer(continentalGoals(p))}</strong> ·
       títulos continentales: <strong>{integer(continentalTitles(p))}</strong>.
       {p.country==="Portugal"&&<> También ganó 2 UEFA Nations League (2019 y 2025).
        Fue finalista de la EURO 2004 y tercero en la Confederaciones 2017
        (ambos sin contarlos como títulos).</>}
      </p>
      <h3>🏅 Selección y premios</h3>
      <ul>{p.honours.map(x=><li key={x}>{x}</li>)}</ul>
      {p.ballonNote&&<p class="legends-caveat">{p.ballonNote}</p>}
      {p.assists===null&&<p class="legends-caveat">
        Asistencias: sin recuento oficial y exhaustivo de toda su carrera.
        No es válido calcular su promedio completo de contribuciones.</p>}
      <a href={p.portraitPage} target="_blank" rel="noopener noreferrer"
       class="legend-photo-credit">{p.portraitUrl?"Ver fotografía ↗":"Foto y licencia: Wikimedia Commons ↗"}</a>
     </article>)}
    </div>
    <section class="legends-method" aria-label="Fuentes y metodología">
     <h3>Fuentes y criterios</h3>
     <p>Fotografías de Wikimedia Commons y material aportado para Latente. El dato de carrera de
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
       ["FIFA · goles de Messi en los Mundiales hasta 2026",LEGEND_SOURCES.fifaWorld2026],
       ["FIFA · resumen estadístico del Mundial 2026",LEGEND_SOURCES.fifaWorld2026Summary],
       ["Opta · goleadores históricos del Mundial 2026",LEGEND_SOURCES.optaWorldStats],
       ["Estadísticas Mundiales · Messi vs. Cristiano",LEGEND_SOURCES.worldCupRecords],
       ["FIFA · asistencias de Pelé en Mundiales",LEGEND_SOURCES.fifaPeleWorldAssists],
       ["CONMEBOL · Messi: 2 Copas América y 14 goles",LEGEND_SOURCES.conmebolMessi],
       ["CONMEBOL · Maradona: 4 goles en Copa América",LEGEND_SOURCES.conmebolMaradona],
       ["CONMEBOL · Pelé: 8 goles en Copa América",LEGEND_SOURCES.conmebolPele],
       ["UEFA · Finalissima Argentina-Italia 2022",LEGEND_SOURCES.uefaFinalissima],
       ["UEFA · historial Copa Artemio Franchi 1993",LEGEND_SOURCES.uefaFinalissimaHistory],
       ["UEFA · Finalissima 2026 cancelada",LEGEND_SOURCES.uefaFinalissima2026Cancelled],
       ["UEFA · Portugal y Nations League 2019/2025",LEGEND_SOURCES.uefaNations],
       ["UEFA · Cristiano y Portugal campeones de EURO 2016",LEGEND_SOURCES.uefaEuro2016],
       ["UEFA · Cristiano: 14 goles, 30 partidos y seis Eurocopas",LEGEND_SOURCES.uefaEuroRonaldoRecords],
       ["UEFA · Portugal y la final de EURO 2004",LEGEND_SOURCES.uefaPortugalEuro],
       ["UEFA · título de Portugal en Nations League 2025",LEGEND_SOURCES.uefaNations2025],
       ["FIFA · Portugal tercero Confederaciones 2017",LEGEND_SOURCES.fifaConfederations2017],
       ["FIFA · Cristiano ausente del partido por tercer puesto",LEGEND_SOURCES.fifaConfederationsRonaldo],
       ["UEFA · récords internacionales de Cristiano Ronaldo",LEGEND_SOURCES.uefaRonaldoIntl],
       ["FIFA · campeones y Balón de Oro Sub-20",LEGEND_SOURCES.fifaYouth],
       ["FIFA · Messi y Juegos Olímpicos 2008",LEGEND_SOURCES.fifaMessiYouthOlympics],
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
