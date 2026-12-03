import { useState } from "preact/hooks";
import { useApi } from "./api";
import { SportNavLogo } from "./sport-nav-logo";
import { SportCountryFlag as Country } from "./sport-country-flag";
import { uiLocale } from "./ui-locale";
import "./motogp.css";

type Rider = {rank:number|null;name:string;number?:number;country?:string;country_name?:string;
  team:string;constructor:string;points:number|null;wins:number|null;sprint_wins?:number|null;
  podiums?:number|null;time?:string|null;gap?:string|null;status?:string};
type Event = {id:string;name:string;start:string;date:string;country?:string;country_name?:string;
  circuit:string;code:string;status:string;date_time?:string;results?:Rider[];podium?:Rider[]};
type Champion = {year:number;category:string;name:string;country?:string;country_name?:string;
  team:string;constructor:string;points:number|null;wins:number|null;source:string};
type History = {from:number;through:number;checked_at:string;rows:Champion[];missing_seasons:unknown[]};
type Data = {available:boolean;season:number;drivers:Rider[];calendar:Event[];upcoming:Event[];
  last_race:Event|null;history:History;updated_at?:string;stale?:boolean;partial?:boolean;message?:string;
  checked_at?:string;calendar_updated_at?:string;standings_updated_at?:string;last_race_updated_at?:string;
  resource_errors?:Record<string,string>};
