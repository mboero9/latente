import { uiLocale } from "./ui-locale";
import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import { TeamMark } from "./team-mark";
import { SportMatchHighlights } from "./sport-match-highlights";
import { RugbyLeagueTables } from "./rugby-league-tables";
import { RugbyDashboardPanel } from "./rugby-dashboard";
import {CompetitionRulesPanel} from "./competition-rules";
import { NationsScoreboard, NATIONS_HASH, NATIONS_SLUG } from "./nations-championship";

type Match = {
  id: string; date: string; home: string; away: string;
  home_logo?:string|null; away_logo?:string|null;
  home_score: number | null; away_score: number | null;
  status: string; completed: boolean;
};
type Position = {
  team: string; team_id?: number; logo?:string|null; rank: number | null; group: string;
  played: number | null; won: number | null; drawn: number | null;
  lost: number | null; points: number | null;
  for: number | null; against: number | null;
};
type MatchStats = {team:string;pj:number;g:number;e:number;p:number;for:number;against:number};
type Competition = {
  slug: string; name: string; league_id?: number | null;
  league_name?: string | null; country?: string | null; seasons?: number[];
};
type RugbyData = {
  available: boolean; configured: boolean; provider: string;
  league_name: string; season: number; seasons: number[];
  verified_clubs?: {team:string; group:string;logo?:string|null}[]; clubs_source_url?:string|null; clubs_note?:string|null;
  published_schedule?: {round:number; date:string; home:string; away:string}[]; schedule_verified_results?:boolean;
  games: Match[]; official: Position[]; statistics?: MatchStats[];
  updated_at?: string; message?: string | null;
};

