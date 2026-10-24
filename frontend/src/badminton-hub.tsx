import {useState} from "preact/hooks";
import {useApi} from "./api";
import {SportNavLogo} from "./sport-nav-logo";
import {SportCountryFlag} from "./sport-country-flag";
import {uiLocale} from "./ui-locale";
import {priorityBWFEvents,rankBWFHonours,type BWFEvent,type BWFTitles,type TitleScope} from "./badminton-model";
import "./motogp.css";
import "./badminton.css";
type Discipline="TEAM"|"MS"|"WS"|"MD"|"WD"|"XD";
type Player={id:string;name:string;country:string;country_code?:string;photo?:string|null};
type RankingRow={rank:number;previous:number|null;name:string;country:string;country_code?:string;
  points:number|null;tournaments:number|null;players:Player[]};
type Ranking={rows:RankingRow[];date:string;stale?:boolean};
type Fixture={id:string;start:string;home:string;away:string;tournament:string;discipline:string;time_confirmed:boolean};
type Data={available:boolean;rankings:Record<Discipline,Ranking>;calendar:BWFEvent[];stale?:boolean;snapshot_at?:string;
  upcoming_matches?:Fixture[];fixtures_status?:string;
  history:{checked_at:string;rows:BWFTitles[];sources:{name:string;url:string}[]}};
const DISCIPLINES:[Discipline,string][]=[["TEAM","Selecciones"],["MS","Individual masculino"],["WS","Individual femenino"],
  ["MD","Dobles masculinos"],["WD","Dobles femeninos"],["XD","Dobles mixtos"]];
