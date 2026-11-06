export const NATIONS_FEATURED_KICKOFF = "2026-11-06T20:10:00Z";

export function showNationsHomeSpotlight(now: number): boolean {
  const kickoff = Date.parse(NATIONS_FEATURED_KICKOFF);
  return now >= kickoff - 30 * 60_000 && now < kickoff + 24 * 60 * 60_000;
}
