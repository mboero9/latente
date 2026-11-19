import type { NBAGameSummary } from "./nba-boxscore";

export type DailyNBAGame = NBAGameSummary & {
  id: string; date: string; state: string; completed: boolean;
  period?: number | null; clock?: string | null; status_detail?: string | null;
};
export const nbaIsLive = (game: DailyNBAGame) =>
  !game.completed && ["in", "live", "playing"].includes(game.state.toLowerCase());
const day = (date: Date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit",
}).format(date);

/** Only the Argentine day's games; live, nearest tip-off, latest final. */
export function selectDailyNBA(games: DailyNBAGame[], now = new Date()) {
  const today = day(now);
  const eligible = games.filter(game => {
    const date = new Date(game.date);
    return Number.isFinite(date.getTime()) && day(date) === today &&
      !/postpon|cancel/i.test(`${game.state} ${game.status_detail || ""}`);
  });
  const rank = (game: DailyNBAGame) => nbaIsLive(game) ? 0 :
    game.completed || game.state === "post" ? 2 : 1;
  return eligible.sort((a, b) => rank(a) - rank(b) ||
    (rank(a) === 2 ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) ||
    a.id.localeCompare(b.id))[0];
}
