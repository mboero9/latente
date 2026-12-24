import { useState } from "preact/hooks";
import { sports } from "./sport-catalog";
export { sports } from "./sport-catalog";
import { useApi } from "./api";
import { SportsStandings } from "./sports-standings";
import {CompetitionRulesPanel} from "./competition-rules";
import {SportLeagueDetail} from "./sport-league-detail";
import { ExtendedChampions, ExtendedSchedule } from "./extended-sports";
import { WatchGuide } from "./watch-guide";
import { RugbyCompetitions } from "./rugby-competitions";
import { ColapintoPanel } from "./f1-colapinto";
import { ReferenceSportPage } from "./reference-sports";
import { NBABoxscorePage } from "./nba-boxscore";
import { NBATeamPage } from "./nba-hub";
import { IndividualSportPage } from "./individual-sports";
import { SportNavLogo } from "./sport-nav-logo";
import { RugbyHub } from "./rugby-hub";
import { NationsChampionshipPage, NATIONS_SLUG } from "./nations-championship";
import { TeamMark } from "./team-mark";
import { MotoGPPage } from "./motogp-page";
import { CombatSportsPanel } from "./combat-sports";
import { BadmintonPage } from "./badminton-page";
import { PadelPage } from "./padel-hub";
import { HockeyFieldPage } from "./hockey-field";
import {leagueHonours,useUpdatedLeagueHonours} from "./league-honours";
import { SportCountryExplorer, countryForGame, matchesCompetition,
  normalizedSportCountry, competitionKey, type SportCompetition } from "./sport-country-explorer";
import type { League, Team } from "./types";

