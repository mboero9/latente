import { uiLocale } from "./ui-locale";
import { sameNBAEvent, type Game } from "./live-priority-model";
import { useApi } from "./api";
import { TeamMark } from "./team-mark";
import type { RugbyDashboardData } from "./rugby-dashboard";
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
  live?: boolean;
};

type ScoreFeed = { games?: RawGame[] };
type SnapshotFeed = { matches?: RawGame[] };
type MotoGPFeed = {available:boolean;stale?:boolean;calendar?:{
  id:string;name:string;start:string;date:string;status:string;circuit:string;}[];
  upcoming?:{id:string;name:string;start:string;date:string;status:string;circuit:string;}[];
  updated_at?:string;};
type F1ScheduleFeed = {active:boolean;weekend?:{session?:{
  kind:string;number:number|null;start_at:string;end_at:string;status:string
  };event:string}|null};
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
  league: string;
  live: boolean;
  finished: boolean;
  sport: Sport;
};
const ARG = "America/Argentina/Buenos_Aires";
const SPORT_LINKS = [
  {slug:"nba",title:"NBA",icon:"🏀"},
  {slug:"nfl",title:"NFL",icon:"🏈"},
  {slug:"nhl",title:"NHL",icon:"🏒"},
  {slug:"mlb",title:"MLB",icon:"⚾"},
  {slug:"tennis",title:"ATP · Tenis",icon:"🎾"},
  {slug:"padel",title:"Pádel",icon:"🎾"},
  {slug:"motogp",title:"MotoGP",icon:"🏍️"},
  {slug:"rugby",title:"Rugby",icon:"🏉"},
  {slug:"ufc",title:"UFC · MMA",icon:"🥊"},
  {slug:"poker",title:"Póker",icon:"♠️"},
  {slug:"basketball",title:"Básquet",icon:"🏀"},
  {slug:"wnba",title:"WNBA",icon:"🏀"},
  {slug:"f1",title:"F1",icon:"🏎️"},
  {slug:"handball",title:"Handball",icon:"🤾"},
  {slug:"volleyball",title:"Vóley",icon:"🏐"},
  {slug:"afl",title:"AFL",icon:"🏉"},
  {slug:"boxing",title:"Boxeo",icon:"🥊"},
  {slug:"golf",title:"Golf",icon:"⛳"},
  {slug:"badminton",title:"Bádminton",icon:"🏸"},
  {slug:"cricket",title:"Cricket",icon:"🏏"},
  {slug:"hockey",title:"Hockey",icon:"🏒"},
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
    const claimsLive = game.live === true || state === "in" || state === "live" ||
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
      status, league: game.league || "", live, finished, sport,
    });
  }
  return results;
}

