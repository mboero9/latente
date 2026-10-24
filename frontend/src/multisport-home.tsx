import { uiLocale } from "./ui-locale";
import { useApi } from "./api";
import { TeamMark } from "./team-mark";
import "./multisport-home.css";

type RawGame = {
  id?: string | number | null;
  date?: string | { start?: string | null } | null;
  league?: string | null;
  home?: string | null;
  away?: string | null;
  home_logo?: string | null;
  away_logo?: string | null;
  home_score?: number | null;
  away_score?: number | null;
  status?: string | null;
  state?: string | null;
  completed?: boolean;
};

type ScoreFeed = { games?: RawGame[] };
type SnapshotFeed = { matches?: RawGame[] };
type RugbyFeed = { games?: RawGame[] };
type Sport = {
  slug: string;
  title: string;
  icon: string;
  rank: number;
  games: RawGame[];
};
type HomeGame = {
  key: string;
  date: string;
  home: string;
  away: string;
  homeLogo: string | null;
  awayLogo: string | null;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  live: boolean;
  finished: boolean;
  sport: Sport;
};
const ARG = "America/Argentina/Buenos_Aires";
const SPORT_LINKS = [
  {slug:"nba",title:"NBA",icon:"🏀"},
  {slug:"rugby",title:"Rugby",icon:"🏉"},
  {slug:"basketball",title:"Básquet",icon:"🏀"},
  {slug:"wnba",title:"WNBA",icon:"🏀"},
  {slug:"nfl",title:"NFL",icon:"🏈"},
  {slug:"nhl",title:"NHL",icon:"🏒"},
  {slug:"mlb",title:"MLB",icon:"⚾"},
  {slug:"volleyball",title:"Vóley",icon:"🏐"},
  {slug:"handball",title:"Handball",icon:"🤾"},
  {slug:"f1",title:"F1",icon:"🏎️"},
  {slug:"motogp",title:"MotoGP",icon:"🏍️"},
  {slug:"tennis",title:"Tenis",icon:"🎾"},
  {slug:"golf",title:"Golf",icon:"⛳"},
  {slug:"badminton",title:"Bádminton",icon:"🏸"},
  {slug:"cricket",title:"Cricket",icon:"🏏"},
] as const;

const dateText = (raw: RawGame["date"]): string =>
  typeof raw === "string" ? raw : raw?.start || "";
const dayAR = (date: Date): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: ARG, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
const clockAR = (date: Date): string =>
  new Intl.DateTimeFormat(uiLocale(), {
    timeZone: ARG, day: "2-digit", month: "short",
    hour: "2-digit", minute: "2-digit",
  }).format(date);

function normalizedGames(sports: Sport[], now: Date): HomeGame[] {
  const seen = new Set<string>();
  const results: HomeGame[] = [];
  for (const sport of sports) for (const game of sport.games) {
    const date = dateText(game.date);
    const when = new Date(date);
    if (!date || Number.isNaN(when.getTime()) || !game.home || !game.away) continue;
    // An incomplete historical snapshot must never be presented as LIVE.
    const status = (game.status || "").trim();
    const state = (game.state || "").toLowerCase();
    const finished = !!game.completed ||
      /^(ft|aet|pen|final|finished|ended|completed|full time|after overtime|post)$/i.test(status) ||
      state === "post";
    const claimsLive = state === "in" || state === "live" ||
      /^(live|playing|in progress|in play|1h|2h|ht|et|q[1-4]|p[1-4])$/i.test(status);
    const live = !finished && claimsLive &&
      Math.abs(now.getTime() - when.getTime()) < 12 * 3600000;
    const key = sport.slug + ":" +
      (game.id == null ? date + ":" + game.home + ":" + game.away : String(game.id));
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({
      key, date, home:game.home, away:game.away,
      homeLogo:game.home_logo || null, awayLogo:game.away_logo || null,
      homeScore:typeof game.home_score === "number" ? game.home_score : null,
      awayScore:typeof game.away_score === "number" ? game.away_score : null,
      status, live, finished, sport,
    });
  }
  return results;
}

function GameCard({ game }: { game: HomeGame }) {
  const scoreAvailable = game.homeScore !== null && game.awayScore !== null;
  return <article class={"multi-home-game" + (game.live ? " multi-home-game-live" : "")}>
    <div class="multi-home-game-top">
      <span>{game.sport.icon} {game.sport.title}
        {game.status && <span class="multi-home-competition"> · {game.status}</span>}
      </span>
      <span>{clockAR(new Date(game.date))}</span>
    </div>
    <div class="multi-home-game-score">
      <div class="multi-home-teams">
        <span><TeamMark name={game.home} logo={game.homeLogo} sport={game.sport.slug}/><span data-no-translate>{game.home}</span></span>
        <span><TeamMark name={game.away} logo={game.awayLogo} sport={game.sport.slug}/><span data-no-translate>{game.away}</span></span>
      </div>
      <strong aria-label={scoreAvailable ? "Marcador" : "Marcador pendiente"}>
        {scoreAvailable ? String(game.homeScore) + " : " + String(game.awayScore) : "— : —"}
      </strong>
    </div>
    <a class="multi-home-game-link" href={"#/sport/" + game.sport.slug}>
      Ver {game.sport.title} ↗
    </a>
  </article>;
}

