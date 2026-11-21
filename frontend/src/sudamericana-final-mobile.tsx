import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import type { Match } from "./types";
import { TeamMark } from "./team-mark";
import { verifiedShootout } from "./penalty-score";
import { SUDAMERICANA_FINAL, finalState, isSudamericanaFinal, finalTimeline, finalEventLabel,
  type FinalDetails, type FinalLineup } from "./sudamericana-final-model";
import "./sudamericana-final-mobile.css";

const SOURCE = "https://www.tycsports.com/copa-sudamericana/conmebol-copa-sudamericana-2026-atletico-mineiro-vs-boca-juniors-final-id772262.html";
const PROBABLES = [
  { id: 451, name: "Boca Juniors", coach: "Rodolfo Arruabarrena", players: "Álvaro Montero; Leandro Lozano, Lautaro Di Lollo, Facundo Herrera, Lautaro Blanco; Leandro Paredes, Milton Delgado, Santiago Ascacíbar; Alan Velasco o Tomás Aranda, Sebastián Villa y Miguel Merentiel." },
  { id: 1062, name: "Atlético Mineiro", coach: "Eduardo Domínguez", players: "Éverson; Natanael, Vitão, Lyanco, Renan Lodi; Kevin Castaño, Maycon, Fred; Tomás Cuello, Bernard y Mateo Cassierra." },
];
const displayName = (id: number) => id === 451 ? "Boca Juniors" : "Atlético Mineiro";
const argentinaTime = (value: string) => new Date(value).toLocaleTimeString("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
});

function Lineup({ lineup }: { lineup: FinalLineup }) {
  return <div class="sudamericana-final-mobile__squad">
    <h3>{displayName(lineup.team_id)} · {lineup.formation || "Esquema no informado"}</h3>
    <p class="sudamericana-final-mobile__note">Once inicial informado por el proveedor</p>
    <ol>{lineup.start.map(player => <li key={player.id}><b>{player.number ?? "—"}</b> {player.name}</li>)}</ol>
    {lineup.coach && <p>DT: {lineup.coach}</p>}
    {!!lineup.bench?.length && <details><summary>Suplentes ({lineup.bench.length})</summary>
      <p>{lineup.bench.map(player => `${player.number ?? "—"} ${player.name}`).join(" · ")}</p></details>}
  </div>;
}