const date = (value:string) => new Date(value.slice(0,10)+"T12:00:00Z").toLocaleDateString(uiLocale(),
  {day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const MANUFACTURERS:Record<string,string>={Honda:"honda.svg",Yamaha:"yamaha.svg",Ducati:"ducati.svg","MV Agusta":"mv-agusta.png"};
function ManufacturerMark({name}:{name:string}){
  const[failed,setFailed]=useState(false);const file=MANUFACTURERS[name];
  return <span class="motogp-manufacturer" data-no-translate>{file&&!failed&&<img src={`/sports/motogp/${file}`} alt="" width="39" height="28"
    loading="lazy" onError={()=>setFailed(true)}/>}<span>{name||"—"}</span></span>;
}
function RiderIdentity({row}:{row:Rider}) {
  return <span class="motogp-identity"><span class="motogp-number">{row.number??"🏍"}</span>
    <span><strong data-no-translate>{row.name}</strong><small data-no-translate>{row.team}</small>
      <Country code={row.country} name={row.country_name}/></span></span>;
}
function RaceCard({event,last=false}:{event:Event;last?:boolean}) {
  return <article class="panel sport-intro motogp-race-card">
    <span class="eyebrow">{last?"ÚLTIMO GRAN PREMIO FINALIZADO":"PRÓXIMO GRAN PREMIO"}</span>
    <h2>{event.name}</h2><p>{date(event.date)} · {event.circuit}</p>
    <Country code={event.country} name={event.country_name}/>
    {last&&<div class="motogp-podium">{event.podium?.map(row=><div key={row.rank}>
      <b>{row.rank===1?"🏆":row.rank===2?"🥈":"🥉"}</b><span data-no-translate>{row.name}</span>
      <small data-no-translate>{row.team}</small></div>)}</div>}
    {!last&&<small>Fecha de carrera según el calendario oficial; los horarios pueden cambiar.</small>}
  </article>;
}
function Results({rows,race=false}:{rows:Rider[];race?:boolean}) {
  return <>
    <div class="panel table-scroll motogp-desktop" role="region" tabIndex={0} aria-label="Tabla de MotoGP">
      <table><thead><tr><th>#</th><th>Piloto</th><th>Equipo</th><th>Constructor</th>
        {race?<><th>Tiempo / diferencia</th><th>Puntos</th></>:<><th>Puntos</th><th>Victorias</th><th>Sprint</th></>}
      </tr></thead><tbody>{rows.map((row,i)=><tr key={row.name}>
        <td>{row.rank??"—"}</td><th scope="row"><RiderIdentity row={row}/></th>
        <td data-no-translate>{row.team||"—"}</td><td><ManufacturerMark name={row.constructor}/></td>
        {race?<><td>{row.rank===1?row.time:row.gap?`+${row.gap}`:row.time||row.status||"—"}</td>
          <td>{row.points??"—"}</td></>:<><td class="motogp-points">{row.points??"—"}</td>
          <td>{row.wins??"—"}</td><td>{row.sprint_wins??"—"}</td></>}
      </tr>)}</tbody></table>
    </div>
    <div class="motogp-mobile">{rows.map(row=><article class="panel motogp-mobile-row" key={row.name}>
      <b>{row.rank??"—"}</b><RiderIdentity row={row}/><div class="motogp-mobile-metric">
        <strong>{race?(row.rank===1?row.time:row.gap?`+${row.gap}`:row.time||row.status||"—"):row.points??"—"}</strong>
        <small>{race?"Tiempo / diferencia":"Puntos"}</small>
        {!race&&<small>{row.wins??"—"} victorias</small>}</div>
    </article>)}</div>
    {!rows.length&&<p class="coverage-notice">No hay clasificación oficial disponible para esta selección.</p>}
  </>;
}
function ChampionshipHistory({data}:{data:History}) {
  const [all,setAll]=useState(false);
  const ranking=new Map<string,{name:string;titles:number;country?:string;country_name?:string;constructors:string[]}>();
  for(const row of data.rows){const previous=ranking.get(row.name);
    ranking.set(row.name,{...row,titles:(previous?.titles||0)+1,constructors:[...new Set([...(previous?.constructors||[]),row.constructor].filter(Boolean))]});}
  const leaders=[...ranking.values()].sort((a,b)=>b.titles-a.titles||a.name.localeCompare(b.name)).slice(0,15);
  return <section class="motogp-history" id="motogp-history">
    <div class="view-heading"><div><span class="eyebrow">ARCHIVO · MOTOGP</span>
      <h2>🏆 Campeones históricos de la categoría reina</h2>
      <p>500cc hasta 2001 · MotoGP desde 2002. Solo campeonatos finalizados.</p></div></div>
    <h3>Pilotos con más títulos</h3>
    <div class="panel table-scroll"><table class="motogp-history-ranking"><thead><tr>
      <th>#</th><th>Piloto</th><th>País</th><th>Títulos</th></tr></thead><tbody>
      {leaders.map((row,i)=><tr key={row.name}><td>{leaders.findIndex(other=>other.titles===row.titles)+1}</td><th scope="row"><span data-no-translate>{row.name}</span><span class="motogp-history-brands">{row.constructors.map(name=><ManufacturerMark key={name} name={name}/>)}</span></th>
        <td><Country code={row.country} name={row.country_name}/></td><td>{row.titles}</td></tr>)}
    </tbody></table></div>
    <h3>Campeones por temporada</h3>
    <div class="panel table-scroll"><table><thead><tr><th>Año</th><th>Piloto campeón</th>
      <th>Categoría</th><th>Constructor</th><th>Puntos</th></tr></thead><tbody>
      {(all?data.rows:data.rows.slice(0,15)).map(row=><tr key={row.year}><td>{row.year}</td>
        <th scope="row"><span data-no-translate>{row.name}</span><Country code={row.country} name={row.country_name}/></th>
        <td>{row.category}</td><td><ManufacturerMark name={row.constructor||row.team}/></td><td>{row.points??"—"}</td>
      </tr>)}
    </tbody></table></div>
    <button class="f1-more-champions" type="button" aria-expanded={all} onClick={()=>setAll(!all)}>
      {all?"Ver últimas 15 temporadas":"Ver todos los campeones"}</button>
    <p class="updated">{data.from}–{data.through} · <span>Archivo verificado:</span> {date(data.checked_at)}.
      {" "}Los títulos de 125cc, 250cc, Moto2 y otras categorías no se suman a este ranking.
      {data.missing_seasons.length>0&&" Algunas temporadas requieren revisión."}</p>
    <a class="official-standings-link" href="https://www.motogp.com/en/stats" target="_blank" rel="noopener noreferrer">Archivo oficial MotoGP ↗</a>
  </section>;
}
export function MotoGPHistory() {
  const { result, loading, error, retry } = useApi<Data>("/api/reference/motogp", 0);
  const archive = result?.data.history;
  if (loading) return <p role="status">Cargando campeones de MotoGP…</p>;
  if (error || !archive?.rows.length) return <p class="coverage-notice">
    No se pudo cargar el archivo de MotoGP. <button type="button" onClick={retry}>Reintentar</button>
  </p>;
  return <ChampionshipHistory data={archive} />;
}

export function MotoGPPage() {
  const [season,setSeason]=useState(new Date().getFullYear());
  const [tab,setTab]=useState<"drivers"|"results"|"calendar">("drivers");
  const {result,loading,error,retry}=useApi<Data>(`/api/reference/motogp?season=${season}`,120000);
  const data=result?.data;
  return <section class="sport-landing motogp-page">
    <div class="view-heading"><div><span class="eyebrow">LATENTE · DEPORTES</span>
      <h1 class="sport-title-with-brand"><SportNavLogo slug="motogp" fallback="🏍️"/> MotoGP</h1>
      <p>Categoría reina · posiciones, Grandes Premios e historia</p></div>
      <label class="season-label">Temporada<select value={season} onChange={e=>setSeason(Number(e.currentTarget.value))}>
        {Array.from({length:12},(_,i)=>new Date().getFullYear()-i).map(year=><option key={year} value={year}>{year}</option>)}
      </select></label></div>
    <nav class="individual-related-sports" aria-label="Más deportes"><a href="#/sport/f1">Fórmula 1</a>
      <a href="#/sport/motogp" aria-current="page">MotoGP</a><a href="#/sport/tennis">Tenis</a></nav>
    {loading&&<p role="status">Cargando MotoGP…</p>}
    {error&&<p class="coverage-notice">No se pudo consultar MotoGP. <button onClick={retry}>Reintentar</button></p>}
    {data&&!data.available&&<p class="coverage-notice">{data.message}</p>}
    {data?.stale&&<p class="coverage-notice">La fuente oficial no pudo actualizar todos los datos. Cada sección conserva su última fecha verificada.</p>}
    <div class="motogp-race-highlights">{data?.upcoming[0]&&<RaceCard event={data.upcoming[0]}/>}
      {data?.last_race&&<RaceCard event={data.last_race} last/>}</div>
    {!!data?.upcoming.length&&<section class="panel sport-intro"><h2>Próximas carreras</h2><div class="motogp-upcoming">
      {data.upcoming.map(event=><article key={event.id}><Country code={event.country} name={event.country_name}/><div><strong>{event.name}</strong><small>{date(event.date)} · {event.circuit}</small></div></article>)}
    </div></section>}
    <div class="sports-tabs" role="group" aria-label="Secciones de MotoGP">
      {([["drivers","Pilotos"],["results","Última carrera"],["calendar","Calendario"]] as const).map(([id,label])=>
        <button type="button" key={id} class={tab===id?"active":""} aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}</button>)}
    </div>
    <h2 class="sport-section-title">{tab==="drivers"?"Campeonato de pilotos":tab==="results"?"Resultado del último GP":"Calendario oficial"} · {season}</h2>
    {data&&tab!=="calendar"&&<Results rows={tab==="drivers"?data.drivers:data.last_race?.results||[]} race={tab==="results"}/>}
    {data&&tab==="calendar"&&<div class="motogp-calendar">{data.calendar.map(event=><article class="panel sport-intro" key={event.id}>
      <span class="eyebrow">{event.status==="FINISHED"?"Finalizado":"Programado"}</span><h3>{event.name}</h3>
      <p>{date(event.start)} — {date(event.date)}</p><p>{event.circuit}</p><Country code={event.country} name={event.country_name}/>
    </article>)}</div>}
    {data?.resource_errors?.last_race&&<p class="coverage-notice">El resultado de la última carrera no está disponible temporalmente.</p>}
    {data&&<p class="updated"><span>Datos verificados:</span> {(() => {
      const stamp=(tab==="calendar"?data.calendar_updated_at:tab==="drivers"?data.standings_updated_at:data.last_race_updated_at)||data.updated_at;
      return stamp?new Date(stamp).toLocaleString(uiLocale()):"Fecha no disponible";
    })()}</p>}
    <a class="official-standings-link" href={`https://www.motogp.com/en/world-standing/${season}/motogp/championship-standings`}
      target="_blank" rel="noopener noreferrer">Posiciones oficiales MotoGP ↗</a>
    {data?.history&&<ChampionshipHistory data={data.history}/>}
  </section>;
}
