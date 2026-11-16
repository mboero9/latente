import { useState } from "preact/hooks";
import { useApi } from "./api";
import { TeamMark } from "./team-mark";
import type { League, Scorer, Standing } from "./types";
import {
  availableFootballFeaturedLeagues, selectedFootballGroup,
  type FootballFeaturedLeague,
} from "./football-featured-leagues";
import "./football-league-dashboard.css";

type FootballView="standings"|"scorers";
const viewHref=(view:FootballView,id:number)=>"#/"+(view==="standings"?"table":"scorers")+"/"+id;
const selectedName=(league:League,featured:FootballFeaturedLeague|undefined)=>
  featured?.label||league.name;

/** Stable league crest URL from the same API-Sports asset host used by
 * Latente's existing LeagueLogo. Plain initials are shown on image failure,
 * never a misleading country flag or a broken-image placeholder.
 */
function LeagueBadge({id,label}:{id:number;label:string}){
  const [failed,setFailed]=useState(false);
  const acronym=label.split(/\s+/).filter(x=>x.length>2)
    .slice(0,2).map(x=>x[0].toUpperCase()).join("") || "⚽";
  return <span class="football-league-logo" aria-hidden="true">
    {failed ? <span class="football-league-logo-fallback">{acronym}</span>
      : <img src={`https://media.api-sports.io/football/leagues/${id}.png`}
          alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={()=>setFailed(true)}/>}
  </span>;
}

function RankTeam({standing}:{standing:Standing}){
  const team=standing.team;
  return <span class="football-dashboard-identity">
    <TeamMark name={team.name} sport="football" teamId={team.id}/>
    <a href={"#/team/"+team.id} data-no-translate>{team.name}</a>
  </span>;
}