const date=(value:string)=>new Date(value.slice(0,10)+"T12:00:00Z").toLocaleDateString(uiLocale(),{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
function PlayerPicture({player}:{player?:Player}){
  const[failed,setFailed]=useState(false);
  return <span class="badminton-player-photo">{player?.photo&&!failed?<img src={player.photo} alt="" width="38" height="38"
    loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<SportNavLogo slug="badminton" fallback="🏸"/>}</span>;
}
function Tournament({event,today}:{event:BWFEvent;today:string}){
  const[failed,setFailed]=useState(false);
  return <article class="panel sport-intro badminton-tournament"><div class="badminton-event-top">
    {event.logo&&!failed?<img class="badminton-tournament-logo" src={event.logo} alt="" width="68" height="52" loading="lazy"
      referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<SportNavLogo slug="badminton" fallback="🏸"/>}<span class="eyebrow">{event.category}</span></div>
    <h3><a href={event.url} target="_blank" rel="noopener noreferrer" data-no-translate>{event.name}</a></h3>
    <p>{date(event.start)} — {date(event.end)}</p><p data-no-translate>{event.location}</p>
    <div class="badminton-event-bottom"><SportCountryFlag code={event.country_code} name={event.country}/>
      <span class="season-tag">{event.end<today?"Finalizado":event.start>today?"Programado":"En curso por calendario"}</span></div></article>;
}
export function BadmintonPage(){
  const[discipline,setDiscipline]=useState<Discipline>("TEAM"),[tab,setTab]=useState<"ranking"|"calendar"|"history">("ranking");
  const[scope,setScope]=useState<"upcoming"|"china"|"all">("upcoming"),[country,setCountry]=useState("all"),[query,setQuery]=useState("");
  const[titleScope,setTitleScope]=useState<TitleScope>("all");
  const{result,loading,error,retry}=useApi<Data>("/api/reference/badminton",120000),data=result?.data;
  const today=new Date().toLocaleDateString("en-CA",{timeZone:"America/Argentina/Buenos_Aires"});
  const ranking=data?.rankings[discipline];
  const rows=(ranking?.rows||[]).filter(row=>(country==="all"||row.country_code===country)&&(!query||row.name.toLowerCase().includes(query.toLowerCase())));
  const events=priorityBWFEvents(data?.calendar||[],today,scope),honours=rankBWFHonours(data?.history.rows||[],titleScope);
  return <section class="sport-landing badminton-hub">
    <div class="view-heading"><div><span class="eyebrow">LATENTE · DEPORTES</span>
      <h1 class="sport-title-with-brand"><SportNavLogo slug="badminton" fallback="🏸"/> Bádminton</h1>
      <p>Rankings BWF, torneos de China y del mundo, calendario y campeones históricos.</p></div></div>
    <nav class="sports-tabs" aria-label="Secciones de bádminton">{([["ranking","Ranking mundial"],["calendar","Próximos torneos"],["history","Histórico"]] as const)
      .map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} class={tab===id?"active":""} onClick={()=>setTab(id)}>{label}</button>)}</nav>
    {loading&&<p role="status">Cargando bádminton…</p>}{error&&<p class="coverage-notice">No se pudo consultar BWF. <button onClick={retry}>Reintentar</button></p>}
    {data?.stale&&<p class="coverage-notice">Se conserva la última copia verificada de las secciones sin respuesta.
      {data.snapshot_at&&<span> · {date(data.snapshot_at)}</span>}</p>}
    {tab==="ranking"&&<>
      <div class="sports-tabs badminton-disciplines" role="group" aria-label="Disciplina de bádminton">{DISCIPLINES.map(([id,label])=>
        <button type="button" key={id} class={discipline===id?"active":""} aria-pressed={discipline===id} onClick={()=>setDiscipline(id)}>{label}</button>)}</div>
      <div class="badminton-ranking-tools"><label>País<select value={country} onChange={e=>setCountry(e.currentTarget.value)}>
        <option value="all">Todos los países</option><option value="CN">China</option>
        {[...new Map((ranking?.rows||[]).filter(row=>row.country_code&&row.country_code!=="CN").map(row=>[row.country_code,row.country])).entries()]
          .map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
        <label>Buscar jugador o selección<input value={query} onInput={e=>setQuery(e.currentTarget.value)} placeholder="Nombre del jugador o equipo" type="search"/></label></div>
      <h2 class="sport-section-title">Ranking mundial BWF · {DISCIPLINES.find(([id])=>id===discipline)?.[1]}</h2>
      {ranking?.date&&<p class="updated">Fecha del ranking: {date(ranking.date)} · Top 25 de la clasificación oficial.</p>}
      <div class="panel table-scroll badminton-ranking-table" role="region" tabIndex={0} aria-label="Clasificación BWF"><table>
        <thead><tr><th>#</th><th>{discipline==="TEAM"?"Selección":"Jugador / pareja"}</th><th>País</th><th>Puntos</th>{discipline!=="TEAM"&&<th>Torneos</th>}<th>Anterior</th></tr></thead>
        <tbody>{rows.map(row=><tr key={`${row.rank}:${row.name}`}><td>{row.rank}</td><th scope="row"><span class="badminton-ranking-name"><PlayerPicture player={row.players[0]}/><span data-no-translate>{row.name}</span></span></th>
          <td><SportCountryFlag code={row.country_code} name={row.country}/></td><td class="motogp-points">{row.points?.toLocaleString(uiLocale())??"—"}</td>
          {discipline!=="TEAM"&&<td>{row.tournaments??"—"}</td>}<td>{row.previous??"—"}</td></tr>)}</tbody></table></div>
      <div class="badminton-mobile-ranking">{rows.map(row=><article class="panel badminton-mobile-row" key={`${row.rank}:${row.name}`}><b>{row.rank}</b><PlayerPicture player={row.players[0]}/>
        <div><strong data-no-translate>{row.name}</strong><SportCountryFlag code={row.country_code} name={row.country}/></div>
        <div class="motogp-mobile-metric"><strong>{row.points?.toLocaleString(uiLocale())??"—"}</strong><small>Puntos</small></div></article>)}</div>
      {!loading&&!rows.length&&<p class="coverage-notice">No hay registros para este filtro.</p>}
      <p class="updated">El ranking conserva las posiciones oficiales. Los torneos disputados no equivalen a títulos ganados.</p>
      <a class="official-standings-link" href="https://bwfbadminton.com/rankings/" target="_blank" rel="noopener noreferrer">Consultar ranking mundial oficial ↗</a>
      <h2 class="sport-section-title">China · torneos destacados</h2><div class="motogp-calendar">{priorityBWFEvents(data?.calendar||[],today,"china")
        .map(event=><Tournament key={event.id} event={event} today={today}/>)}</div>
    </>}
    {tab==="calendar"&&<><h2 class="sport-section-title">Próximos torneos BWF · China primero</h2>
      <div class="sports-tabs" role="group" aria-label="Filtrar calendario">{([["upcoming","Próximos y en curso"],["china","China"],["all","Calendario completo"]] as const)
        .map(([id,label])=><button type="button" key={id} aria-pressed={scope===id} class={scope===id?"active":""} onClick={()=>setScope(id)}>{label}</button>)}</div>
      <div class="motogp-calendar">{events.map(event=><Tournament key={event.id} event={event} today={today}/>)}</div>
      {!loading&&!events.length&&<p class="coverage-notice">No hay torneos confirmados para esta selección.</p>}
      <article class="panel sport-intro"><h2>Próximos partidos</h2>
        {!!data?.upcoming_matches?.length?<div class="badminton-fixtures">{data.upcoming_matches.map(match=><article class="badminton-fixture" key={match.id}>
          <span class="eyebrow" data-no-translate>{match.tournament}</span><h3><span data-no-translate>{match.home}</span> · <span data-no-translate>{match.away}</span></h3>
          <p>{match.time_confirmed?new Date(match.start).toLocaleDateString(uiLocale(),{day:"numeric",month:"short",year:"numeric",timeZone:"America/Argentina/Buenos_Aires"}):date(match.start)} · {match.time_confirmed?new Date(match.start).toLocaleTimeString(uiLocale(),{hour:"2-digit",minute:"2-digit",timeZone:"America/Argentina/Buenos_Aires"}):"Horario por confirmar"}</p>
          {match.time_confirmed&&<small>Horario de Argentina (UTC−3)</small>}</article>)}</div>:
          <p>No hay próximos cruces con horario confirmados en la fuente conectada. Las fechas de los torneos no se presentan como partidos.</p>}
        {data?.fixtures_status==="temporarily_unavailable"&&<p class="coverage-notice">La fuente de próximos partidos no respondió. Se conserva la última agenda disponible.</p>}
        <a class="official-standings-link" href="https://match-centre.bwfbadminton.com/" target="_blank" rel="noopener noreferrer">Consultar cuadros y horarios oficiales ↗</a></article></>}
    {tab==="history"&&data?.history&&<><div class="view-heading"><div><span class="eyebrow">BWF · HISTÓRICO</span><h2>Selecciones con más campeonatos mundiales por equipos</h2>
      <p>Thomas Cup, Uber Cup y Sudirman Cup. Campeonatos finalizados hasta 2026.</p></div></div>
      <div class="sports-tabs" role="group" aria-label="Copas del histórico">{([["all","Las tres copas"],["thomas","Thomas Cup"],["uber","Uber Cup"],["sudirman","Sudirman Cup"]] as const)
        .map(([id,label])=><button key={id} type="button" class={titleScope===id?"active":""} aria-pressed={titleScope===id} onClick={()=>setTitleScope(id)}>{label}</button>)}</div>
      <div class="panel table-scroll" role="region" tabIndex={0} aria-label="Títulos mundiales por equipos BWF"><table><thead><tr><th>#</th><th>Selección</th><th>Thomas</th><th>Uber</th><th>Sudirman</th><th>Títulos</th></tr></thead>
        <tbody>{honours.map(row=><tr key={row.name}><td>{honours.findIndex(other=>other.titles===row.titles)+1}</td><th scope="row"><span class="badminton-ranking-name">
          <SportNavLogo slug="badminton" fallback="🏸"/><SportCountryFlag code={row.country_code} name={row.name}/></span></th>
          <td>{row.thomas}</td><td>{row.uber}</td><td>{row.sudirman}</td><td class="motogp-points">{row.titles}</td></tr>)}</tbody></table></div>
      <p class="updated">El total suma solamente estas tres copas de selecciones mayores; no incluye títulos individuales, Juegos Olímpicos ni torneos continentales.
        {" "}Verificado: {date(data.history.checked_at)}.</p><div class="individual-source-links">{data.history.sources.map(source=><a class="official-standings-link" href={source.url} key={source.url}
          target="_blank" rel="noopener noreferrer">{source.name} ↗</a>)}</div></>}
  </section>;
}
