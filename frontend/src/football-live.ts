import type { Match } from "./types";

const LIVE_SNAPSHOT_MAX_AGE_MS = 10 * 60_000;

export function liveSnapshotExpiresAt(match: Match): number {
  return Date.parse(match.updated_at) + LIVE_SNAPSHOT_MAX_AGE_MS;
}

// The matchday and focus requests are cached separately and may arrive in
// either order. Keep terminal states and newer scores when merging snapshots.
export function newestFootballFixtures(snapshots: Match[]): Match[] {
  const newest = new Map<number, Match>();
  for (const match of snapshots) {
    const previous = newest.get(match.id);
    const previousTime = previous ? Date.parse(previous.updated_at) : -Infinity;
    const updatedAt = Date.parse(match.updated_at);
    if (!previous || updatedAt >= previousTime || !Number.isFinite(previousTime)) {
      newest.set(match.id, match);
    }
  }
  return [...newest.values()];
}