export function FootballLeagueDashboard({leagues,compact=false,initialView="standings"}:{
  leagues:League[];compact?:boolean;initialView?:FootballView;
}){
  const groups=availableFootballFeaturedLeagues(leagues);
  const all=groups.flatMap(group=>group.entries);
  const [view,setView]=useState<FootballView>(initialView);
  const [selectedId,setSelectedId]=useState(128);
  const [seasonOverride,setSeasonOverride]=useState<number|null>(null);
  const [groupChoice,setGroupChoice]=useState("");
  const featured=all.find(item=>item.id===selectedId)||all[0];
  const league=leagues.find(item=>item.id===featured?.id);
  const availableSeasons=league
    ? [...new Set([league.season,...(league.loaded_seasons||[])])].sort((a,b)=>b-a)
    : [];
  const season=seasonOverride!==null&&availableSeasons.includes(seasonOverride)
    ? seasonOverride:league?.season;
  const endpoint=league&&season
    ? "/api/leagues/"+league.id+"/"+(view==="standings"?"standings":"scorers")+"?season="+season
    : null;
  // Only the selected league and tab are queried. The buttons never trigger
  // requests for every league at once, preserving provider/cache budgets.
  const {result,loading,error,retry}=useApi<Standing[]|Scorer[]>(endpoint,120000);
  const standings=view==="standings"?(result?.data||[]) as Standing[]:[];
  const scorers=view==="scorers"?(result?.data||[]) as Scorer[]:[];
  const standingGroups=[...new Set(standings.map(row=>row.group||"General"))]
    .sort((a,b)=>a.localeCompare(b,"es"));
  const group=selectedFootballGroup(standingGroups,groupChoice,league?.id===128&&season===2026);
  const filteredStandings=standings.filter(row=>(row.group||"General")===group)
    .sort((a,b)=>a.rank-b.rank);
  const displayedStandings=compact?filteredStandings.slice(0,6):filteredStandings;
  const displayedScorers=compact?scorers.slice(0,6):scorers;

  const setLeague=(id:number)=>{
    setSelectedId(id);
    setSeasonOverride(null);
    setGroupChoice("");
  };
  const chooseView=(next:FootballView)=>{
    setView(next);
    setGroupChoice("");
  };
  return <section class={"football-league-dashboard"+(compact?" is-home":" is-full")}
    id={compact?"football-home-tables":"football-league-tables"}
    aria-label="Fútbol: posiciones y goleadores por liga">
    <div class="football-dashboard-heading">
      <div>
        <span class="eyebrow">FÚTBOL · LIGAS DE ARGENTINA, EUROPA Y AMÉRICA</span>
        <h2>Posiciones y goleadores del fútbol</h2>
        <p>Elegí una liga para ver su clasificación y sus máximos goleadores.</p>
      </div>
      <span aria-hidden="true" class="football-dashboard-ball">⚽</span>
    </div>
    <nav class="football-dashboard-modes" aria-label="Elegir estadísticas de fútbol">
      {compact ? <>
        <button type="button" class={view==="standings"?"active":""}
          aria-pressed={view==="standings"} onClick={()=>chooseView("standings")}>📊 Posiciones fútbol</button>
        <button type="button" class={view==="scorers"?"active":""}
          aria-pressed={view==="scorers"} onClick={()=>chooseView("scorers")}>⚽ Goleadores fútbol</button>
      </> : <>
        <a href="#/football/standings" class={view==="standings"?"active":""}
          aria-current={view==="standings"?"page":undefined}>📊 Posiciones fútbol</a>
        <a href="#/football/scorers" class={view==="scorers"?"active":""}
          aria-current={view==="scorers"?"page":undefined}>⚽ Goleadores fútbol</a>
      </>}
    </nav>
    {groups.length ? <div class="football-dashboard-regions">
      {groups.map(section=><div class="football-dashboard-region" key={section.name}>
        <h3>{section.name}</h3>
        <div class="football-dashboard-leagues" role="group"
          aria-label={"Ligas de "+section.name}>
          {section.entries.map(item=><button type="button" key={item.id}
            class={"football-league-3d"+(featured?.id===item.id?" active":"")}
            aria-pressed={featured?.id===item.id}
            onClick={()=>setLeague(item.id)}>
            <LeagueBadge id={item.id} label={item.label}/>
            <span>{item.label}</span>
          </button>)}
        </div>
      </div>)}
    </div> : <p class="coverage-notice">Todavía no hay ligas principales sincronizadas en el catálogo.</p>}

    {league && <div class="football-dashboard-results">
      <div class="football-dashboard-result-head">
        <div>
          <h3>{view==="standings"?"Tabla de posiciones":"Tabla de goleadores"} · <span data-no-translate>
            {selectedName(league,featured)}</span></h3>
          <small>{league.country} · Temporada {season}</small>
        </div>
        {!compact&&availableSeasons.length>1&&<label class="football-dashboard-season">
          Temporada
          <select value={season} onChange={e=>{setSeasonOverride(Number(e.currentTarget.value));setGroupChoice("");}}>
            {availableSeasons.map(year=><option value={year} key={year}>{year}</option>)}
          </select>
        </label>}
      </div>
      {view==="standings"&&standingGroups.length>1&&
        <div class="football-dashboard-groups" role="group" aria-label="Elegir grupo o fase">
          {standingGroups.map(name=><button type="button" key={name}
            class={group===name?"selected":""} aria-pressed={group===name}
            onClick={()=>setGroupChoice(name)}>{name}</button>)}
        </div>}
      {error ? <div class="coverage-notice" role="alert">
        No se pudo cargar la tabla: {error}{" "}
        <button type="button" onClick={retry}>Reintentar</button>
      </div> : loading ? <p class="coverage-notice" role="status">Cargando estadísticas de la liga…</p>
      : view==="standings" ? displayedStandings.length ? <div class="football-dashboard-scroll"
          role="region" tabIndex={0} aria-label={"Posiciones de "+league.name}>
        <table>
          <thead><tr><th>#</th><th>Club</th><th>PJ</th><th>G</th>
            {!compact&&<><th>E</th><th>P</th><th>DG</th></>}<th>PTS</th></tr></thead>
          <tbody>{displayedStandings.map(row=><tr key={row.team.id+":"+row.group}>
            <td>{row.rank}</td>
            <th scope="row"><RankTeam standing={row}/></th>
            <td>{row.played}</td><td>{row.won}</td>
            {!compact&&<><td>{row.drawn}</td><td>{row.lost}</td><td>{row.difference}</td></>}
            <td class="football-dashboard-total">{row.points}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p class="coverage-notice">
        {result?.meta.coverage===false
          ?"La fuente no ofrece posiciones para esta liga o temporada."
          :"Todavía no hay posiciones sincronizadas de esta liga y temporada."}
      </p> : displayedScorers.length ? <div class="football-dashboard-scroll"
        role="region" tabIndex={0} aria-label={"Goleadores de "+league.name}>
        <table>
          <thead><tr><th>#</th><th>Jugador / club</th><th>Goles</th>
            <th>Asist.</th><th>PJ</th></tr></thead>
          <tbody>{displayedScorers.map(row=><tr key={row.player_id+":"+row.team.id}>
            <td>{row.rank}</td>
            <th scope="row"><span class="football-dashboard-identity">
              <TeamMark name={row.team.name} sport="football" teamId={row.team.id}/>
              <span class="football-dashboard-player"><strong data-no-translate>{row.name}</strong>
                <a href={"#/team/"+row.team.id} data-no-translate>{row.team.name}</a>
              </span>
            </span></th>
            <td class="football-dashboard-total">{row.goals}</td>
            <td>{row.assists??"—"}</td><td>{row.appearances??"—"}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p class="coverage-notice">
        {result?.meta.quality_issue
          ? "Tabla de goleadores temporalmente oculta: " + result.meta.quality_issue + "."
          : result?.meta.coverage===false
          ?"El proveedor no cubre los goleadores de esta competición."
          :"Todavía no hay goleadores sincronizados para esta liga y temporada."}
      </p>}
      {result?.meta.provisional&&<p class="coverage-notice" role="note">
        {view==="standings"?"Posiciones":"Goleadores"} parciales, no oficiales:
        calculados con {result.meta.matches_used??0} partidos importados. Pueden faltar equipos o jugadores.</p>}
      {result?.meta.recent_results_pending&&!result.meta.provisional&&<p class="coverage-notice">
        Hay resultados recientes pendientes de incorporarse a esta clasificación.</p>}
      {result?.meta.stale&&<p class="coverage-notice">Se muestra la última actualización válida.</p>}
      {view==="standings"&&league.id===128&&season===2026&&!/clausura|apertura/i.test(group)&&
        filteredStandings.length>0&&<p class="coverage-notice">
          La fuente no identifica esta zona como Apertura o Clausura.
          Consultá la fase correspondiente en la tabla completa.</p>}
      <div class="football-dashboard-footer">
        <a class="football-dashboard-more" href={viewHref(view,league.id)}>
          {view==="standings"?"Ver posiciones completas":"Ver goleadores completos"} <span aria-hidden="true">↗</span>
        </a>
        <a href={viewHref(view==="standings"?"scorers":"standings",league.id)}>
          {view==="standings"?"Ver goleadores de esta liga":"Ver posiciones de esta liga"}
        </a>
      </div>
      {result?.meta.updated_at&&<small class="football-dashboard-updated">
        Datos de Latente · {new Date(result.meta.updated_at).toLocaleString("es-AR")}
      </small>}
    </div>}
  </section>;
}
