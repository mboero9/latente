import { uiLocale } from "./ui-locale";
import {useState} from "preact/hooks";
import {useApi} from "./api";
import {leagueHonours,useUpdatedLeagueHonours} from "./league-honours";
import type {League, Match, Standing, Scorer} from "./types";

/** Six important continental cups, confirmed API-Football league IDs. */
export const INTERNATIONAL_CUP_IDS = new Set([13,11,2,3,848,16]);

type Recent = {recent:Match[];upcoming:Match[]};
const day = (date:string) => new Date(date).toLocaleDateString(uiLocale(),
  {day:"2-digit",month:"short",timeZone:"America/Argentina/Buenos_Aires"});
function MatchList({games,upcoming}:{games:Match[];upcoming:boolean}) {
 if (!games.length) return <p class="updated">Todavía no hay {upcoming?
   "encuentros futuros confirmados":"marcadores finales registrados"} para esta edición.</p>;
 return <div class="intlcup-match-list">{games.slice(0,8).map(m=>
   <a class="intlcup-match" href={`#/match/${m.id}`} key={m.id}>
    <span class="intlcup-match-date">{day(m.kickoff)}</span>
    <strong class="intlcup-team" title={m.home.name}><span data-no-translate>{m.home.name}</span></strong>
    <span class="intlcup-match-score">{upcoming?"vs":
      (m.home_goals==null||m.away_goals==null?"—":`${m.home_goals} : ${m.away_goals}`)}</span>
    <strong class="intlcup-team" title={m.away.name}><span data-no-translate>{m.away.name}</span></strong>
    <span class="intlcup-match-next" aria-hidden="true">›</span>
   </a>)}</div>;
}
export function InternationalCupOverview({league}:{league:League}) {
 const [season,setSeason]=useState(league.season);
 const recent=useApi<Recent>(`/api/leagues/${league.id}/recent?season=${season}`,120000);
 const tables=useApi<Standing[]>(`/api/leagues/${league.id}/standings?season=${season}`,120000);
 const scorers=useApi<Scorer[]>(`/api/leagues/${league.id}/scorers?season=${season}`,120000);
 const honours=useUpdatedLeagueHonours(league.id,leagueHonours(league.id));
 const currentResults=recent.result?.data.recent||[];
 const nextGames=recent.result?.data.upcoming||[];
 const positions=tables.result?.data||[];
 const players=scorers.result?.data||[];
 const groups=[...new Set(positions.map(row=>row.group))];
 const seasons=[...new Set([league.season,...(league.loaded_seasons||[])])]
   .sort((a,b)=>b-a);
 const lastHonour=honours?.champions[0];
 return <section class="intlcup-overview" aria-label={`Información verificada de ${league.name}`}>
   <div class="view-heading intlcup-heading"><div>
    <span class="eyebrow">COPAS INTERNACIONALES · INFORMACIÓN REAL</span>
    <h1>{league.name}</h1>
    <p>Resultados, calendario, tablas, goleadores y campeones de fuentes verificadas.</p>
   </div>
   <label class="season-label">Temporada
    <select value={season} onChange={e=>setSeason(Number(e.currentTarget.value))}>
     {seasons.map(y=><option key={y} value={y}>{y}{y===league.season?" · actual":""}</option>)}
    </select>
   </label></div>
   <div class="intlcup-navigation" role="navigation" aria-label="Secciones de esta copa">
    <a href={`#/fixtures/${league.id}`}>Todos los partidos ↗</a>
    <a href={`#/table/${league.id}`}>Clasificación ↗</a>
    <a href={`#/scorers/${league.id}`}>Goleadores ↗</a>
    <a href={`#/bracket/${league.id}`}>Cuadro eliminatorio ↗</a>
    <a href={`#/history/${league.id}`}>Históricos ↗</a>
   </div>
   {honours&&lastHonour&&<article class="panel intlcup-last-winner">
     <div><span class="eyebrow">🏆 ÚLTIMO CAMPEÓN CONTRASTADO</span>
      <h2>{lastHonour.winner} <small>· {lastHonour.edition}</small></h2>
      <p>El campeón de una edición anterior no indica quién lidera la actual.</p></div>
     <a href={honours.source} target="_blank" rel="noopener noreferrer">
      Fuente oficial ↗</a>
    </article>}
   <div class="intlcup-dashboard">
    <article class="panel intlcup-results"><div class="panel-top"><h2>Últimos resultados</h2>
      <span class="season-tag">{season}</span></div>
     {recent.loading?<p>Cargando partidos reales…</p>:recent.error?
       <p>El archivo no respondió; probá de nuevo más tarde.</p>:
       <MatchList games={currentResults} upcoming={false}/>}
    </article>
    <article class="panel intlcup-upcoming"><div class="panel-top"><h2>Próximos partidos</h2>
      <span class="season-tag">{season}</span></div>
     {recent.loading?<p>Cargando calendario…</p>:recent.error?
       <p>No se pudo cargar el calendario.</p>:
       <MatchList games={nextGames} upcoming/>}
    </article>
   </div>
   <div class="intlcup-dashboard">
    <article class="panel intlcup-standings"><div class="panel-top"><h2>Clasificación</h2>
      <a href={`#/table/${league.id}`}>Tabla completa ↗</a></div>
     {tables.loading?<p>Consultando tablas…</p>:tables.error?
       <p>No se pudo consultar la clasificación.</p>:
       positions.length?<><p class="coverage-notice">
         {tables.result?.meta.provisional?"Tabla parcial, NO oficial.":
          "Posiciones importadas del proveedor."} En torneos eliminatorios
         pueden no existir tablas por grupos.
       </p>
       {groups.slice(0,3).map(group=><section key={group} class="intlcup-standings-group">
        <h3>{group}</h3><div class="intlcup-table-scroll" tabIndex={0} role="region"
          aria-label={`Clasificación ${group}`}>
         <table><thead><tr><th>#</th><th>Club</th><th>PJ</th><th>Pts.</th></tr></thead>
          <tbody>{positions.filter(r=>r.group===group).slice(0,6).map(r=><tr
            key={r.team.id}><td>{r.rank}</td>
            <th scope="row"><span data-no-translate>{r.team.name}</span></th><td>{r.played}</td><td>{r.points}</td>
          </tr>)}</tbody></table></div>
       </section>)}</>:
       <p class="coverage-notice">Aún no se importó una tabla confirmada para esta
        edición. En copas de eliminación directa puede no haber clasificación:
        revisá el cuadro de partidos reales.</p>}
    </article>
    <article class="panel intlcup-scorers"><div class="panel-top"><h2>Goleadores</h2>
      <a href={`#/scorers/${league.id}`}>Ver ranking ↗</a></div>
     {scorers.loading?<p>Consultando goleadores…</p>:scorers.error?
       <p>No se pudieron obtener los goleadores.</p>:
       players.length?<><p class="coverage-notice">
        {scorers.result?.meta.provisional?
          "Ranking incompleto calculado solo con eventos verificados.":
          "Ranking importado del proveedor según su cobertura por temporada."}</p>
        <div class="intlcup-table-scroll" tabIndex={0} role="region"
          aria-label="Máximos goleadores de esta copa">
         <table><thead><tr><th>#</th><th>Jugador</th><th>Club</th><th>Goles</th></tr></thead>
          <tbody>{players.slice(0,8).map(x=><tr key={x.player_id}>
           <td>{x.rank}</td><th scope="row">{x.name}</th><td><span data-no-translate>{x.team.name}</span></td>
           <td><strong>{x.goals}</strong></td>
          </tr>)}</tbody></table></div></>:
       <p class="coverage-notice">Aún no hay goleadores confirmados por la API
        para esta edición. No se asignan goles sin estadísticas verificadas.</p>}
    </article>
   </div>
   <div class="intlcup-footer">
    {honours&&<><h2>Campeones anteriores · {honours.trophy}</h2>
     <div class="intlcup-winners">
      {honours.champions.slice(0,5).map(x=><div key={x.edition}>
       <span>{x.edition}</span><strong>{x.winner}</strong></div>)}
     </div>
     <p class="updated">Selección de ediciones documentadas; no es el palmarés completo.
      <a href={`#/history/${league.id}`}> Ver Históricos ↗</a></p></>}
    <p class="updated">Marcadores, grupos y goleadores proceden únicamente de
      partidos y tablas guardados en PostgreSQL desde API-Football.
      La cobertura depende de cada edición y del plan del proveedor.
      No se fabrican resultados, posiciones ni clasificados.</p>
   </div>
 </section>;
}
