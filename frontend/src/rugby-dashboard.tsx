import { useApi } from "./api";
import { TeamMark } from "./team-mark";
import { uiLocale } from "./ui-locale";
import "./rugby-dashboard.css";

export type RugbyBrief = {
  id:string;competition:string;league:string;date:string;home:string;away:string;
  home_logo?:string|null;away_logo?:string|null;
  home_score?:number|null;away_score?:number|null;
  completed:boolean;live:boolean;status:string;updated_at?:string;
};
type Standing = {team:string;rank:number;played?:number|null;points:number;logo?:string|null};
export type RugbyDashboardData = {
  available:boolean;live:RugbyBrief[];upcoming:RugbyBrief[];
  recent:RugbyBrief[];tables:{competition:string;name:string;season:number;
  rows:Standing[];updated_at:string;source:string}[];
  checked_at?:string;coverage?:{matches:number;with_upcoming:number;with_tables:number};
};

const day=(iso:string)=>new Date(iso).toLocaleString(uiLocale(),{
  timeZone:"America/Argentina/Buenos_Aires",day:"numeric",month:"short",
  hour:"2-digit",minute:"2-digit",
});

function Fixture({game}:{game:RugbyBrief}){
 const showScores=game.completed||game.live;
 return <article class={"rugby-dashboard-game"+(game.live?" rugby-dashboard-game-live":"")}>
   <div class="rugby-dashboard-game-top">
     <span>{game.live?"● EN VIVO":game.completed?"FINAL":"PRÓXIMO"} · {game.league}</span>
     <time dateTime={game.date}>{day(game.date)} ARG</time>
   </div>
   <div class="rugby-dashboard-game-body">
     <div><TeamMark name={game.home} logo={game.home_logo} sport="rugby"/>
       <strong data-no-translate>{game.home}</strong></div>
     <b>{showScores&&game.home_score!=null&&game.away_score!=null
       ? `${game.home_score} : ${game.away_score}`:"vs."}</b>
     <div><TeamMark name={game.away} logo={game.away_logo} sport="rugby"/>
       <strong data-no-translate>{game.away}</strong></div>
   </div>
 </article>;
}

/** Cached PostgreSQL overview, without browser-side calls to rugby suppliers. */
export function RugbyDashboardPanel(){
 const {result,loading,error,retry}=useApi<RugbyDashboardData>("/api/rugby/dashboard",60000);
 const data=result?.data;
 return <section class="rugby-dashboard" aria-label="Rugby en vivo próximos y tablas">
  <div class="rugby-dashboard-heading">
    <div><span class="eyebrow">RUGBY · TORNEOS INTERNACIONALES Y ARGENTINOS</span>
      <h2>Partidos en vivo, próximos y posiciones</h2></div>
    <a href="#rugby-match-list">Ver torneo seleccionado ↓</a>
  </div>
  {loading&&<p class="coverage-notice">Consultando encuentros importados…</p>}
  {error&&<p class="coverage-notice">No se pudo cargar el resumen.
     <button onClick={retry}>Reintentar</button></p>}
  {data?.live?.length?<><h3>🔴 En vivo verificado</h3>
    <div class="rugby-dashboard-grid">{data.live.slice(0,6).map(g=><Fixture key={g.id+g.competition} game={g}/>)}</div>
  </>:<p class="rugby-dashboard-note">No hay encuentros de rugby en vivo confirmados en este momento.</p>}
  {data?.upcoming?.length?<><h3>Próximos partidos ({data.coverage?.with_upcoming??data.upcoming.length})</h3>
    <div class="rugby-dashboard-grid">{data.upcoming.slice(0,12).map(g=><Fixture key={g.id+g.competition} game={g}/>)}</div>
  </>:<p class="rugby-dashboard-note">Sin próximos partidos importados: la cobertura de cada liga depende del proveedor.</p>}
  {(data?.recent?.length||0)>0&&<details class="rugby-dashboard-details">
    <summary>Últimos resultados</summary>
    <div class="rugby-dashboard-grid">{(data?.recent||[]).slice(0,8).map(g=><Fixture key={g.id+g.competition} game={g}/>)}</div>
  </details>}
  {(data?.tables?.length||0)>0&&<details class="rugby-dashboard-details" open>
    <summary>Tablas oficiales disponibles ({data?.tables?.length||0})</summary>
    <div class="rugby-dashboard-tables">{(data?.tables||[]).slice(0,6).map(table=>
      <div class="rugby-dashboard-table" key={table.competition+table.season}>
       <h4>{table.name} · {table.season}</h4>
       <div class="table-scroll"><table><thead><tr><th>Pos.</th><th>Equipo</th><th>PJ</th><th>Pts.</th></tr></thead>
        <tbody>{table.rows.slice(0,6).map(row=><tr key={row.rank+"-"+row.team}>
          <td>{row.rank}</td><th scope="row"><span data-no-translate>{row.team}</span></th>
          <td>{row.played??"—"}</td><td>{row.points}</td>
        </tr>)}</tbody>
       </table></div>
      </div>)}</div>
  </details>}
  <p class="updated">Resultados y tablas obtenidos de registros verificados. No se inventan partidos,
    posiciones ni puntos bonus. Las fuentes con cobertura limitada pueden no incluir todas las fechas.</p>
 </section>;
}
