import { uiLocale } from "./ui-locale";
import { useState } from "preact/hooks";
import { useApi } from "./api";
import { SportNavLogo } from "./sport-nav-logo";
import { HistoricFlag } from "./historic-flags";
import {CompetitionRulesPanel} from "./competition-rules";
import { INDIVIDUAL_SPORTS } from "./individual-sports-data";
import {
  eventStatus, rankingNeedsReview, selectEvents, selectPlayers,
  type IndividualSport, type IndividualSportData, type RankedPlayer, type TourEvent, type CalendarPhase,
} from "./individual-sports-model";
import "./individual-sports.css";

const dateLabel = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString(uiLocale(), {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});
const number = (value: number, decimals = 0) => new Intl.NumberFormat(uiLocale(), {
  minimumFractionDigits: decimals, maximumFractionDigits: decimals,
}).format(value);
function SourceLink({href,children}:{href:string;children:string}) {
  return <a class="official-standings-link" href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>;
}
function PlayerPortrait({player}:{player:RankedPlayer}) {
  const [failed,setFailed] = useState(false);
  // Only use URLs returned by the provider. Never guess a portrait from a name.
  const valid = player.photo?.startsWith("https://a.espncdn.com/");
  return <span class="individual-portrait" title={player.name}>
    {valid && !failed ? <img src={player.photo} alt={`Retrato de ${player.name}`}
      loading="lazy" decoding="async" onError={()=>setFailed(true)}/> :
      <span aria-label={`Retrato no disponible: ${player.name}`}>
        {player.name.split(/\s+/).slice(0,2).map(part=>part[0]).join("")}
      </span>}
  </span>;
}
function PlayerCountry({player}:{player:RankedPlayer}) {
  return <span class="individual-country"><HistoricFlag country={player.country} compact/>{player.country}</span>;
}
function PlayerRanking({slug,data,query,sort}:{slug:IndividualSport;data:IndividualSportData;query:string;sort:"rank"|"name"}) {
  const rows=selectPlayers(data.players,query,sort);
  const golf=slug==="golf";
  const metric=(p:RankedPlayer)=>golf?number(p.average!,4):number(p.points);
  return <>
    <p class="updated" role="status">{rows.length} de 15 jugadores · Ranking: {dateLabel(data.rankingDate)}</p>
    {!rows.length ? <div class="panel sport-intro"><h3>No encontramos jugadores</h3><p>Probá otro nombre o país.</p></div> : <>
      <div class="individual-mobile-ranking" aria-label={`Top 15 ${data.circuit} para celulares`}>
        {rows.map(player=><article class="individual-mobile-row" key={player.id}>
          <span class="individual-rank">{player.rank}</span>
          <PlayerPortrait player={player}/>
          <div class="individual-player-copy"><a href={player.profile} target="_blank" rel="noopener noreferrer"><span data-no-translate>{player.name}</span> ↗</a>
            <PlayerCountry player={player}/><small>Anterior: {player.previous}</small></div>
          <div class="individual-player-metric"><strong>{metric(player)}</strong><small>{golf?"promedio OWGR":"puntos ATP"}</small>
            {golf&&<small>{player.events} torneos</small>}</div>
        </article>)}
      </div>
      <div class="panel table-scroll individual-desktop-ranking" role="region" tabIndex={0}
        aria-label={`Tabla completa: Top 15 ${data.circuit}`}>
        <table><thead><tr><th scope="col">#</th><th scope="col">Jugador</th><th scope="col">Nacionalidad</th>
          <th scope="col">{golf?"Promedio OWGR":"Puntos ATP"}</th>
          {golf&&<><th scope="col">Puntos totales</th><th scope="col">Torneos disputados</th></>}
          <th scope="col">Anterior</th></tr></thead>
          <tbody>{rows.map(player=><tr key={player.id}><td>{player.rank}</td>
            <th scope="row"><a class="individual-player-link" href={player.profile} target="_blank" rel="noopener noreferrer">
              <PlayerPortrait player={player}/><span><span data-no-translate>{player.name}</span> ↗</span></a></th>
            <td><PlayerCountry player={player}/></td><td>{metric(player)}</td>
            {golf&&<><td>{number(player.points,2)}</td><td>{player.events}</td></>}
            <td>{player.previous}</td></tr>)}</tbody>
        </table>
      </div>
    </>}
    <p class="coverage-notice">{golf
      ? "Ranking mundial masculino OWGR. El promedio determina la posición; no equivale a la clasificación FedExCup."
      : "Ranking ATP de individuales masculinos publicado por ESPN. Los puntos corresponden al corte indicado, no a una clasificación en vivo."}</p>
    <div class="individual-source-links"><SourceLink href={data.rankingSource}>Consultar fuente del ranking</SourceLink>
      <SourceLink href={data.officialRanking}>Ver ranking oficial</SourceLink></div>
  </>;
}
function TournamentCard({event,today}:{event:TourEvent;today:string}) {
  const status=eventStatus(event,today);
  return <article class="panel individual-tournament">
    <div class="individual-tournament-tags"><span class="eyebrow">{event.category}</span>
      <span class={`individual-event-status individual-event-status--${status}`}>
        {status==="finished"?"Finalizado":status==="scheduled"?"Programado":"En curso por calendario"}</span></div>
    <h3>{event.name}</h3>
    <p class="individual-event-dates"><time dateTime={event.start}>{dateLabel(event.start)}</time>
      {" — "}<time dateTime={event.end}>{dateLabel(event.end)}</time></p>
    <span class="individual-country"><HistoricFlag country={event.country} compact/>{event.location}</span>
    <details><summary>Ver detalles del torneo <span aria-hidden="true">＋</span></summary>
      <div class="individual-event-details">
        {event.surface&&<p><strong>Superficie:</strong> {event.surface}</p>}
        {event.venue&&<p><strong>Sede:</strong> {event.venue}</p>}
        <p>{event.surface?"Las fechas corresponden al cuadro principal.":"Fechas de competición del torneo."}</p>
        <SourceLink href={event.source}>Consultar fuente del torneo</SourceLink>
      </div>
    </details>
  </article>;
}

