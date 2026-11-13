import { useState } from "preact/hooks";
import { useApi } from "./api";
import { IdentityImage } from "./identity-image";
import { TeamMark } from "./team-mark";
import { uiLocale } from "./ui-locale";
import "./nba-boxscore.css";

type PeriodScore = { period: number; points: number };
type SideSummary = { periods: PeriodScore[]; scorer?: { name: string; points: number } | null };

export type NBAGameSummary = {
  home: string; away: string;
  home_score: number | null; away_score: number | null;
  home_logo?: string | null; away_logo?: string | null;
  nba?: { home: SideSummary; away: SideSummary };
};

type Game = NBAGameSummary & {
  date: string; state: string; completed: boolean; status: string;
  status_detail?: string | null; period?: number | null; clock?: string | null;
};
type Stats = Partial<Record<string, string | number>>;
type Player = { id: string; name: string; photo?: string | null; stats: Stats };
type Team = { id: string; name: string; abbreviation?: string; logo?: string | null; stats: Stats; players: Player[] };
type Boxscore = { available: boolean; game?: Game; teams?: Team[]; updated_at?: string; message?: string };

const PLAYER_COLUMNS = [
  ["minutes", "MIN", "Minutos"], ["points", "PTS", "Puntos"],
  ["rebounds", "REB", "Rebotes"], ["assists", "AST", "Asistencias"],
  ["twos", "2P", "Tiros de dos"], ["threes", "3P", "Triples"],
  ["free_throws", "TL", "Tiros libres"], ["field_goals", "TC", "Tiros de campo"],
  ["steals", "ROB", "Robos"], ["blocks", "TAP", "Tapones"],
  ["turnovers", "PÉR", "Pérdidas"], ["fouls", "FAL", "Faltas"], ["plus_minus", "+/−", "Más/menos"],
] as const;
const TEAM_COLUMNS = PLAYER_COLUMNS.slice(2, 12);
export const NBA_EVENT_ID = /^[0-9]{5,20}$/;

function periodLabel(period: number) {
  return period > 4 ? `PR${period - 4}` : `C${period}`;
}

export function nbaGameStatus(game: Game, live: boolean) {
  const detail = game.status_detail || game.status;
  if (live) {
    if (/halftime/i.test(detail)) return "Entretiempo";
    if (/end of/i.test(detail) && game.period) return `Fin de ${periodLabel(game.period)}`;
    return [game.period ? periodLabel(game.period) : "", game.clock].filter(Boolean).join(" · ") || detail;
  }
  const overtime = /\/(\d*)OT/i.exec(detail);
  if (overtime && (game.completed || game.state === "post")) {
    return overtime[1] ? `${overtime[1]} prórrogas` : "Prórroga";
  }
  if (game.completed) return "";
  if (/postponed/i.test(detail)) return "Postergado";
  if (/cancelled|canceled/i.test(detail)) return "Cancelado";
  return game.state === "post" ? detail : "";
}