function GameStrip({ title, games, caption }: {
  title: string; games: HomeGame[]; caption?: string;
}) {
  if (!games.length) return null;
  return <div class="multi-home-strip">
    <h3>{title} <small>({games.length})</small></h3>
    {caption && <p class="multi-home-subtitle">{caption}</p>}
    <div class="multi-home-grid">
      {games.map(game=><GameCard key={game.key} game={game}/>)}
    </div>
  </div>;
}

/** Cached ESPN data and PostgreSQL snapshots only; no API-Sports request per visitor. */
export function MultisportHome() {
  const { result:nba } = useApi<ScoreFeed>("/api/scoreboard/nba", 180000);
  const { result:wnba } = useApi<ScoreFeed>("/api/scoreboard/wnba", 180000);
  const { result:nfl } = useApi<ScoreFeed>("/api/scoreboard/nfl", 180000);
  const { result:nhl } = useApi<ScoreFeed>("/api/scoreboard/nhl", 180000);
  const { result:mlb } = useApi<ScoreFeed>("/api/scoreboard/mlb", 180000);
  const { result:rugbyUrba } = useApi<RugbyFeed>("/api/rugby/urba", 300000);
  const { result:rugbyChampionship } = useApi<RugbyFeed>("/api/rugby/championship", 300000);
  const { result:basketball } = useApi<SnapshotFeed>("/api/sports/basketball/overview", 300000);
  const { result:volleyball } = useApi<SnapshotFeed>("/api/sports/volleyball/overview", 300000);
  const { result:handball } = useApi<SnapshotFeed>("/api/sports/handball/overview", 300000);

  const sports: Sport[] = [
    {slug:"nba",title:"NBA",icon:"🏀",rank:0,games:nba?.data?.games || []},
    {slug:"rugby",title:"Rugby",icon:"🏉",rank:7,games:[
      ...(rugbyUrba?.data?.games || []), ...(rugbyChampionship?.data?.games || [])]},
    {slug:"basketball",title:"Básquet",icon:"🏀",rank:6,games:basketball?.data?.matches || []},
    {slug:"wnba",title:"WNBA",icon:"🏀",rank:5,games:wnba?.data?.games || []},
    {slug:"nfl",title:"NFL",icon:"🏈",rank:2,games:nfl?.data?.games || []},
    {slug:"nhl",title:"NHL",icon:"🏒",rank:4,games:nhl?.data?.games || []},
    {slug:"mlb",title:"MLB",icon:"⚾",rank:3,games:mlb?.data?.games || []},
    {slug:"volleyball",title:"Vóley",icon:"🏐",rank:7,games:volleyball?.data?.matches || []},
    {slug:"handball",title:"Handball",icon:"🤾",rank:8,games:handball?.data?.matches || []},
  ];
  const now = new Date();
  const today = dayAR(now);
  const all = normalizedGames(sports, now);
  const byRank = (a:HomeGame,b:HomeGame) =>
    a.sport.rank - b.sport.rank || a.date.localeCompare(b.date);
  const live = all.filter(game=>game.live).sort(byRank).slice(0,12);
  const todayGames = all.filter(game=>!game.live && dayAR(new Date(game.date))===today)
    .sort((a,b)=>Number(!a.finished)-Number(!b.finished) || byRank(a,b)).slice(0,12);
  const upcoming = all.filter(game=>!game.live && !game.finished &&
      new Date(game.date).getTime() > now.getTime() &&
      dayAR(new Date(game.date))!==today)
    .sort((a,b)=>a.date.localeCompare(b.date) || byRank(a,b)).slice(0,8);
  const recent = all.filter(game=>game.finished && dayAR(new Date(game.date))!==today)
    .sort((a,b)=>b.date.localeCompare(a.date) || byRank(a,b)).slice(0,8);
  return <section class="multi-home panel" aria-label="Marcadores de otros deportes">
    <div class="multi-home-heading">
      <div>
        <span class="eyebrow">LATENTE · OTROS DEPORTES</span>
        <h2>Resultados en vivo · Multideporte</h2>
        <p>El fútbol sigue siendo nuestra prioridad. Aquí mostramos marcadores verificados
          de otras disciplinas, sin consumir consultas adicionales de API-Football.</p>
      </div>
      <span class="multi-home-source">Datos según cobertura · Hora ARG</span>
    </div>
    <nav class="multi-home-navigation" aria-label="Ir a cada deporte">
      {SPORT_LINKS.map(item=><a key={item.slug} href={"#/sport/" + item.slug}>
        {item.icon} {item.title}</a>)}
    </nav>
    {live.length > 0 ? <GameStrip title="🔴 En vivo ahora" games={live}/> :
      <p class="multi-home-empty">No hay otros partidos en vivo confirmados por las fuentes en este momento.</p>}
    <GameStrip title="Partidos de hoy" games={todayGames}/>
    <GameStrip title="Próximos encuentros" games={upcoming}/>
    <GameStrip title="Últimos resultados" games={recent}/>
    {!all.length && <p class="multi-home-empty">Los resultados aparecerán cuando las fuentes
      publiquen datos confirmados. Mientras tanto, podés entrar a cada deporte.</p>}
    <p class="multi-home-footer">Fuente: ESPN (ligas estadounidenses) y registros importados
      de API-Sports (otros deportes). Los datos se conservan si se agota una cuota;
      la frecuencia efectiva depende del proveedor.</p>
  </section>;
}
