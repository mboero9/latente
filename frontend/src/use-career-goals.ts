import {useApi} from "./api";
import historicalEvents from "./historical-verified-events.json";
import {verifiedCareerGoals,withImportedMessiGoals} from "./career-goals";

/** Both views refresh the same imported Messi data and verified career ledger. */
export function useCareerGoals() {
  const {result}=useApi<{career_best_known:number|null}>(
    "/api/players/messi/goals?season=2026",60000);
  return withImportedMessiGoals(verifiedCareerGoals(historicalEvents.events),
    result?.data?.career_best_known);
}
