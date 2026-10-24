/** Shared career-goal totals for historical rankings AND legend cards.
 * Only competitive senior club + senior national-team goals count.
 * An individual verified fixture is applied once after its dated baseline;
 * seasonal API totals are never added to career totals (they overlap).
 */
import { useApi } from "./api";
import historicalEvents from "./historical-verified-events.json";

export type ActiveLegendId = "messi" | "cristiano";
export type CareerTotal = {
  goals: number;
  asOf: string;
  source: string;
  disputedNote?: string;
  disputedSource?: string;
};
type VerifiedEvent = {
  event_id: string;
  player: string;
  date: string;
  goals: number;
  verified_total: number;
  official_source: string;
  disputed_note?: string;
  disputed_with?: string;
};
type MessiCareerReport = {career_best_known: number | null};
const BASELINES: Record<ActiveLegendId, CareerTotal & { name: string; isoDate: string }> = {
  messi: {
    name: "Lionel Messi", goals: 936, isoDate: "2026-10-17", asOf: "17/10/2026",
    source: "https://as.com/us/futbol/lionel-messi-firma-un-doblete-y-guia-la-victoria-del-inter-miami-ante-atlanta-united-f202610-n/",
  },
  cristiano: {
    name: "Cristiano Ronaldo", goals: 981, isoDate: "2026-10-12", asOf: "12/10/2026",
    source: "https://messivsronaldo17.com/",
  },
};

export function resolveCareerTotals(messiReport?: MessiCareerReport | null): Record<ActiveLegendId, CareerTotal> {
  const result = {} as Record<ActiveLegendId, CareerTotal>;
  for (const id of ["messi", "cristiano"] as const) {
    const baseline = BASELINES[id];
    let goals = baseline.goals;
    let asOf = baseline.asOf;
    let source = baseline.source;
    let disputedNote: string | undefined;
    let disputedSource: string | undefined;
    const seen = new Set<string>();
    const updates = (historicalEvents.events as VerifiedEvent[])
      .filter(e => e.player === baseline.name && e.date > baseline.isoDate)
      .sort((a, b) => a.date.localeCompare(b.date) || a.event_id.localeCompare(b.event_id));
    for (const event of updates) {
      if (seen.has(event.event_id)) continue;
      seen.add(event.event_id);
      if (!Number.isInteger(event.goals) || event.goals < 1 || event.goals > 5
          || !event.official_source.startsWith("https://")
          || event.verified_total !== goals + event.goals) continue;
      goals = event.verified_total;
      asOf = event.date.split("-").reverse().join("/");
      source = event.official_source;
      disputedNote = event.disputed_note;
      disputedSource = event.disputed_with;
    }
    result[id] = { goals, asOf, source, disputedNote, disputedSource };
  }
  // The API supplies goals verified AFTER the 17/10 Messi baseline. This
  // number already includes the baseline, so take max, NEVER sum again.
  if (messiReport?.career_best_known != null
      && Number.isInteger(messiReport.career_best_known)
      && messiReport.career_best_known > result.messi.goals) {
    result.messi = {
      goals: messiReport.career_best_known,
      asOf: "MLS 2026 · fecha del último evento no informada",
      source: "/api/players/messi/goals?season=2026",
    };
  }
  return result;
}

/** Refreshes the cached Latente API every minute, not the sports provider. */
export function useCareerTotals(): Record<ActiveLegendId, CareerTotal> {
  const {result} = useApi<MessiCareerReport>("/api/players/messi/goals?season=2026", 60000);
  return resolveCareerTotals(result?.data);
}
