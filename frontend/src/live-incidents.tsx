import type { Match } from "./types";

export type LiveIncident = {
  kind: "goal" | "yellow" | "red";
  minute: number | null;
  extra: number | null;
  team_id: number;
  player: string;
  own_goal: boolean;
  penalty: boolean;
};
export type LiveIncidentSnapshot = {
  fixture_id: number;
  checked_at: string | null;
  events: LiveIncident[];
};

function timeLabel(event: LiveIncident) {
  return event.minute == null
    ? ""
    : `${event.minute}${event.extra ? "+" + event.extra : ""}′ `;
}

export function LiveIncidentStrip({
  match,
  snapshot,
  compact = false,
}: {
  match: Match;
  snapshot?: LiveIncidentSnapshot;
  compact?: boolean;
}) {
  // Missing and empty event reports are NOT zero goals or zero cards.
  const incidents = snapshot?.events ?? [];
  // Show EVERY verified goal; cap only cards, so Messi or late goals are not hidden.
  const visible = [
    ...incidents.filter(event=>event.kind==="goal"),
    ...incidents.filter(event=>event.kind!=="goal").slice(0,5),
  ].sort((a,b)=>(a.minute??999)-(b.minute??999)||
    (a.extra??0)-(b.extra??0));
  const pending = !snapshot?.checked_at;
  // In the matchday list omit empty or unverified reports instead of adding
  // a placeholder to every match. The detailed view stays available.
  if (compact && (!snapshot?.checked_at || visible.length === 0)) return null;

  return (
    <div class={`live-incidents${compact ? " live-incidents-compact" : ""}`} aria-label={`Goles y tarjetas: ${match.home.name} contra ${match.away.name}`}>
      {visible.length ? <>
        <span class="live-incidents-caption">Goles y tarjetas</span>
        <span class="live-incidents-items">
          {visible.map((event, index) => {
            const name = event.team_id === match.home.id ? match.home.name
              : event.team_id === match.away.id ? match.away.name : "Equipo";
            const icon = event.kind === "goal" ? "⚽" : event.kind === "red" ? "🟥" : "🟨";
            const qualifier = event.own_goal ? " · e/c"
              : event.penalty ? " · penal" : "";
            return <span key={`${event.team_id}-${event.minute}-${index}`}
              class="live-incident" title={`${name}: ${event.player || "Autor sin informar"}${qualifier}`}>
              <span aria-hidden="true">{icon}</span>
              <span>{timeLabel(event)}{event.player || name}{qualifier}</span>
            </span>;
          })}
          {incidents.length > visible.length && <a href={`#/match/${match.id}`}
            class="live-incidents-more">+{incidents.length - visible.length} tarjetas más</a>}
        </span>
      </> : <span class="live-incidents-pending">
        ⚽ 🟨 🟥 {pending ? "Incidencias pendientes del proveedor" : "Sin detalle de goles o tarjetas confirmado"}
      </span>}
      <a class="live-incidents-detail" href={`#/match/${match.id}`}>Detalle ↗</a>
    </div>
  );
}