/** Consultas oficiales: no se conoce la señal del partido individual. */
type SportStatus = { name: string; configured: boolean; note: string };
type Archive = { season: number; matches_loaded: number; official_leader: {team: Team;group: string}|null;leading_scorer:{name:string;goals:number;team:Team}|null;complete:boolean };
type LeagueHistoryStats = {
  seasons_recorded:number[];scorer_seasons_recorded:number[];
  matches_used:number;truncated:boolean;partial:true;methodology:string;
  clubs:{team_id:number;team:string;played:number;wins:number;draws:number;
    losses:number;goals_for:number;goals_against:number;seasons_recorded:number}[];
  scorers:{player_id:number;name:string;goals:number;seasons_recorded:number}[];
};
type OtherGame = {id:number|null;league_id?:number|string|null;country?:string|null;home_id?:number|null;away_id?:number|null;league:string;date:string|{start?:string};home:string;away:string;home_logo?:string|null;away_logo?:string|null;league_logo?:string|null;home_score:number|null;away_score:number|null;status:string};
type OtherGamesResponse = {configured:boolean;games:OtherGame[];message:string|null};
export function SportPage({ slug, section, tz }: { slug: string; section: string; tz: string }) {
  const sport = sports.find(x => x.slug === slug);
  const [tab, setTab] = useState<"past" | "today" | "future">("today");
  const multiCountry = ["basketball", "volleyball", "handball"].includes(slug);
  const [country, setCountry] = useState("Argentina");
  const [competition, setCompetition] = useState("all");
  const {result:leagueCatalog,loading:catalogLoading} = useApi<SportCompetition[]>(
    multiCountry ? `/api/sports/${slug}/competitions` : null, 300000);
  const competitions=leagueCatalog?.data||[];
  const localToday = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  const shift = (days: number) => {
    const date = new Date(localToday + "T12:00:00Z");
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };
  const {result, loading, error, retry} = useApi<{
    matches: OtherGame[]; dates_checked: string[]; snapshot_count: number;
    period: {from:string;to:string};
  }>(sport && !["rugby", "motogp", "badminton", "padel", "f1", "nba", "cricket", "mlb", "nhl", "nfl", "wnba", "tennis", "golf"].includes(slug) ? `/api/sports/${sport.slug}/overview` : null, 120000);
  const all = result?.data.matches || [];
  // Only imported fixtures, scoped to the explicitly chosen country/league.
  // A federation link alone never becomes a fake schedule or league table.
  const filtered = all.filter(game =>
    (!multiCountry || country==="all" ||
      countryForGame(game,competitions)===normalizedSportCountry(country)) &&
    (!multiCountry || matchesCompetition(game,competition,competitions)));
  const dateOf = (game: OtherGame) =>
    typeof game.date === "string"
      ? game.date.slice(0,10)
      : game.date?.start?.slice(0,10) || "";
  const visible = filtered.filter(game => {
    const day = dateOf(game);
    if (tab === "past") return day < localToday;
    if (tab === "future") return day > localToday;
    return day === localToday;
  }).sort((a,b) => tab === "past"
    ? dateOf(b).localeCompare(dateOf(a))
    : dateOf(a).localeCompare(dateOf(b)));
  const clubs = new Map<string, string | null>();
  for (const game of filtered) {
    if (game.home && game.home !== "Local") clubs.set(game.home, game.home_logo || clubs.get(game.home) || null);
    if (game.away && game.away !== "Visitante") clubs.set(game.away, game.away_logo || clubs.get(game.away) || null);
  }
  // Estadísticas derivadas exclusivamente de resultados finales reales
  // presentes en la ventana de ayer/hoy/mañana. No son tablas oficiales.
  const results = filtered.filter(game =>
    typeof game.home_score === "number" &&
    typeof game.away_score === "number" &&
    /(^ft$|final|finished|ended|completed|after overtime|after penalties|full time)/i.test(game.status || "")
  );
  const recent = new Map<string, { wins: number; played: number; scored: number; conceded: number }>();
  if (slug !== "f1") for (const game of results) {
    for (const [team, own, against] of [
      [game.home, game.home_score!, game.away_score!],
      [game.away, game.away_score!, game.home_score!],
    ] as const) {
      if (!team || team === "Local" || team === "Visitante") continue;
      const item = recent.get(team) || { wins: 0, played: 0, scored: 0, conceded: 0 };
      item.played++;
      item.scored += own;
      item.conceded += against;
      if (own > against) item.wins++;
      recent.set(team, item);
    }
  }
  const ranking = Array.from(recent.entries()).sort((a, b) =>
    b[1].wins - a[1].wins || b[1].scored - a[1].scored || a[0].localeCompare(b[0])
  ).slice(0, 12);
  const eligibleCompetitions=competitions.filter(c=>country==="all"||c.country===country);
  const selectedCompetition=eligibleCompetitions.find(c=>
    competitionKey(c)===competition)||
    eligibleCompetitions.find(c=>c.has_imported_data&&c.provider_id!==null)||
    eligibleCompetitions.find(c=>c.provider_id!==null)||
    eligibleCompetitions[0];
  const detail=multiCountry&&selectedCompetition?
    <SportLeagueDetail key={slug+":"+competitionKey(selectedCompetition)} sport={slug}
      competition={selectedCompetition}/> : null;
  const countryExplorer = multiCountry ? <SportCountryExplorer sport={slug} country={country}
    onCountry={setCountry} league={competition} onLeague={setCompetition}
    competitions={competitions} loading={catalogLoading} numberOfGames={filtered.length}/> : null;
  if (!sport) return <p>Deporte no disponible.</p>;
  if (slug === "motogp") return <MotoGPPage />;
  if (slug === "hockey") return <HockeyFieldPage />;
  if (slug === "badminton") return <BadmintonPage />;
  if (slug === "padel") return <PadelPage key={section} section={section} />;
  if (slug === "tennis" || slug === "golf") return <IndividualSportPage key={slug} slug={slug}/>;
  if (slug === "rugby") return section === NATIONS_SLUG
    ? <NationsChampionshipPage tz={tz} /> : <RugbyHub tz={tz} />;
  if (slug === "mma" || slug === "boxing") return <section class="combat-sport-page">
    <h1>{slug==="mma"?"MMA · UFC":"Boxeo · WBC"}</h1>
    <CombatSportsPanel initial={slug}/>
  </section>;
  if (slug === "nba" && section.startsWith("game-")) {
    const eventId = section.slice(5);
    return <NBABoxscorePage key={eventId} eventId={eventId}/>;
  }
  if (slug==="nba" && section.startsWith("team-")) return <NBATeamPage section={section}/>;
  if (slug === "f1" && section === "estadisticas") return <ColapintoPanel complete/>;
  if (["f1", "nba", "wnba", "mlb", "nhl", "nfl", "cricket"].includes(slug)) return <ReferenceSportPage slug={slug} />;
  return <section class="sport-landing">
    <div class="view-heading"><div><span class="eyebrow">LATENTE · DEPORTES</span>
      <h1 class="sport-title-with-brand"><SportNavLogo slug={slug} fallback={sport.emoji}/> {sport.name}</h1>
      <p>Partidos, equipos y resultados recientes con información real del proveedor. Elegí una liga argentina o internacional en los filtros.</p></div></div>
    <CompetitionRulesPanel sport={slug} format="league"/>
    {multiCountry && slug !== "basketball" && countryExplorer}
    {multiCountry && slug !== "basketball" && detail}
    {(slug==="handball"||slug==="volleyball")&&<>
      <ExtendedSchedule sport={slug}/>
      <ExtendedChampions sport={slug}/>
    </>}
    <div class="sports-tabs" role="group" aria-label="Elegir fecha de partidos">
      <button class={tab === "past" ? "active" : ""} onClick={() => setTab("past")}>Resultados</button>
      <button class={tab === "today" ? "active" : ""} onClick={() => setTab("today")}>Hoy</button>
      <button class={tab === "future" ? "active" : ""} onClick={() => setTab("future")}>Próximos</button>
    </div>
    {loading ? <p>Cargando partidos del archivo…</p> : error ? <p>{error} <button onClick={retry}>Reintentar</button></p>
    : <>
      <p class="updated">Partidos reales disponibles para la selección: {filtered.length} · fechas consultadas: {result?.data.dates_checked.length ?? 0}. La importación gratuita se completa progresivamente.</p>
      <h2 class="sport-section-title">{tab === "past" ? "Últimos resultados" : tab === "today" ? "Partidos de hoy" : "Próximos encuentros"}</h2>
      {visible.length ? <div class="sports-games">{visible.map((game, idx) => <article class="panel sport-game" key={game.id ?? idx}>
        <small class="sport-game-league">{game.league_logo && <img src={game.league_logo} alt="" loading="lazy" onError={e => {e.currentTarget.style.display = "none";}}/>}<span data-no-translate>{game.league || "Competición"}</span></small>
        <div class="sport-game-teams">
          <strong class="sport-team"><TeamMark name={game.home} logo={game.home_logo} sport={slug} teamId={game.home_id}/><span data-no-translate>{game.home}</span></strong>
          <span>{game.home_score ?? "—"} : {game.away_score ?? "—"}</span>
          <strong class="sport-team sport-team-away"><TeamMark name={game.away} logo={game.away_logo} sport={slug} teamId={game.away_id}/><span data-no-translate>{game.away}</span></strong>
        </div>
        <small>{game.status || "Estado no informado"}</small>
        <a class="multi-home-watch-link"
           href={"#/tv/" + slug + "/" + encodeURIComponent(game.home) + "/" + encodeURIComponent(game.away)}
           aria-label={`Dónde ver ${game.home} contra ${game.away}`}>📺 Dónde ver · por país</a>

      </article>)}</div> : <article class="panel sport-intro"><h2>No hay encuentros para esta fecha</h2>
        <p>Probá Resultados o Próximos. El proveedor puede no cubrir esta competencia o temporada en el plan gratuito.</p>
      </article>}
      {/* On basketball, today's matches come first; the FIBA country
          explorer is directly below the match results (or empty state).
          Volleyball and handball retain their existing layout. */}
      {slug === "basketball" && countryExplorer}
      {slug === "basketball" && detail}
      <>
      <h2 class="sport-section-title">Equipos encontrados ({clubs.size})</h2>
      {clubs.size ? <div class="sports-clubs">{Array.from(clubs.entries()).map(([name, logo]) => <span class="sports-club" key={name}><TeamMark name={name} logo={logo} />{name}</span>)}</div> :
      <p class="match-details-unavailable">Los equipos aparecerán cuando haya encuentros verificados.</p>}
      <h2 class="sport-section-title">Rendimiento reciente · datos parciales</h2>
      <p class="updated">Ranking calculado solo con resultados finales verificados de los días consultados; no representa las posiciones de la temporada ni los récords históricos.</p>
      {ranking.length ? <div class="panel sport-record-table" role="table" aria-label="Victorias en la ventana disponible">
        <div class="sport-record-row sport-record-heading" role="row"><span>Equipo</span><span>PJ</span><span>G</span><span>A favor</span></div>
        {ranking.map(([name, data]) => <div class="sport-record-row" role="row" key={name}>
          <strong class="sport-team-inline"><TeamMark name={name} logo={clubs.get(name)}/>{name}</strong><span>{data.played}</span><span>{data.wins}</span><span>{data.scored}</span>
        </div>)}
      </div> : <p class="match-details-unavailable">No hay suficientes resultados finales en la ventana para calcular estadísticas fiables.</p>}
      </>
      {slug === "rugby" && <RugbyCompetitions />}
      <SportsStandings sport={sport.slug} country={multiCountry?country:"all"}
        leagueSelection={multiCountry?competition:"all"}
        competitions={multiCountry?competitions:[]}/>
      <WatchGuide initialSport={slug} />
    </>}
  </section>;
}
/** Real winners from cited football associations, plus narrowly labeled
 * multi-year totals from finished games actually imported in PostgreSQL.
 * A conference leader is never presented as the MLS Cup winner. */