export function NBAPeriodScores({ game }: { game: NBAGameSummary }) {
  const home = new Map(game.nba?.home.periods.map(row => [row.period, row.points]));
  const away = new Map(game.nba?.away.periods.map(row => [row.period, row.points]));
  const periods = [...new Set([...home.keys(), ...away.keys()])].sort((a, b) => a - b);
  if (!periods.length) return null;
  return <div class="nba-period-scroll" role="region" aria-label="Parciales por cuarto" tabIndex={0}>
    <table class="nba-period-table">
      <thead><tr><th scope="col">Equipo</th>
        {periods.map(period => <th scope="col" key={period}>{periodLabel(period)}</th>)}
        <th scope="col">Total</th>
      </tr></thead>
      <tbody>{(["home", "away"] as const).map(side => {
        const scores = side === "home" ? home : away;
        return <tr key={side}>
          <th scope="row" data-no-translate>{game[side]}</th>
          {periods.map(period => <td key={period}>{scores.get(period) ?? "—"}</td>)}
          <td>{game[`${side}_score`] ?? "—"}</td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

export function NBAScoringLeaders({ game }: { game: NBAGameSummary }) {
  const scorers = [game.nba?.home.scorer, game.nba?.away.scorer].filter(scorer => !!scorer);
  return scorers.length > 0 && <div class="nba-card-leaders" aria-label="Máximos anotadores">
    {scorers.map(scorer => <span key={scorer.name}><span data-no-translate>{scorer.name}</span> <b>{scorer.points} pts</b></span>)}
  </div>;
}

function TeamTotals({ teams }: { teams: Team[] }) {
  const columns = TEAM_COLUMNS.filter(([key]) => teams.some(team => team.stats[key] != null));
  if (!columns.length) return null;
  return <section class="panel nba-box-panel">
    <h2>Totales por equipo</h2>
    <table class="nba-box-totals"><thead><tr><th scope="col">Estadística</th>
      {teams.map(team => <th scope="col" key={team.id} data-no-translate>{team.abbreviation || team.name}</th>)}
    </tr></thead><tbody>
      {columns.map(([key, , label]) => <tr key={key}><th scope="row">{label}</th>
        {teams.map(team => <td key={team.id}>{team.stats[key] ?? "—"}</td>)}
      </tr>)}
    </tbody></table>
  </section>;
}

function PlayerTable({ team }: { team: Team }) {
  const [order, setOrder] = useState("points");
  const players = [...team.players].sort((a, b) => Number(b.stats[order] ?? -1) - Number(a.stats[order] ?? -1));
  if (!players.length) return <p class="coverage-notice">Estadísticas de jugadores pendientes para este equipo.</p>;
  const columns = PLAYER_COLUMNS.filter(([key]) => players.some(player => player.stats[key] != null));
  return <>
    <div class="nba-box-table-controls">
      <p class="updated">Tiros convertidos–intentados.</p>
      <label>Ordenar por <select value={order} onChange={event => setOrder(event.currentTarget.value)}>
        <option value="points">Puntos</option>
        <option value="rebounds">Rebotes</option>
        <option value="assists">Asistencias</option>
      </select></label>
    </div>
    <div class="table-scroll nba-box-table-scroll" role="region" aria-label={`Jugadores de ${team.name}`} tabIndex={0}>
      <table class="nba-box-player-table">
        <thead><tr><th scope="col">Jugador</th>
          {columns.map(([key, label, name]) => <th scope="col" key={key} title={name} aria-label={name}>{label}</th>)}
        </tr></thead>
        <tbody>{players.map(player => <tr key={player.id}>
          <th scope="row"><span class="nba-box-player-name">
            <IdentityImage sources={[player.photo || undefined]} width={36} height={36}
              fallback={<span aria-hidden="true" class="nba-box-initials">{player.name.split(" ").slice(0, 2).map(name => name[0]).join("")}</span>}/>
            <span data-no-translate>{player.name}</span>
          </span></th>
          {columns.map(([key]) => <td key={key}>{player.stats[key] ?? "—"}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </>;
}

export function NBABoxscorePage({ eventId }: { eventId: string }) {
  const [selectedTeam, setSelectedTeam] = useState("");
  const { result, loading, error, retry } = useApi<Boxscore>(
    NBA_EVENT_ID.test(eventId) ? `/api/nba/games/${eventId}/boxscore` : null, 30000);
  const data = result?.data;
  const game = data?.game;
  const teams = data?.teams || [];
  const team = teams.find(item => item.id === selectedTeam) || teams.find(item => item.players.length) || teams[0];
  const live = game?.state === "in";
  const status = game ? nbaGameStatus(game, live) : "";
  return <section class="sport-landing nba-boxscore" aria-labelledby="nba-boxscore-title">
    <a class="official-standings-link" href="#/sport/nba">← Volver a NBA</a>
    <h1 id="nba-boxscore-title">Estadísticas del partido</h1>
    {game && <article class={`panel sport-game nba-score-3d${live ? " nba-score-live" : ""}`}>
      <div class="sport-game-meta">
        <strong class="nba-score-state">{live ? "● EN VIVO" : game.completed ? "FINALIZADO" : status || "PROGRAMADO"}</strong>
        {status && (live || game.completed) && <small>{status}</small>}
      </div>
      <div class="sport-game-teams">
        <strong class="sport-team"><TeamMark name={game.home} logo={game.home_logo} sport="nba"/><span data-no-translate>{game.home}</span></strong>
        <span>{game.home_score ?? "—"} : {game.away_score ?? "—"}</span>
        <strong class="sport-team sport-team-away"><TeamMark name={game.away} logo={game.away_logo} sport="nba"/><span data-no-translate>{game.away}</span></strong>
      </div>
      <NBAPeriodScores game={game}/>
    </article>}
    {loading && !data && <p role="status">Cargando estadísticas…</p>}
    {(error || (!loading && !data?.available)) && <div class="coverage-notice">
      <p>{error || data?.message || "Todavía no hay estadísticas publicadas para este partido."}</p>
      {NBA_EVENT_ID.test(eventId) && <button type="button" class="us-feature-more" onClick={retry}>Reintentar</button>}
    </div>}
    {data?.available && <>
      <TeamTotals teams={teams}/>
      {team && <section class="panel nba-box-panel">
        <h2>Estadísticas de jugadores</h2>
        <div class="nba-tabs" role="group" aria-label="Equipo">
          {teams.map(item => <button type="button" key={item.id} aria-pressed={team.id === item.id}
            onClick={() => setSelectedTeam(item.id)}><span data-no-translate>{item.name}</span></button>)}
        </div>
        <PlayerTable team={team}/>
      </section>}
      <p class="updated">Datos de ESPN{data.updated_at && <> · {new Date(data.updated_at).toLocaleTimeString(uiLocale(),
        { timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit" })} (ARG)</>}</p>
    </>}
  </section>;
}
