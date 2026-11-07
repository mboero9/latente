import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import { IdentityImage } from "./identity-image";
import { TeamMark } from "./team-mark";
import { uiLocale } from "./ui-locale";
import { nbaTeamBySection } from "./nba-team-links";
import "./nba-hub.css";

type Team = {id:string;name:string;logo?:string;abbreviation?:string};
type Title = Team & {rank:number;titles:number;years:number[]};
type Ring = {name:string;rank:number;rings:number;teams:string};
type Records<T> = {rows:T[];source:string;through:number;note:string};
type History = {available:boolean;titles:Records<Title>;rings:Records<Ring>};
type Scorers = {available:boolean;rows:{id:string;name:string;rank:number;points:number;active:boolean}[];
  updated_at:string;source:string;scope:string;snapshot?:boolean;stale?:boolean};
type Athlete = {id:string;name:string;photo?:string;position:string;jersey?:string;
  age?:number;height?:string;weight?:string;status?:string;points?:string;minutes?:string};
type Profile = {available:boolean;team:Team & {city?:string;venue?:string;coach?:string;
  record?:string;standing?:string;points_for?:number;points_against?:number;titles:number;title_years:number[]};
  athletes:Athlete[];season?:string;partial?:boolean;stale?:boolean;updated_at?:string;source:string};
type Game = {id:string;name:string;date:string;state:string};
type Lineup = {available:boolean;starters:Athlete[];game?:Game;next_game?:Game;message?:string;
  source?:string;updated_at?:string;stale?:boolean};
const playerStatus = (value?:string) => ({Active:"Activo",Out:"Fuera",DayToDay:"Día a día",Questionable:"En duda",Inactive:"Inactivo"} as Record<string,string>)[value||""]||value||"—";
const number = (value:number) => value.toLocaleString(uiLocale());
function date(value:string, time=false) {
  return new Intl.DateTimeFormat(uiLocale(), {timeZone:"America/Argentina/Buenos_Aires",
    day:"2-digit",month:"short",year:"numeric",...(time?{hour:"2-digit",minute:"2-digit"} as const:{})
  }).format(new Date(value));
}
function Source({href}:{href:string}) {
  return <a href={href} target="_blank" rel="noopener noreferrer">Fuente ↗</a>;
}
function PlayerPhoto({athlete}:{athlete:Athlete}) {
  return <span class="nba-player-photo"><IdentityImage sources={[athlete.photo]}
    alt={`Foto de ${athlete.name}`} width={44} height={44}
    fallback={<span aria-hidden="true">{athlete.name.split(" ").slice(0,2).map(n=>n[0]).join("")}</span>}/></span>;
}