export function HistoryPage({ league }: { league: League }) {
  const [showAllTitles,setShowAllTitles]=useState(false);
  const {result,loading,error}=useApi<Archive[]>(
    `/api/leagues/${league.id}/history`,120000);
  const stats=useApi<LeagueHistoryStats>(
    `/api/leagues/${league.id}/history/stats`,120000);
  const honours=useUpdatedLeagueHonours(league.id,leagueHonours(league.id));
  const archive=result?.data||[];
  const records=stats.result?.data;
  const championRows=honours?.champions||[];
  const winnerCounts=new Map<string,number>();
  for(const item of championRows)winnerCounts.set(item.winner,
    (winnerCounts.get(item.winner)||0)+1);
  const sortedWinners=[...winnerCounts.entries()].sort((a,b)=>b[1]-a[1]||
    a[0].localeCompare(b[0],"es"));
  const visibleChampions=showAllTitles?championRows:championRows.slice(0,6);
  return <section class="history-section league-history">
    <div class="view-heading"><div><span class="eyebrow">ARCHIVO DEPORTIVO · FÚTBOL</span>
      <h1>{league.id === 253 && <SportNavLogo slug="mls" fallback="⚽" />}{league.name} · Históricos</h1>
      {league.id === 253 && <nav class="league-history-mls-links" aria-label="Especial histórico MLS y Messi">
        <a class="legends-league-link" href="/mls/messi-botin-de-oro-2026.html">⚽ Messi en Inter Miami · goles, asistencias y temporadas desde 2023 ↗</a>
        <a class="legends-league-link" href="#/league/253">🏆 MLS · tabla, goleadores y clubes con sus escudos ↗</a>
        <p class="coverage-notice">MLS Cup: campeones de playoffs. Las tablas históricas indican la cobertura disponible; no se presentan datos parciales como récords absolutos.</p>
      </nav>}
      <a class="legends-league-link" href="#/legends">⚽ Messi, Maradona, Cristiano y Pelé · Comparativa histórica ↗</a>
      <p>Campeones oficiales de ediciones contrastadas y estadísticas de
       temporadas importadas, identificadas por separado.</p>
    </div></div>
    {honours ? <>
      <article class="panel league-history-panel">
        <div class="panel-top"><div><span class="eyebrow">PALMARÉS DOCUMENTADO</span>
          <h2>🏆 {honours.trophy}</h2></div>
          <span class="season-tag">{championRows.length} ediciones</span></div>
        <p class="coverage-notice">Selección de temporadas verificadas, NO el historial
         completo de todos los años. {honours.detail}</p>
        <div class="league-history-trophy-grid">
          <div class="league-history-table-scroll" role="region" tabIndex={0}
              aria-label="Campeones por temporada">
            <table class="league-history-table"><thead><tr>
              <th>Edición</th><th>Club campeón</th></tr></thead>
              <tbody>{visibleChampions.map(item=><tr key={item.edition}>
                <td>{item.edition}</td><th scope="row">{item.winner}</th>
              </tr>)}</tbody>
            </table>
            {championRows.length>6&&<button class="f1-more-champions"
               type="button" aria-expanded={showAllTitles}
               onClick={()=>setShowAllTitles(!showAllTitles)}>
              {showAllTitles?"Ver últimas 6 ediciones":`Ver más campeones (${championRows.length})`}
            </button>}
          </div>
          <div class="league-history-medal">
            <h3>Más títulos en las ediciones mostradas</h3>
            {sortedWinners.slice(0,7).map(([team,count],i)=><div
                class="league-history-medal-row" key={team}>
              <span class="league-history-number">{i+1}</span>
              <strong>{team}</strong><b>{count}</b>
            </div>)}
            <small>Los títulos se cuentan solo en esta selección documentada,
              no en toda la historia de la liga.</small>
          </div>
        </div>
        <a class="official-standings-link" href={honours.source}
           rel="noopener noreferrer" target="_blank">
          Consultar fuente de campeones ↗
        </a>
      </article>
    </> : <p class="coverage-notice">Aún no incorporamos un palmarés oficial
      contrastado de esta competición. Las estadísticas siguientes usan
      exclusivamente datos importados; no se infieren campeones por estar primeros.</p>}
    <article class="panel league-history-panel">
      <div class="panel-top"><div><span class="eyebrow">ARCHIVO IMPORTADO</span>
        <h2>Equipos con más victorias registradas</h2></div>
        <span class="season-tag">{records?.matches_used??0} partidos</span></div>
      {stats.loading?<p>Cargando resultados históricos registrados…</p>:
       stats.error?<p>Las estadísticas importadas no están disponibles.</p>:
       records?.clubs.length ? <>
         <p class="coverage-notice">Datos parciales de
           {" "}{records.seasons_recorded.join(", ")}.
           Incluye únicamente {records.matches_used} encuentros finalizados
           disponibles en Latente. No es una tabla histórica oficial ni
           equivale a títulos de liga.</p>
         <div class="league-history-table-scroll" role="region" tabIndex={0}
            aria-label="Resultados acumulados de clubes">
           <table class="league-history-table"><thead><tr>
             <th>#</th><th>Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th>
             <th>GF</th><th>GC</th></tr></thead>
             <tbody>{records.clubs.slice(0,15).map((club,i)=><tr key={club.team_id}>
               <td>{i+1}</td><th scope="row"><span data-no-translate>{club.team}</span></th>
               <td>{club.played}</td><td><strong>{club.wins}</strong></td>
               <td>{club.draws}</td><td>{club.losses}</td>
               <td>{club.goals_for}</td><td>{club.goals_against}</td>
             </tr>)}</tbody>
           </table>
         </div>
         {records.truncated&&<p class="coverage-notice">La consulta alcanzó
          el límite de partidos disponibles. Estos totales son incompletos.</p>}
       </>:<p class="match-details-unavailable">
         Todavía no hay suficientes partidos finalizados importados
         para elaborar este ranking.</p>}
    </article>
    <article class="panel league-history-panel">
      <div class="panel-top"><div><span class="eyebrow">GOLEADORES IMPORTADOS</span>
        <h2>Goles acumulados en temporadas registradas</h2></div></div>
      {records?.scorers.length ? <>
        <p class="coverage-notice">Años con goleadores registrados:
          {" "}{records.scorer_seasons_recorded.join(", ")}. Solo se suman
          filas guardadas por el proveedor: NO representan todos los goles
          de la carrera ni el récord absoluto de la liga.</p>
        <div class="league-history-table-scroll" tabIndex={0} role="region"
          aria-label="Goles registrados por jugador">
          <table class="league-history-table"><thead><tr>
            <th>#</th><th>Jugador</th><th>Goles registrados</th><th>Temporadas</th>
          </tr></thead><tbody>{records.scorers.slice(0,15).map((player,i)=>
            <tr key={player.player_id}><td>{i+1}</td>
              <th scope="row"><span data-no-translate>{player.name}</span></th><td><strong>{player.goals}</strong></td>
              <td>{player.seasons_recorded}</td></tr>)}</tbody></table>
        </div>
      </>:<p class="match-details-unavailable">Aún no se importaron
        goleadores históricos suficientes para esta competición.</p>}
    </article>
    <article class="league-history-seasons">
      <div class="view-heading"><div><span class="eyebrow">TEMPORADAS GUARDADAS</span>
        <h2>Detalle del archivo de Latente</h2></div></div>
      {loading?<p>Cargando temporadas…</p>:
        error?<p>No pudimos consultar las temporadas guardadas.</p>:
        archive.length ? <div class="historic-grid">
          {archive.map(row=><article class="panel historic-card" key={row.season}>
            <h3>Temporada {row.season}</h3>
            <p><strong>{row.matches_loaded}</strong> partidos finalizados guardados</p>
            {row.official_leader&&<p>Primer puesto en
              {row.official_leader.group?" "+row.official_leader.group:" la tabla"}:
              {" "}<strong><span data-no-translate>{row.official_leader.team.name}</span></strong>
              <small> (no implica título de campeón)</small></p>}
            {row.leading_scorer&&<p>Máximo goleador registrado:
              {" "}<strong>{row.leading_scorer.name}</strong>
              {" "}({row.leading_scorer.goals})</p>}
            <small>{row.complete?"Datos importados, cobertura según competición":
             "Archivo parcial · pueden faltar partidos y tablas"}</small>
          </article>)}</div>
        : <p class="match-details-unavailable">No hay temporadas antiguas
             registradas aún. El palmarés contrastado de arriba, si existe,
             no depende de la cobertura de la API contratada.</p>}
    </article>
  </section>;
}


