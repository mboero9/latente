/**
 * Shared lifecycle for time-bounded home spotlights (F1, MotoGP, and future
 * events). The UI reconciles schedule and verified provider data on each
 * refresh; a GitHub job/deploy is never needed to end an event.
 */
export type ActivitySession = {
  kind?: string | null;
  start_at?: string | null;
  end_at?: string | null;
  status?: string | null;
};
export type ActivityPhase = "unknown" | "upcoming" | "active" | "finished";

export function activityPhase(
  session: ActivitySession | null | undefined,
  now: number,
  providerFinished = false,
): ActivityPhase {
  if (!session || !Number.isFinite(now)) return "unknown";
  const starts = session.start_at ? Date.parse(session.start_at) : NaN;
  const ends = session.end_at ? Date.parse(session.end_at) : NaN;
  if (!Number.isFinite(starts) || !Number.isFinite(ends) || ends <= starts) {
    return "unknown";
  }
  if (providerFinished || session.status === "finished_window") return "finished";
  if (now < starts) return "upcoming";
  return now < ends ? "active" : "finished";
}

/** A cached "LIVE" provider row must not be promoted indefinitely. */
export function freshActivitySnapshot(
  updatedAt: string | null | undefined,
  now: number,
  maxAgeMs = 10 * 60 * 1000,
): boolean {
  const updated = updatedAt ? Date.parse(updatedAt) : NaN;
  return Number.isFinite(updated) && Number.isFinite(now) &&
    updated <= now + 60_000 && now - updated <= maxAgeMs;
}