export function NBAHistory() {
  const [tab,setTab]=useState<"titles"|"points"|"rings">("titles");
  const [expanded,setExpanded]=useState(false);
  const {result,loading,error,retry}=useApi<History>("/api/nba/history",86400000);
  const points=useApi<Scorers>(tab==="points"?"/api/nba/scorers":null,21600000);
  const data=result?.data, scoring=points.result?.data;
  const isLoading=tab==="points"?points.loading:loading;
  const failed=tab==="points"?points.error:error;
  const rows=tab==="titles"?data?.titles.rows:tab==="rings"?data?.rings.rows:scoring?.rows;
  const visible=expanded?rows:rows?.slice(0,tab==="rings"?13:10);
  const selected=tab==="titles"?data?.titles:tab==="rings"?data?.rings:undefined;
  const title=tab==="titles"?"Equipos con más campeonatos":tab==="points"?"Máximos anotadores históricos":"Jugadores con más anillos";
  return <section class="nba-section" id="nba-history" aria-labelledby="nba-history-title">
    <div class="nba-section-heading"><span class="eyebrow">NBA · HISTORIA</span>
      <h2 id="nba-history-title">Estadísticas históricas NBA</h2>
      <p>Los grandes récords de la liga, con el alcance de cada estadística.</p></div>
    <div class="nba-tabs" role="group" aria-label="Estadísticas históricas NBA">
      {([ ["titles","Más campeonatos"],["points","Más puntos"],["rings","Más anillos"] ] as const).map(([key,label])=>
        <button type="button" key={key} aria-pressed={tab===key} class={tab===key?"active":""}
          onClick={()=>{setTab(key);setExpanded(false);}}>{label}</button>)}
    </div>
    <div class="panel nba-record-panel">
      <h3>{title}</h3>
      <p class="updated">{tab==="points"?"Temporada regular NBA · no incluye playoffs ni ABA":
        tab==="titles"?"Franquicias actuales · títulos BAA/NBA desde 1947":"Campeonatos ganados como jugador · empates incluidos"}</p>
      {isLoading?<p role="status">Cargando estadísticas…</p>:
        failed||!rows?.length?<p class="coverage-notice">No se pudieron cargar las estadísticas.
          <button type="button" onClick={tab==="points"?points.retry:retry}>Reintentar</button></p>:
        <div class="table-scroll nba-table-scroll" role="region" aria-label={title} tabIndex={0}>
          <table class="nba-record-table"><thead><tr><th scope="col">#</th>
            <th scope="col">{tab==="titles"?"Equipo":"Jugador"}</th>
            <th scope="col">{tab==="titles"?"Títulos":tab==="points"?"Puntos":"Anillos"}</th>
            <th scope="col">{tab==="titles"?"Años campeón":tab==="points"?"Estado":"Equipos campeones"}</th>
          </tr></thead><tbody>
            {tab==="titles"&&(visible as Title[]).map(row=><tr key={row.id}>
              <td>{row.rank}</td><th scope="row"><span class="nba-team-name"><TeamMark name={row.name} logo={row.logo} sport="nba"/><span data-no-translate>{row.name}</span></span></th>
              <td class="nba-record-number">{row.titles}</td><td class="nba-title-years">{row.years.length?<>
                <span>{row.years.slice(-3).join(" · ")}</span>
                {row.years.length>3&&<details><summary>Ver todos los años</summary><p>{row.years.join(" · ")}</p></details>}
              </>:"Sin títulos"}</td>
            </tr>)}
            {tab==="points"&&(visible as Scorers["rows"]).map(row=><tr key={row.id}>
              <td>{row.rank}</td><th scope="row"><span data-no-translate>{row.name}</span></th>
              <td class="nba-record-number">{number(row.points)}</td><td><span class={row.active?"nba-active":""}>{row.active?"Activo":"Retirado"}</span></td>
            </tr>)}
            {tab==="rings"&&(visible as Ring[]).map(row=><tr key={row.name}>
              <td>{row.rank}</td><th scope="row"><span data-no-translate>{row.name}</span></th>
              <td class="nba-record-number">{row.rings}</td><td class="nba-title-years"><span data-no-translate>{row.teams}</span></td>
            </tr>)}
          </tbody></table>
        </div>}
      {!!rows?.length&&tab!=="rings"&&rows.length>10&&<button type="button" class="us-feature-more" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        {expanded?"Ver los primeros diez":tab==="titles"?"Ver los 30 equipos":"Ver los 25 anotadores"}</button>}
      {selected&&<p class="updated nba-source-note">{selected.note} <span>Hasta las Finales de {selected.through}.</span> <Source href={selected.source}/></p>}
      {tab==="points"&&scoring&&<p class="updated nba-source-note">
        {scoring.snapshot?"Registro de respaldo verificado":"Actualización de NBA Stats"}: {date(scoring.updated_at,true)} (ARG).
        {scoring.stale&&" Se conserva la última información verificada; los jugadores activos pueden sumar nuevos puntos."} <Source href={scoring.source}/>
      </p>}
    </div>
  </section>;
}

export function NBATeams() {
  const {result,loading,error,retry}=useApi<{available:boolean;rows:Team[];season?:string}>("/api/nba/teams",21600000);
  const [selected,setSelected]=useState("");
  const teams=result?.data.rows||[];
  useEffect(()=>{if(!selected&&teams.length)setSelected(teams.find(t=>t.id==="2")?.id||teams[0].id);},[teams,selected]);
  return <section class="nba-section" id="nba-teams" aria-labelledby="nba-teams-title">
    <div class="nba-section-heading"><span class="eyebrow">NBA · EQUIPOS</span>
      <h2 id="nba-teams-title">Equipos, planteles y quintetos</h2>
      <p>Elegí una franquicia para consultar su ficha y todos sus jugadores.</p></div>
    {loading?<p role="status">Cargando equipos…</p>:error?<p class="coverage-notice">No se pudieron cargar los equipos. <button type="button" onClick={retry}>Reintentar</button></p>:
      <label class="nba-team-selector">Equipo NBA
        <select value={selected} onChange={event=>setSelected(event.currentTarget.value)}>
          {teams.map(team=><option value={team.id} key={team.id}>{team.name}</option>)}
        </select><small>{teams.length} equipos · ESPN {result?.data.season||""}</small>
      </label>}
    {selected&&<NBATeamProfile key={selected} id={selected}/>}
  </section>;
}

export function NBATeamPage({section}:{section:string}) {
  const team=nbaTeamBySection(section);
  return <section class="sport-landing nba-section nba-team-page">
    <a class="official-standings-link" href="#/sport/nba">← Volver a NBA</a>
    {team?<>
      <div class="view-heading"><div><span class="eyebrow">NBA · FICHA DEL EQUIPO</span>
        <h1 data-no-translate>{team.name}</h1>
        <p>Información del equipo, plantel completo y último quinteto confirmado.</p>
      </div></div>
      <NBATeamProfile key={team.id} id={team.id}/>
    </>:<p class="coverage-notice">Equipo NBA no disponible.</p>}
  </section>;
}

