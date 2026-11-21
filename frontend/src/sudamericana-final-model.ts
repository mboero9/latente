import type { Match } from "./types";

export const SUDAMERICANA_FINAL = {
  id: 1647047, league: 11, home: 1062, away: 451,
  kickoff: Date.parse("2026-11-21T19:30:00-03:00"),
  start: Date.parse("2026-11-21T00:00:00-03:00"),
  end: Date.parse("2026-11-22T06:00:00-03:00"),
};
const LIVE = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"]);
const FINAL = new Set(["FT", "AET", "PEN", "AWD", "WO"]);
const LABELS: Record<string, string> = {
  NS: "Por comenzar", TBD: "Horario a confirmar", "1H": "Primer tiempo", HT: "Entretiempo",
  "2H": "Segundo tiempo", ET: "Alargue", BT: "Pausa del alargue", P: "Tanda de penales",
  FT: "Finalizado", AET: "Finalizado tras alargue", PEN: "Finalizado por penales",
  INT: "Interrumpido", SUSP: "Suspendido", PST: "Postergado", CANC: "Cancelado",
  ABD: "Abandonado", AWD: "Resultado adjudicado", WO: "No presentado", LIVE: "En juego",
};
export function isSudamericanaFinal(match: Match | null | undefined): match is Match {
  return !!match && match.id === SUDAMERICANA_FINAL.id && match.league_id === 11 &&
    match.home.id === SUDAMERICANA_FINAL.home && match.away.id === SUDAMERICANA_FINAL.away;
}
export function finalState(match: Match | null | undefined, now: number) {
  const game = isSudamericanaFinal(match) ? match : null;
  const finished = !!game && FINAL.has(game.status);
  const live = !!game && LIVE.has(game.status);
  const age = game ? now - Date.parse(game.updated_at) : Infinity;
  const delayed = live && (!!game?.stale || !Number.isFinite(age) || age > 120_000);
  const status = game?.status;
  const waiting = !live && !finished && (now >= SUDAMERICANA_FINAL.kickoff ||
    (!!status && !["NS", "TBD"].includes(status)));
  const minute = game?.elapsed == null ? null : `${game.elapsed}${game.extra ? "+" + game.extra : ""}′`;
  return {
    phase: finished ? "finished" : live ? "live" : waiting ? "waiting" : "preview",
    live, finished, delayed, minute,
    label: status ? LABELS[status] || "Estado pendiente de confirmación" : "Esperando datos del partido",
    badge: delayed ? "ACTUALIZACIÓN DEMORADA" : status === "INT" ? "INTERRUMPIDO" : finished ? "FINAL" :
      live && status !== "INT" ? "EN VIVO" : waiting ? "EN SEGUIMIENTO" : "HOY",
  };
}

export type FinalEvent = {
  minute: number | null; extra: number | null; team_id: number; player: string;
  assist: string | null; type: string; detail: string; comments?: string | null;
};
export type FinalPlayer = { id: number; name: string; number: number | null };
export type FinalLineup = {
  team_id: number; formation: string | null; coach: string | null;
  start: FinalPlayer[]; bench: FinalPlayer[];
};
export type FinalDetails = { events: FinalEvent[]; lineups: FinalLineup[] };

/** Keep provider events only, newest first; never manufacture minutes or commentary. */
export function finalTimeline(events: FinalEvent[]): FinalEvent[] {
  const seen = new Set<string>();
  return events.filter(event => {
    if (![SUDAMERICANA_FINAL.home, SUDAMERICANA_FINAL.away].includes(event.team_id)) return false;
    const key = JSON.stringify([event.minute, event.extra, event.team_id, event.type, event.detail, event.player, event.assist]);
    if (seen.has(key)) return false;
    seen.add(key); return true;
  }).sort((a, b) => (b.minute ?? -1) - (a.minute ?? -1) || (b.extra ?? 0) - (a.extra ?? 0));
}
export function finalEventLabel(event: Pick<FinalEvent, "type" | "detail">) {
  const type = event.type.toLowerCase(), detail = event.detail.toLowerCase();
  if (type === "goal") {
    if (detail.includes("missed")) return { icon: "❌", label: "Penal no convertido" };
    return { icon: "⚽", label: detail.includes("own") ? "Gol en contra" : detail.includes("penalty") ? "Gol de penal" : "Gol" };
  }
  if (type === "card") return /red|second yellow/.test(detail)
    ? { icon: "🟥", label: /second yellow/.test(detail) ? "Expulsión por doble amarilla" : "Tarjeta roja" }
    : { icon: "🟨", label: "Tarjeta amarilla" };
  if (type === "subst") return { icon: "⇄", label: "Cambio" };
  if (type === "var") return { icon: "VAR", label: detail.includes("goal cancelled") ? "Gol anulado por VAR" :
    detail.includes("goal confirmed") ? "Gol confirmado por VAR" : detail.includes("penalty confirmed") ? "Penal confirmado por VAR" : "Revisión de VAR" };
  return { icon: "•", label: "Incidencia" };
}