function GameCard({ game }: { game: HomeGame }) {
  const scoreAvailable = game.homeScore !== null && game.awayScore !== null;
  return <article class={"multi-home-game" + (game.live ? " multi-home-game-live" : "")}>
    <div class="multi-home-game-top">
      <span>{game.sport.icon} {game.sport.title}
        {game.league && <span class="multi-home-competition"> · {game.league}</span>}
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
    <div class="multi-home-game-actions">
      <a class="multi-home-watch-link"
        href={"#/tv/" + game.sport.slug + "/" + encodeURIComponent(game.home) + "/" + encodeURIComponent(game.away)}
        aria-label={`Dónde ver ${game.home} contra ${game.away}`}>📺 Dónde ver</a>
      <a class="multi-home-game-link" href={"#/sport/" + game.sport.slug}>Ver {game.sport.title} ↗</a>
    </div>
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
export function MultisportHome({ focusedNBA }: { focusedNBA?: Game }) {
  const { result:nba } = useApi<ScoreFeed>("/api/scoreboard/nba", 30000);
  const { result:wnba } = useApi<ScoreFeed>("/api/scoreboard/wnba", 180000);
  const { result:nfl } = useApi<ScoreFeed>("/api/scoreboard/nfl", 180000);
  const { result:nhl } = useApi<ScoreFeed>("/api/scoreboard/nhl", 180000);
  const { result:mlb } = useApi<ScoreFeed>("/api/scoreboard/mlb", 180000);
  const { result:rugby } = useApi<RugbyDashboardData>("/api/rugby/dashboard", 60000);
  const { result:motogp } = useApi<MotoGPFeed>("/api/reference/motogp?season="+new Date().getFullYear(), 300000);
  const { result:f1 } = useApi<F1ScheduleFeed>("/api/f1/live-timing", 60000);
  const { result:basketball } = useApi<SnapshotFeed>("/api/sports/basketball/overview", 300000);
  const { result:handball } = useApi<SnapshotFeed>("/api/sports/handball/overview", 300000);
  const { result:volleyball } = useApi<SnapshotFeed>("/api/sports/volleyball/overview", 300000);
  const { result:afl } = useApi<SnapshotFeed>("/api/sports/afl/overview", 300000);

  // The primary schedule can still list a live backup game as "Not Started".
  const nbaGames = (nba?.data?.games || []).filter(row =>
    !focusedNBA || !sameNBAEvent(focusedNBA, {...row, date:dateText(row.date)}));
  const sports: Sport[] = [
    {slug:"nba",title:"NBA",icon:"🏀",rank:0,games:nbaGames},
    {slug:"rugby",title:"Rugby",icon:"🏉",rank:5,games:[
      ...(rugby?.data?.live || []), ...(rugby?.data?.upcoming || []),
      ...(rugby?.data?.recent || [])]},
    {slug:"basketball",title:"Básquet",icon:"🏀",rank:6,games:basketball?.data?.matches || []},
    {slug:"handball",title:"Handball",icon:"🤾",rank:8,games:handball?.data?.matches || []},
    {slug:"volleyball",title:"Vóley",icon:"🏐",rank:9,games:volleyball?.data?.matches || []},
    {slug:"afl",title:"AFL",icon:"🏉",rank:10,games:afl?.data?.matches || []},
    {slug:"wnba",title:"WNBA",icon:"🏀",rank:5,games:wnba?.data?.games || []},
    {slug:"nfl",title:"NFL",icon:"🏈",rank:1,games:nfl?.data?.games || []},
    {slug:"nhl",title:"NHL",icon:"🏒",rank:2,games:nhl?.data?.games || []},
    {slug:"mlb",title:"MLB",icon:"⚾",rank:3,games:mlb?.data?.games || []},
  ];
  const now = new Date();
  const today = dayAR(now);
  const all = normalizedGames(sports, now);
  const byRank = (a:HomeGame,b:HomeGame) =>
    a.sport.rank - b.sport.rank || a.date.localeCompare(b.date);
  const liveRugby = all.filter(game=>game.live && game.sport.slug==="rugby").sort(byRank);
  const live = all.filter(game=>game.live && game.sport.slug!=="rugby").sort(byRank).slice(0,24);
  const delayedNBA = all.filter(g=>g.sport.slug==="nba"&&!g.live&&!g.finished&&
    Date.parse(g.date)<=now.getTime()&&now.getTime()-Date.parse(g.date)<6*3600000)
    .map(g=>({...g,status:"Actualización demorada"}));
  const todayGames = all.filter(game=>!game.live && !(game.sport.slug==="nba"&&!game.finished&&Date.parse(game.date)<=now.getTime()) && dayAR(new Date(game.date))===today)
    .sort((a,b)=>Number(!a.finished)-Number(!b.finished) || byRank(a,b)).slice(0,24);
  const upcoming = all.filter(game=>!game.live && !game.finished &&
      new Date(game.date).getTime() > now.getTime() &&
      dayAR(new Date(game.date))!==today)
    .sort((a,b)=>a.date.localeCompare(b.date) || byRank(a,b)).slice(0,8);
  const recent = all.filter(game=>game.finished && dayAR(new Date(game.date))!==today)
    .sort((a,b)=>b.date.localeCompare(a.date) || byRank(a,b)).slice(0,8);
  // Racing sessions are events, not fabricated team-vs-team fixtures.
  const races = (motogp?.data?.upcoming || []).filter(event=>event.id&&event.date&&
    new Date(event.date+"T23:59:59Z").getTime()>=now.getTime()).slice(0,3);
  const raceInProgress = races.filter(event=>/^(live|in.progress|in progress)$/i.test(event.status));
  const f1session=f1?.data?.weekend?.session;
  const f1Date=f1session?.start_at?new Date(f1session.start_at):null;
  const f1NotOld=f1Date&&f1Date.getTime()+3*3600000>now.getTime();
  return <section class="multi-home panel" aria-label="Marcadores de otros deportes">
    <div class="multi-home-heading">
      <div>
        <span class="eyebrow">LATENTE · OTROS DEPORTES</span>
        <h2>Resultados en vivo · Multideporte</h2>
      </div>
      <span class="multi-home-source">Datos según cobertura · Hora ARG</span>
    </div>
    <nav class="multi-home-navigation" aria-label="Ir a cada deporte">
      {SPORT_LINKS.map(item=><a key={item.slug} href={"#/sport/" + item.slug}>
        {item.icon} {item.title}</a>)}
    </nav>
    {live.length > 0 ? <GameStrip title="🔴 En vivo · NBA, NFL, NHL, MLB y otros deportes" games={live}/> :
      <p class="multi-home-empty">No hay otros partidos en vivo confirmados por las fuentes en este momento.</p>}
    <GameStrip title="🏉 Rugby en vivo · Clubes y selecciones" games={liveRugby} caption="Competiciones internacionales y nacionales verificadas por las fuentes de Rugby." />
    <GameStrip title="Partidos de hoy" games={todayGames}/>
    <GameStrip title="Próximos encuentros" games={upcoming}/>
    {(races.length>0||f1NotOld)&&<section class="multi-home-strip" aria-label="Próximas carreras y sesiones">
      <h3>Próximas carreras y sesiones</h3>
      <div class="multi-home-grid">
        {f1NotOld&&f1session&&<article class="multi-home-game">
          <div class="multi-home-game-top"><span>🏎️ Fórmula 1 · {f1?.data?.active?"EN VIVO CONFIRMADO":"Horario oficial"}</span>
            <span>{clockAR(f1Date!)}</span></div>
          <strong>{f1session.kind==="practice"?"Práctica libre "+f1session.number:
            f1session.kind==="qualifying"?"Clasificación":"Carrera"}</strong>
          <p class="multi-home-event-sub" data-no-translate>{f1?.data?.weekend?.event}</p>
          <a class="multi-home-game-link" href={"#/tv/f1/" + encodeURIComponent(f1?.data?.weekend?.event || "Gran Premio") + "/" + encodeURIComponent(f1session.kind)}>📺 Dónde ver Fórmula 1 ↗</a>
        </article>}
        {races.map(event=><article class="multi-home-game" key={event.id}>
          <div class="multi-home-game-top"><span>🏍️ MotoGP · {raceInProgress.includes(event)?"EN CURSO":"Próximo GP"}</span>
            <span>{new Date(event.start+"T12:00:00Z").toLocaleDateString(uiLocale(),{timeZone:"UTC",day:"numeric",month:"short"})}</span>
          </div>
          <strong data-no-translate>{event.name}</strong>
          <p class="multi-home-event-sub" data-no-translate>{event.circuit}</p>
          <small class="multi-home-event-sub">Fecha del GP confirmada · hora de largada pendiente</small>
          <a class="multi-home-game-link" href={"#/tv/motogp/" + encodeURIComponent(event.name) + "/" + encodeURIComponent("MotoGP")}>📺 Dónde ver MotoGP ↗</a>
        </article>)}
      </div>
    </section>}
    {delayedNBA.length>0&&<GameStrip title="NBA · A confirmar" games={delayedNBA}/>}
    <GameStrip title="Últimos resultados" games={recent}/>
    {!all.length && <p class="multi-home-empty">Los resultados aparecerán cuando las fuentes
      publiquen datos confirmados. Mientras tanto, podés entrar a cada deporte.</p>}
  </section>;
}
