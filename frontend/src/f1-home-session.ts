import { activityPhase, freshActivitySnapshot, type ActivitySession } from "./activity-lifecycle.ts";

type HomeTiming = {
  active?: boolean;
  session?: string;
  state?: string;
  updated_at?: string;
  refresh_seconds?: number;
  race_finished?: boolean;
  drivers?: unknown[];
  weekend?: { session: ActivitySession } | null;
};

export function f1SessionKind(name = ""): "practice" | "qualifying" | "race" | null {
  if (/practice|práctica|treino|entrenamiento/i.test(name)) return "practice";
  if (/quali|clasific|classific|shootout/i.test(name)) return "qualifying";
  if (/race|carrera|corrida|grand prix|sprint/i.test(name)) return "race";
  return null;
}

/** Home is promoted only while a fresh provider snapshot confirms a session.
 * An upcoming GP schedule can accompany live practice or qualifying. */
export function activeF1HomeSession(data: HomeTiming | null | undefined, now: number) {
  const kind = f1SessionKind(data?.session);
  const freshness = Math.min(360_000, Math.max(90_000, (data?.refresh_seconds || 60) * 1000 + 30_000));
  if (!kind || !data?.active || !data.drivers?.length ||
      !freshActivitySnapshot(data.updated_at, now, freshness) ||
      /^(finished|completed|ended|cancelled|canceled|post)$/i.test(data.state || "") ||
      (kind === "race" && data.race_finished)) return null;
  const scheduled = data.weekend?.session;
  // Apply a matching schedule's closing time even if an old LIVE is cached.
  // Ignore race-only calendars while another session is taking place.
  if (scheduled?.kind === kind && scheduled.start_at && scheduled.end_at &&
      Date.parse(scheduled.start_at) <= now &&
      activityPhase(scheduled, now) !== "active") return null;
  return kind;
}
