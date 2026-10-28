import historicalEvents from "./historical-verified-events.json";
import {verifiedCareerGoals} from "./career-goals";

/**
 * The historical ranking and legends comparison must use only dated,
 * individually verified senior competitive match events from the same ledger.
 * An API season snapshot or unproven career_best_known number cannot override it.
 */
export function useCareerGoals() {
  return verifiedCareerGoals(historicalEvents.events);
}