export function RugbyHub({ tz }: { tz: string }) {
  const [competition, setCompetition] = useState("urba");
  const [year, setYear] = useState<number | null>(null);
  const [tab, setTab] = useState<"all" | "past" | "today" | "future">("future");
  const [shown,setShown] = useState(70);
  const [search,setSearch] = useState("");
  useEffect(()=>{setShown(70);setSearch("");},[competition,year,tab]);

  const {result: catalog, loading: catalogLoading, error: catalogError} =
    useApi<Competition[]>("/api/rugby/catalog", 3600000);
  const options = catalog?.data || [];
  const current = options.find(item => item.slug === competition);
  const params = year != null ? "?season=" + year : "";
  const {result, loading, error, retry} = useApi<RugbyData>(
    "/api/rugby/" + competition + params, 300000);
  const data = result?.data;
  const allGames = data?.games || [];
  const localDay=(iso:string)=>{const d=new Date(iso);return Number.isNaN(d.getTime())
    ? "" :new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Buenos_Aires",
      year:"numeric",month:"2-digit",day:"2-digit"}).format(d);};
  const today=localDay(new Date().toISOString());
  const completedCount=allGames.filter(match=>match.completed).length;
  const upcomingCount=allGames.filter(match=>!match.completed&&localDay(match.date)>today).length;
  const todayCount=allGames.filter(match=>localDay(match.date)===today).length;
  const games = allGames.filter(match =>
    (tab==="all"|| (tab==="past" ? match.completed : tab==="today" ?
      localDay(match.date)===today : !match.completed&&localDay(match.date)>today)) &&
    (!search || `${match.home} ${match.away} ${match.status}`
      .toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es"))))
    .sort((a,b) => tab === "past" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  const seasons = current?.seasons?.length ? current.seasons : data?.seasons || [];
  const updated = data?.updated_at ? new Date(data.updated_at).toLocaleString(uiLocale()) : null;

  return <section class="sport-landing">
    <div class="view-heading"><div>
      <span class="eyebrow">LATENTE · RUGBY / FUENTES VERIFICADAS</span>
      <h1>🏉 Rugby · Torneos y selecciones</h1>
      <p>Los Pumas, clubes argentinos y grandes competiciones del mundo. Partidos, resultados y posiciones confirmadas.</p>
    </div></div>
    <NationsScoreboard layout="compact" tz={tz} />
    <CompetitionRulesPanel sport="rugby" format="league"/>
    <a class="us-feature-more rugby-matches-jump" href="#rugby-match-list">Ver en vivo, anteriores y próximos ↓</a>
    <div class="grid rugby-filters">
      <label class="season-label">Competición
        <select value={competition} onChange={e => {
          if (e.currentTarget.value === NATIONS_SLUG) {
            location.hash = NATIONS_HASH;
            return;
          }
          setCompetition(e.currentTarget.value);
          setYear(null);
        }}>
          {(options.length ? options : [
            {slug:"urba",name:"URBA · Top 14 (Argentina, 2026)"},
            {slug:"interior-a",name:"UAR · Torneo del Interior A"},
            {slug:"interior-b",name:"UAR · Torneo del Interior B"},
            {slug:"championship",name:"Rugby Championship · Los Pumas"},
            {slug:NATIONS_SLUG,name:"Nations Championship"},
            {slug:"six-nations",name:"Seis Naciones"},
            {slug:"super-rugby",name:"Super Rugby"},
            {slug:"premiership",name:"Premiership Rugby"},
            {slug:"top-14",name:"Top 14 · Francia"},
            {slug:"urc",name:"United Rugby Championship"},
            {slug:"champions",name:"European Rugby Champions Cup"},
            {slug:"test-matches",name:"Amistosos internacionales"},
            {slug:"world-cup",name:"Mundial de Rugby"}
          ]).map(item => <option key={item.slug} value={item.slug}>
            {item.name}
          </option>)}
        </select>
      </label>
      <label class="season-label">Temporada
        <select value={year ?? data?.season ?? ""} disabled={!seasons.length}
          onChange={e=>setYear(Number(e.currentTarget.value))}>
          {!seasons.length && <option value="">Pendiente de catálogo</option>}
          {seasons.map(y=><option value={y} key={y}>{y}</option>)}
        </select>
      </label>
    </div>
    {catalogLoading && <p class="updated">Cargando catálogo de ligas…</p>}
    {catalogError && <p class="coverage-notice">Catálogo temporalmente no disponible: {catalogError}</p>}
    {loading ? <p>Cargando partidos y clasificaciones…</p> : error ?
      <p class="coverage-notice">{error} <button onClick={retry}>Reintentar</button></p> :
      !data?.available ? <p class="coverage-notice">
        {data?.message || "No hay datos disponibles para esta edición."}
        {!data?.configured && " La clave de API-Rugby debe estar habilitada en la cuenta."}
      </p> : null}
    {data?.verified_clubs?.length ? <section aria-label="Clubes participantes 2026" class="rugby-clubs-verified">
      <h2 class="sport-section-title">Clubes participantes · Edición {data.season}</h2>
      <p class="updated">{data.clubs_note} {data.clubs_source_url && <a href={data.clubs_source_url} target="_blank" rel="noopener noreferrer">Consultar la organización ↗</a>}</p>
      <div class="rugby-clubs-list">{data.verified_clubs.map(club => <div key={club.group + club.team} class="panel rugby-club-entry">
        <TeamMark name={club.team} sport="rugby" logo={club.logo}/>
        <span><strong><span data-no-translate>{club.team}</span></strong><small>{club.group}</small></span>
      </div>)}</div>
    </section> : null}
    {!data?.verified_clubs?.length && data?.clubs_source_url && <p class="updated">Fuente federativa: <a href={data.clubs_source_url} target="_blank" rel="noopener noreferrer">Fixture y cobertura oficial ↗</a></p>}
    {Boolean(data?.official?.length)&&<h2 class="sport-section-title">Posiciones oficiales · {data?.league_name || current?.name || "Rugby"}</h2>}
    {data?.official?.length ? <div class="panel table-scroll">
      <table><thead><tr>
        <th>#</th><th>Equipo</th><th>Grupo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>Pts</th>
      </tr></thead><tbody>{data.official.map((r,i)=><tr key={(r.team_id || r.team) + r.group}>
        <td>{r.rank ?? i+1}</td><th scope="row"><span class="sport-team-inline"><TeamMark name={r.team} logo={r.logo} sport="rugby" teamId={r.team_id}/><span data-no-translate>{r.team}</span></span></th><td>{r.group || "—"}</td>
        <td>{r.played ?? "—"}</td><td>{r.won ?? "—"}</td><td>{r.drawn ?? "—"}</td>
        <td>{r.lost ?? "—"}</td><td>{r.points ?? "—"}</td>
      </tr>)}</tbody></table>
    </div> : <>
      {/* No publicamos tablas vacías como si existiesen posiciones oficiales. */}
      {Boolean(data?.statistics?.length) && <div class="rugby-partial-record">
        <h3>Rendimiento registrado · partidos disponibles (no es la tabla oficial)</h3>
        <div class="panel table-scroll"><table><thead><tr><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>A favor</th><th>En contra</th></tr></thead>
          <tbody>{data!.statistics!.map(row=><tr key={row.team}>
            <th scope="row"><span class="sport-team-inline"><TeamMark name={row.team} sport="rugby"/><span data-no-translate>{row.team}</span></span></th>
            <td>{row.pj}</td><td>{row.g}</td><td>{row.e}</td><td>{row.p}</td>
            <td>{row.for}</td><td>{row.against}</td>
          </tr>)}</tbody>
        </table></div>
        <p class="updated">Solo se contabilizan los resultados finalizados disponibles en ESPN. No incluye puntos bonus ni es una clasificación completa de temporada.</p>
      </div>}
    </>}

    {Boolean(data?.published_schedule?.length) && <details class="rugby-published-schedule">
      <summary>Calendario publicado por la UAR · {data?.published_schedule?.length} partidos de fase de grupos (sin marcadores)</summary>
      <p class="updated">Fechas y emparejamientos publicados para la edición {data?.season}. No son resultados ni partidos en vivo. Consultá la <a href={data?.clubs_source_url || "https://uar.com.ar/categoria/torneos/interior/"} target="_blank" rel="noopener noreferrer">UAR oficial ↗</a> para resultados y modificaciones.</p>
      <div class="rugby-calendar-rows">{data?.published_schedule?.map((match,i) => <div class="rugby-calendar-match" key={match.date + match.home + match.away + i}>
        <small>F{match.round} · {match.date.slice(8,10)}/{match.date.slice(5,7)}/{match.date.slice(0,4)}</small>
        <span><span data-no-translate>{match.home}</span></span><span class="rugby-calendar-vs">vs.</span><span><span data-no-translate>{match.away}</span></span>
      </div>)}</div>
    </details>}
    <RugbyDashboardPanel/>
    <h2 id="rugby-match-list" class="sport-section-title">En vivo, partidos anteriores y próximos</h2>
    <div class="sports-tabs" role="group" aria-label="Mostrar partidos de rugby">
      <button class={tab === "all" ? "active" : ""} onClick={()=>setTab("all")}>Todos ({allGames.length})</button>
      <button class={tab === "today" ? "active" : ""} onClick={()=>setTab("today")}>En vivo / Hoy ({todayCount})</button>
      <button class={tab === "past" ? "active" : ""} onClick={()=>setTab("past")}>Anteriores ({completedCount})</button>
      <button class={tab === "future" ? "active" : ""} onClick={()=>setTab("future")}>Programados ({upcomingCount})</button>
    </div>
    <label class="season-label rugby-match-search">Buscar club o encuentro
      <input type="search" value={search} placeholder="Buscar entre todos los partidos"
        onInput={e=>{setSearch(e.currentTarget.value);setShown(70);}}/>
    </label>
    {games.length ? <div class="sports-games">{games.slice(0,shown).map(m=><article class="panel sport-game" key={m.id}>
      <small class="sport-game-league">{m.date ? new Date(m.date).toLocaleDateString(uiLocale()) : "—"} · {m.status}</small>
      <div class="sport-game-teams"><strong class="sport-team"><TeamMark name={m.home} logo={m.home_logo} sport="rugby"/><span data-no-translate>{m.home}</span></strong>
        <span>{m.completed || /in progress|half.?time|live|playing/i.test(m.status) ? (m.home_score ?? "—") : "—"} : {m.completed || /in progress|half.?time|live|playing/i.test(m.status) ? (m.away_score ?? "—") : "—"}</span>
        <strong class="sport-team sport-team-away"><TeamMark name={m.away} logo={m.away_logo} sport="rugby"/><span data-no-translate>{m.away}</span></strong></div>
      <SportMatchHighlights sport="rugby" eventId={`${competition}~${m.id}`} finished={m.completed}/>
    </article>)}</div> : <p class="coverage-notice">
      No hay partidos {tab === "past" ? "finalizados" : tab==="future" ? "programados" : tab==="today" ? "de hoy" : "verificados"} disponibles con el filtro seleccionado.
    </p>}
    {games.length>shown&&<button class="sport-more-leagues" type="button"
      onClick={()=>setShown(n=>n+70)}>
      Ver más partidos ({Math.min(shown,games.length)} de {games.length})
    </button>}
    {games.length>0&&<p class="updated">{games.length} encuentros verificados para esta selección. Mostrando {Math.min(shown,games.length)}; podés cargar el resto sin perder los resultados anteriores.</p>}
    <p class="updated">Fuente: {data?.provider || "API-Rugby / ESPN"} · importación y caché en PostgreSQL.
      {updated ? " Última importación: " + updated : " Importación pendiente."}
      Los datos se actualizan según la cobertura real de cada proveedor. No se calculan puntos bonus no verificados.
    </p>
    {options.length>0&&<RugbyLeagueTables competitions={options}/>}
  </section>;
}