/** Same dated card on mobile and desktop; provider status drives live/final mode. */
export function SudamericanaFinalMobile() {
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const eligible = clock >= SUDAMERICANA_FINAL.start && clock < SUDAMERICANA_FINAL.end;
  const interval = clock >= SUDAMERICANA_FINAL.kickoff - 10 * 60000 ? 5000 : 30000;
  const { result, error, retry } = useApi<Match>(eligible ? `/api/fixtures/${SUDAMERICANA_FINAL.id}` : null, interval);
  const match = isSudamericanaFinal(result?.data) ? result.data : null;
  const state = finalState(match, clock);
  const { result: details, error: detailError } = useApi<FinalDetails>(
    eligible ? `/api/fixtures/${SUDAMERICANA_FINAL.id}/details` : null, state.phase === "preview" ? 60000 : 15000);
  const timeline = finalTimeline(details?.data.events || []);
  const shootout = match ? verifiedShootout(match) : null;
  const tracking = state.phase !== "preview";
  const matchLink = `#/match/${SUDAMERICANA_FINAL.id}`;
  const hasError = !!error || (!!result && !match);
  if (!eligible) return null;
  return <section class={`sudamericana-final-mobile${tracking ? " sudamericana-final-mobile--tracking" : ""}`}
    aria-label="Final de la Copa Sudamericana: Boca contra Atlético Mineiro" data-no-translate>
    {!tracking && <a class="sudamericana-final-mobile__art" href={matchLink} aria-label="Boca vs. Atlético Mineiro: sábado 21 de noviembre de 2026, 19:30 de Argentina. Abrir partido.">
      <img src="/images/sudamericana/final-2026.webp" width="720" height="900" decoding="async"
        alt="Final Copa Sudamericana 2026. Boca vs. Atlético Mineiro. Paredes, Merentiel, Bernard y Cuello. Hoy, 21 de noviembre, 19:30 de Argentina, en Barranquilla. TV: ESPN y DSports. Streaming: Disney+ Premium y DGO. Latente."/>
    </a>}
    <div class="sudamericana-final-mobile__content">
      <header class="sudamericana-final-mobile__heading">
        <div><span>FINAL · COPA SUDAMERICANA 2026</span><h2>{tracking ? "La final, minuto a minuto" : "La final de la Sudamericana"}</h2></div>
        <b class={`sudamericana-final-mobile__badge${state.live && !state.delayed && !hasError ? " is-live" : ""}`} role="status">
          {hasError ? "ACTUALIZACIÓN PENDIENTE" : state.badge}</b>
      </header>
      {!tracking && <p class="sudamericana-final-mobile__time"><time dateTime="2026-11-21T19:30:00-03:00">21 NOV · <strong>19:30 ARG</strong></time> · Boca vs. Atlético Mineiro</p>}
      {tracking && <div class="sudamericana-final-mobile__live-layout">
        <div>
          <div class="sudamericana-final-mobile__scoreboard" role="status" aria-live="polite" aria-atomic="true">
            <a href="#/team/1062"><TeamMark name="Atlético Mineiro" teamId={1062} sport="football"/><strong>Atlético Mineiro</strong></a>
            <div class="sudamericana-final-mobile__score">
              <strong>{match?.home_goals ?? "—"}<span>:</span>{match?.away_goals ?? "—"}</strong>
              <span>{state.label}</span>
              {state.minute && <b>{state.delayed ? "Último minuto: " : ""}{state.minute}</b>}
            </div>
            <a href="#/team/451"><TeamMark name="Boca Juniors" teamId={451} sport="football"/><strong>Boca Juniors</strong></a>
          </div>
          {shootout && <p class="sudamericana-final-mobile__shootout">Penales: <b>{shootout.home}–{shootout.away}</b> · Atlético Mineiro / Boca</p>}
          {(state.delayed || hasError) && <p class="sudamericana-final-mobile__warning" role="status">Último marcador recibido. La actualización está demorada.{error && <> <button type="button" onClick={retry}>Reintentar</button></>}</p>}
          {state.phase === "waiting" && <p class="sudamericana-final-mobile__note">{!match || ["NS", "TBD"].includes(match.status) ? "Esperando la confirmación del inicio del proveedor." : "El estado se actualizará cuando el proveedor informe novedades."}</p>}
          <p class="sudamericana-final-mobile__note">{match && Number.isFinite(Date.parse(match.updated_at)) ? `Último dato: ${argentinaTime(match.updated_at)} ARG · ${result?.meta.provider || "Proveedor deportivo"}` : "Marcador pendiente de publicación."}</p>
          <a class="sudamericana-final-mobile__more" href={matchLink}>Ver ficha y estadísticas del partido</a>
        </div>
        <div class="sudamericana-final-mobile__timeline">
          <h3>Minuto a minuto</h3>
          {detailError && <p class="sudamericana-final-mobile__note">Actualización de incidencias pendiente. Se conserva el último detalle recibido.</p>}
          {timeline.length ? <ol>{timeline.map((event, i) => {
            const description = finalEventLabel(event);
            return <li key={`${event.team_id}-${event.minute}-${event.type}-${i}`}>
              <b>{event.minute == null ? "—" : `${event.minute}${event.extra ? "+" + event.extra : ""}′`}</b>
              <span aria-hidden="true">{description.icon}</span>
              <div><strong>{description.label} · {displayName(event.team_id)}</strong>
                <p>{event.type.toLowerCase() === "subst" ? `Sale ${event.player || "jugador sin informar"}${event.assist ? "; entra " + event.assist : ""}` : event.player || "Protagonista sin informar"}</p>
                {event.assist && event.type.toLowerCase() === "goal" && <small>Asistencia: {event.assist}</small>}
              </div>
            </li>;
          })}</ol> : <p class="sudamericana-final-mobile__note">Las incidencias aparecerán cuando el proveedor las publique.</p>}
          {details?.meta.updated_at && <p class="sudamericana-final-mobile__note">Detalle actualizado: {argentinaTime(details.meta.updated_at)} ARG</p>}
        </div>
      </div>}
      <p>Dónde ver en Argentina</p>
      <nav class="sudamericana-final-mobile__watch" aria-label="Canales y plataformas de la final en Argentina">
        <a href="https://www.espn.com.ar/" target="_blank" rel="noopener noreferrer">ESPN</a>
        <a href="https://www.directvsports.com/" target="_blank" rel="noopener noreferrer">DSports</a>
        <a href="https://www.disneyplus.com/es-ar" target="_blank" rel="noopener noreferrer">Disney+ Premium</a>
        <a href="https://www.directvgo.com/ar/home" target="_blank" rel="noopener noreferrer">DGO</a>
      </nav>
      <p class="sudamericana-final-mobile__note">TV con abono · Streaming con suscripción.</p>
      <details class="sudamericana-final-mobile__lineups">
        <summary>Ver formaciones, plantillas y datos</summary>
        <div class="sudamericana-final-mobile__squads">{PROBABLES.map(team => {
          const lineup = details?.data.lineups?.find(row => row.team_id === team.id && row.start?.length === 11);
          return lineup ? <Lineup key={team.id} lineup={lineup}/> : <div key={team.id} class="sudamericana-final-mobile__squad">
            <h3>{team.name} · Formación probable</h3><p>{team.players}</p><p>DT: {team.coach}.</p>
            <p class="sudamericana-final-mobile__note">Sujeta a confirmación oficial. Previa del 21/11/2026.</p></div>;
        })}</div>
        <p>Estadio Metropolitano Roberto Meléndez · Barranquilla, Colombia. Árbitro: Andrés Matonte.</p>
        <p>Final única: si empatan, hay alargue y, de persistir la igualdad, penales.</p>
        <p><a href={SOURCE} target="_blank" rel="noopener noreferrer">Fuente de las formaciones: TyC Sports</a> · <a href="https://www.afa.com.ar/es/posts/se-confirmaron-los-horarios-de-las-finales-de-las-copas-libertadores-y-sudamericana" target="_blank" rel="noopener noreferrer">Horario: AFA</a></p>
      </details>
      <a class="sudamericana-final-mobile__more" href="#/league/11">Ver Copa Sudamericana</a>
    </div>
  </section>;
}