function NBATeamProfile({id}:{id:string}) {
  const {result,loading,error,retry}=useApi<Profile>(`/api/nba/teams/${id}`,3600000);
  const {result:lineupResult,loading:lineupLoading,error:lineupError,retry:retryLineup}=useApi<Lineup>(`/api/nba/teams/${id}/lineup`,300000);
  const data=result?.data, team=data?.team, lineup=lineupResult?.data;
  if(loading)return <p role="status">Cargando ficha y plantel…</p>;
  if(error||!data?.available||!team)return <p class="coverage-notice">No hay una ficha de equipo disponible. <button type="button" onClick={retry}>Reintentar</button></p>;
  return <div class="nba-team-profile">
    <article class="panel nba-team-card">
      <div class="nba-team-card-heading"><TeamMark name={team.name} logo={team.logo} sport="nba"/>
        <div><span class="eyebrow">{data.season||"Plantel actual"}</span><h3><span data-no-translate>{team.name}</span></h3>
          {team.standing&&<p data-no-translate>{team.standing}</p>}</div></div>
      <dl class="nba-team-facts">
        <div><dt>Ciudad</dt><dd data-no-translate>{team.city||"No informada"}</dd></div>
        <div><dt>Estadio</dt><dd data-no-translate>{team.venue||"No informado"}</dd></div>
        <div><dt>Entrenador</dt><dd data-no-translate>{team.coach||"No informado"}</dd></div>
        <div><dt>Récord de temporada</dt><dd>{team.record||"Pendiente"}</dd></div>
        <div><dt>Campeonatos NBA</dt><dd>{team.titles}</dd></div>
        <div><dt>Puntos por partido</dt><dd>{team.points_for!=null?team.points_for.toFixed(1):"—"}</dd></div>
        <div><dt>Puntos recibidos por partido</dt><dd>{team.points_against!=null?team.points_against.toFixed(1):"—"}</dd></div>
      </dl>
      {team.title_years.length>0&&<p class="updated">Años campeón: {team.title_years.join(" · ")}</p>}
    </article>
    <article class="panel nba-lineup-panel">
      <div class="nba-lineup-heading"><h3>Último quinteto confirmado</h3>{lineup?.game?.state==="in"&&<span class="nba-active">En vivo</span>}</div>
      {lineupLoading?<p role="status">Consultando quinteto…</p>:lineupError?<p class="coverage-notice">No se pudo consultar el quinteto. <button type="button" onClick={retryLineup}>Reintentar</button></p>:
        lineup?.available&&lineup.starters.length===5?<>
          <p class="updated"><span data-no-translate>{lineup.game?.name}</span>{lineup.game&&<> · {date(lineup.game.date,true)} (ARG)</>}</p>
          <div class="nba-starting-five">{lineup.starters.map(player=><div class="nba-starter" key={player.id}>
            <PlayerPhoto athlete={player}/><strong data-no-translate>{player.name}</strong>
            <small>{player.position||"—"}{player.points!=null?` · ${player.points} pts`:""}</small>
          </div>)}</div>
          <p class="updated">Titulares publicados en el box score de este partido. El quinteto puede cambiar en el siguiente encuentro. {lineup.source&&<Source href={lineup.source}/>}</p>
        </>:<p class="coverage-notice">{lineup?.message||"Quinteto titular pendiente de confirmación de ESPN."}</p>}
      {lineup?.stale&&<p class="updated">Se conserva el último quinteto verificado.</p>}
      {lineup?.next_game&&<div class="nba-next-game"><span class="eyebrow">PRÓXIMO PARTIDO</span>
        <strong data-no-translate>{lineup.next_game.name}</strong><span>{date(lineup.next_game.date,true)} (ARG)</span></div>}
    </article>
    <article class="panel nba-roster-panel"><h3>Plantel completo {data.season&&<>· {data.season}</>}</h3>
      {data.athletes.length?<div class="table-scroll nba-table-scroll" role="region" aria-label={`Plantel de ${team.name}`} tabIndex={0}>
        <table class="nba-roster-table"><thead><tr><th scope="col">#</th><th scope="col">Jugador</th><th scope="col">Posición</th><th scope="col">Edad</th><th scope="col">Altura</th><th scope="col">Estado</th></tr></thead>
          <tbody>{data.athletes.map(player=><tr key={player.id}><td>{player.jersey||"—"}</td>
            <th scope="row"><span class="nba-roster-name"><PlayerPhoto athlete={player}/><span data-no-translate>{player.name}</span></span></th>
            <td>{player.position||"—"}</td><td>{player.age??"—"}</td><td>{player.height||"—"}</td><td>{playerStatus(player.status)}</td>
          </tr>)}</tbody></table></div>:<p class="coverage-notice">El plantel no está disponible en este momento.</p>}
      <p class="updated">PG: base · SG: escolta · SF: alero · PF: ala-pívot · C: pívot. G/F indican posiciones generales publicadas por ESPN.</p>
      <p class="updated nba-source-note">{data.updated_at&&<>Consulta: {date(data.updated_at,true)} (ARG). </>}
        {(data.partial||data.stale)&&"Cobertura parcial; algunos datos pueden estar pendientes de actualización. "}<Source href={data.source}/></p>
    </article>
  </div>;
}
