import type { Match } from "./types";

/** Continental club cups covered by the verified football recap pipeline. */
export const HIGHLIGHT_CUP_IDS = new Set([2, 3, 848, 13, 11, 16]);
const FINISHED = new Set(["FT", "AET", "PEN"]);

export function fixtureHighlightsHref(
  match: Pick<Match, "id" | "league_id" | "status">,
): string | null {
  if (!Number.isSafeInteger(match.id) || match.id <= 0 ||
      !HIGHLIGHT_CUP_IDS.has(match.league_id) || !FINISHED.has(match.status)) {
    return null;
  }
  return `#/match/${match.id}/highlights`;
}