export function IndividualSportPage({slug}:{slug:IndividualSport}) {
  const baseData=INDIVIDUAL_SPORTS[slug], golf=slug==="golf";
  const {result:ranking,loading:rankingLoading}=useApi<{available:boolean;players?:RankedPlayer[];
    rankingDate?:string;rankingProvider?:string;rankingSource?:string;checked_at?:string;stale?:boolean}>(
      slug==="tennis"?"/api/reference/tennis":null,3600000);
  const liveRanking=ranking?.data;
  const data:IndividualSportData=liveRanking?.available&&liveRanking.players&&liveRanking.rankingDate
    ? {...baseData,players:liveRanking.players,rankingDate:liveRanking.rankingDate,
       checkedAt:liveRanking.checked_at?.slice(0,10)||baseData.checkedAt,
       rankingProvider:liveRanking.rankingProvider||baseData.rankingProvider,
       rankingSource:liveRanking.rankingSource||baseData.rankingSource}
    : baseData;
  const [tab,setTab]=useState<"ranking"|"major"|"tour"|"calendar">("ranking");
  const [query,setQuery]=useState("");
  const [playerSort,setPlayerSort]=useState<"rank"|"name">("rank");
  const [phase,setPhase]=useState<CalendarPhase>("all");
  // The displayed day uses Argentina's date, consistent with the rest of Latente.
  const today=new Date().toLocaleDateString("en-CA",{timeZone:"America/Argentina/Buenos_Aires"});
  const upcoming=selectEvents(data.events,{today,phase:"upcoming"})[0];
  const previous=selectEvents(data.events,{today,phase:"past"}).at(-1);
  const events=selectEvents(data.events,{today,query,phase,
    scope:tab==="major"?"major":tab==="tour"?"tour":"all"});
  const tabName=tab==="ranking"?`Top 15 · ${golf?"Ranking mundial":"Ranking ATP"}`:
    tab==="major"?golf?"Los cuatro majors":"Los cuatro Grand Slam":tab==="tour"?golf?"Circuito PGA TOUR":"Circuito ATP":"Calendario de torneos";
  return <section class="sport-landing individual-sport" aria-labelledby={`${slug}-heading`}>
    <div class="view-heading"><div><span class="eyebrow">LATENTE · DEPORTES</span>
      <h1 class="sport-title-with-brand" id={`${slug}-heading`}><SportNavLogo slug={slug} fallback={data.icon}/> {data.name}</h1>
      <p>{golf?"Majors, circuito PGA TOUR y los 15 mejores del ranking mundial":"Grand Slam, circuito ATP y los 15 mejores del ranking"}</p>
    </div><label class="season-label" for={`${slug}-season`}>Temporada
      <select id={`${slug}-season`} value={data.season}><option value={data.season}>{data.season}</option></select>
    </label></div>
    <CompetitionRulesPanel sport={slug} format="knockout"/>
    <nav class="individual-related-sports" aria-label="Más deportes">
      {[ ["f1","Fórmula 1"],["tennis","Tenis"],["padel","Pádel"],["golf","Golf"],["cricket","Cricket"],["volleyball","Vóley"] ].map(([id,name])=>
        <a href={`#/sport/${id}`} aria-current={id===slug?"page":undefined} key={id}>{name}</a>)}
    </nav>
    <div class="individual-event-highlights">
      <article class="panel sport-intro"><span class="eyebrow">{upcoming?"PRÓXIMO TORNEO / EN CURSO":"CALENDARIO DE LA TEMPORADA"}</span>
        <h2>{upcoming?.name||`Calendario ${data.season} completo`}</h2>
        {upcoming?<p>{dateLabel(upcoming.start)} — {dateLabel(upcoming.end)} · {upcoming.location}</p>:
          <p>Consultá los torneos disputados en el archivo de esta temporada.</p>}
      </article>
      {previous&&<article class="panel sport-intro"><span class="eyebrow">ÚLTIMO TORNEO DEL CALENDARIO SELECCIONADO</span>
        <h2>{previous.name}</h2><p>{dateLabel(previous.start)} — {dateLabel(previous.end)} · {previous.location}</p>
      </article>}
    </div>
    <div class="sports-tabs individual-tabs" role="group" aria-label={`Secciones de ${data.name}`}>
      {([ ["ranking","Top 15 jugadores"],["major",golf?"Majors":"Grand Slam"],
        ["tour",golf?"PGA TOUR":"Circuito ATP"],["calendar","Calendario"] ] as const).map(([id,label])=>
        <button type="button" key={id} class={tab===id?"active":""} aria-pressed={tab===id}
          onClick={()=>{setTab(id);setQuery("");setPhase("all");}}>{label}</button>)}
    </div>
    <div class="individual-section-heading"><h2 class="sport-section-title">{tabName}</h2>
      <span class="updated">Consulta de fuentes: {dateLabel(data.checkedAt)}</span></div>
    <div class="individual-controls">
      <label class="individual-search" for={`${slug}-search`}>{tab==="ranking"?"Buscar jugador o país":"Buscar torneo o ciudad"}
        <input id={`${slug}-search`} type="search" value={query} placeholder={tab==="ranking"?"Nombre o país":"Torneo, ciudad o superficie"}
          onInput={event=>setQuery(event.currentTarget.value)}/></label>
      {tab==="ranking"?<label for={`${slug}-sort`}>Ordenar jugadores
        <select id={`${slug}-sort`} value={playerSort} onChange={e=>setPlayerSort(e.currentTarget.value as "rank"|"name")}>
          <option value="rank">Por ranking</option><option value="name">Por nombre</option></select></label>:
        <label for={`${slug}-phase`}>Filtrar calendario
          <select id={`${slug}-phase`} value={phase} onChange={e=>setPhase(e.currentTarget.value as CalendarPhase)}>
            <option value="all">Todos los torneos</option><option value="upcoming">Próximos y en curso</option>
            <option value="past">Finalizados</option></select></label>}
    </div>
    {tab==="ranking"&&slug==="tennis"&&(!liveRanking?.available||liveRanking.stale)&&
      <p class="coverage-notice">{rankingLoading?"Consultando la última clasificación verificada…":
        "Se conserva un ranking fechado; la actualización de la fuente sigue pendiente."}</p>}
    {tab==="ranking"?<PlayerRanking slug={slug} data={data} query={query} sort={playerSort}/>:
      <><p class="updated" role="status">{events.length} torneos de la selección editorial · {data.season}</p>
        {events.length?<div class="individual-tournament-grid">{events.map(event=><TournamentCard key={event.id} event={event} today={today}/>)}</div>:
          <article class="panel sport-intro"><h3>No hay torneos para estos filtros</h3>
            <p>Probá con todos los torneos o cambiá la búsqueda.</p>
            <button type="button" class="panel-link" onClick={()=>{setQuery("");setPhase("all");}}>Restablecer filtros</button></article>}
        <p class="coverage-notice">Selección de los principales torneos del circuito. El estado se calcula por calendario; consultá la fuente para resultados o cambios de programación.</p>
        <SourceLink href={data.calendarSource}>Ver calendario oficial completo</SourceLink>
      </>}
    <aside class="panel individual-data-note" aria-label="Actualización de datos">
      <strong>{rankingNeedsReview(data.rankingDate,today)?"Ranking pendiente de revisión semanal":"Fecha y fuente de los datos"}</strong>
      <p>Ranking: {dateLabel(data.rankingDate)} · {data.rankingProvider}. Calendario: temporada {data.season}.</p>
      <p>{slug==="tennis"&&liveRanking?.available
        ?"El ranking se actualiza automáticamente y conserva la fecha publicada por la fuente. El calendario muestra la selección editorial de la temporada."
        :"Esta vista conserva un corte fechado. Los rankings y el calendario requieren revisión periódica."}</p>
    </aside>
  </section>;
}

