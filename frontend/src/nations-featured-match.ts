export const NATIONS_FEATURED_KICKOFF = "2026-11-06T20:10:00Z";

/** Display home rugby cards only while the provider reports an active fixture.
 * The four-hour cap prevents a stale provider status keeping a card on Home. */
export function isNationsLiveMatch(
  match: { status: string; kickoff: string },
  now = Date.now(),
): boolean {
  const kickoff = Date.parse(match.kickoff);
  return (match.status === "live" || match.status === "half-time")
    && Number.isFinite(kickoff)
    && now >= kickoff - 5 * 60_000
    && now < kickoff + 4 * 60 * 60_000;
}
