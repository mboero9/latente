import { useApi } from "./api";
import { SportNavLogo } from "./sport-nav-logo";
import { TeamMark } from "./team-mark";
import { pickPriorityGame } from "./live-priority-model";
import type { Feed, Game, League } from "./live-priority-model";
export { isConfirmedLive, pickPriorityGame } from "./live-priority-model";
import "./live-priority-widget.css";

function statusText(league:League, game:Game):string {
  const clock=(game.clock||"").trim();
  const period=game.period;
  // A quarter, inning, set or remaining time is shown only if provider sent it.
  const prefix=period && period>0 ?
    league==="mlb" ? `Inning ${period}` :
    league==="tennis" ? `Set ${period}` :
    league==="nhl" ? `Período ${period}` : `Q${period}` : "";
  return [prefix,clock].filter(Boolean).join(" · ") || game.status_detail ||
    game.status || "En juego";
}

/** One verified game, strict NBA → MLB → NFL → tennis → NHL priority. */
export function LivePriorityWidget(){
  const {result:nba}=useApi<Feed>("/api/scoreboard/nba",30000);
  const {result:mlb}=useApi<Feed>("/api/scoreboard/mlb",60000);
  const {result:nfl}=useApi<Feed>("/api/scoreboard/nfl",60000);
  const {result:tennis}=useApi<Feed>("/api/scoreboard/tennis",60000);
  const {result:nhl}=useApi<Feed>("/api/scoreboard/nhl",60000);
  // Keep the daily NBA game eligible in the home live widget.
  const isCelticsSpurs = (game:Game) => {
    const teams = `${game.home} ${game.away}`.toLowerCase();
    return /\b(boston|celtics)\b/.test(teams) && /\b(san antonio|spurs)\b/.test(teams);
  };
  const nbaFeed = nba?.data ? {...nba.data, games: [...(nba.data.games || [])].sort((a,b) => Number(isCelticsSpurs(b))-Number(isCelticsSpurs(a)))} : undefined;
  const pick=pickPriorityGame({
    nba:nbaFeed, mlb:mlb?.data, nfl:nfl?.data, tennis:tennis?.data, nhl:nhl?.data,
  });
  if(!pick) return null;
  const {league,game}=pick;
  return <aside class="live-priority-widget panel" aria-label={`En vivo, ${league.name}`}>
    <div class="live-priority-head">
      <span class="live-priority-league"><SportNavLogo slug={league.slug} fallback={league.symbol}/><strong>{league.name}</strong></span>
      <span class="live-priority-pill"><span aria-hidden="true" class="live-dot"/> EN VIVO</span>
    </div>
    <div class="live-priority-match">
      <div class="live-priority-team">
        <TeamMark name={game.home} logo={game.home_logo} sport={league.slug}/>
        <span data-no-translate title={game.home}>{game.home}</span>
        <strong>{game.home_score??"—"}</strong>
      </div>
      <div class="live-priority-team">
        <TeamMark name={game.away} logo={game.away_logo} sport={league.slug}/>
        <span data-no-translate title={game.away}>{game.away}</span>
        <strong>{game.away_score??"—"}</strong>
      </div>
    </div>
    <div class="live-priority-foot">
      <small>{statusText(league.slug,game)}</small>
      <a href={"#/tv/" + league.slug + "/" + encodeURIComponent(game.home) + "/" + encodeURIComponent(game.away)}
         aria-label={`Dónde ver ${game.home} contra ${game.away}`}>
         📺 Dónde ver <span aria-hidden="true">↗</span></a>
    </div>
  </aside>;
}
