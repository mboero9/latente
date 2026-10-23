import type { Match } from "./types";

/** Shootout tallies are separate from the 90/120-minute goals.
 * Only show provider-confirmed numeric tallies during or after penalties.
 */
export function verifiedShootout(
  match: Pick<Match, "status" | "score">,
): { home: number; away: number } | null {
  if (match.status !== "P" && match.status !== "PEN") return null;
  const score = match.score?.penalty;
  if (!score || !Number.isInteger(score.home) || !Number.isInteger(score.away)
      || (score.home as number) < 0 || (score.away as number) < 0) return null;
  return { home: score.home as number, away: score.away as number };
}
