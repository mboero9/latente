import { useEffect, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { useApi } from "./api";
import { IdentityImage } from "./identity-image";
import { TeamMark } from "./team-mark";
import { nbaIsLive, selectDailyNBA, type DailyNBAGame } from "./mobile-nba-model";
import "./mobile-nba-daily.css";

const MOBILE = "(max-width: 700px)";
const shortName = (name: string) => name.split(" ").slice(-1)[0];
const periodName = (period: number) => period > 4 ? `PR${period - 4}` : `C${period}`;

function DailyCard({fallback}: {fallback: ComponentChildren}) {
  const { result, error, retry } = useApi<{ games?: DailyNBAGame[] }>("/api/scoreboard/nba", 30000);
  const game = selectDailyNBA(result?.data.games || []);
  const live = game && nbaIsLive(game);
  const finished = game && (game.completed || game.state === "post");
  const status = !game ? "" : live ? /halftime/i.test(game.status_detail || "") ? "Entretiempo" :
    [game.period ? periodName(game.period) : "En vivo", game.clock].filter(Boolean).join(" · ") :
    finished ? "Finalizado" : new Date(game.date).toLocaleTimeString("es-AR", {
      timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", hour12: false,
    }) + " (ARG)";
  const periods = game ? [...new Set([1, 2, 3, 4,
    ...(game.nba?.home.periods || []).map(row => row.period),
    ...(game.nba?.away.periods || []).map(row => row.period),
  ])].sort((a, b) => a - b) : [];
  const leaders = game ? (["home", "away"] as const).flatMap(side => {
    const scorer = game.nba?.[side].scorer;
    return scorer ? [{ ...scorer, side, team: game[side] }] : [];
  }) : [];
  // Keep this component mounted while showing the agenda so polling can
  // automatically bring NBA back when the next day's games are published.
  if (!game) return <>{fallback}</>;
  return <section class={`mobile-nba-daily${live ? " mobile-nba-daily--live" : ""}`} aria-label="Partido del día de NBA" data-no-translate>
    <header class="mobile-nba-heading">
      <a class="mobile-nba-logo" href="#/sport/nba" aria-label="Ir a la sección NBA">
        <IdentityImage sources={["/watch-logos/nba.svg"]} width={26} height={34} fallback={<b>NBA</b>}/>
      </a>
      <h2>Partido del día <span>NBA</span></h2>
      <span class="mobile-nba-status">{live && <i aria-label="En vivo"/>}{status}</span>
    </header>
    <>
      <div class="mobile-nba-teams">
        <div class="mobile-nba-team"><TeamMark name={game.home} logo={game.home_logo} sport="nba"/><strong>{game.home}</strong></div>
        <strong class="mobile-nba-score" aria-label={`${game.home_score ?? "sin marcador"} a ${game.away_score ?? "sin marcador"}`}>
          {live || finished ? `${game.home_score ?? "—"} : ${game.away_score ?? "—"}` : "VS"}
        </strong>
        <div class="mobile-nba-team"><TeamMark name={game.away} logo={game.away_logo} sport="nba"/><strong>{game.away}</strong></div>
      </div>
      <div class="mobile-nba-periods" role="region" aria-label="Puntos por cuarto" tabIndex={0}>
        <table><thead><tr><th scope="col">Cuartos</th>{periods.map(p => <th scope="col" key={p}>{periodName(p)}</th>)}<th scope="col">Total</th></tr></thead>
          <tbody>{(["home", "away"] as const).map(side => <tr key={side}>
            <th scope="row" title={game[side]}>{shortName(game[side])}</th>
            {periods.map(p => <td key={p}>{game.nba?.[side].periods.find(row => row.period === p)?.points ?? "—"}</td>)}
            <td>{live || finished ? game[`${side}_score`] ?? "—" : "—"}</td>
          </tr>)}</tbody></table>
      </div>
      <div class="mobile-nba-leaders">
        <h3>Máximos anotadores</h3>
        {leaders.length ? leaders.map(player => <p key={player.side}><span>{player.name} <small>· {shortName(player.team)}</small></span><b>{player.points} pts</b></p>) :
          <p class="mobile-nba-pending">{live || finished ? "Estadísticas pendientes de publicación." : "Parciales y anotadores al comenzar."}</p>}
      </div>
      <a class="mobile-nba-details" href={/^[0-9]{5,20}$/.test(game.id) ? `#/sport/nba/game-${game.id}` : "#/sport/nba"}>Ver estadísticas del partido</a>
      {error && <p class="mobile-nba-pending" role="status">Actualización pendiente. <button type="button" onClick={retry}>Reintentar</button></p>}
    </>
  </section>;
}

export function MobileNBADaily({fallback}: {fallback: ComponentChildren}) {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE).matches);
  useEffect(() => {
    const media = window.matchMedia(MOBILE);
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return mobile ? <DailyCard fallback={fallback}/> : <>{fallback}</>;
}
