/** Official São Paulo GP 2026 schedule (UTC; Argentina UTC-3). */
const QUALY_HOME_START=Date.parse("2026-11-07T14:30:00Z");
const QUALY_START="2026-11-07T18:00:00Z"; // 15:00 ARG
const RACE_HOME_START=Date.parse("2026-11-08T03:00:00Z");
const RACE_START="2026-11-08T17:00:00Z"; // 14:00 ARG
const RACE_END=Date.parse("2026-11-08T19:00:00Z"); // planned 16:00 ARG
const SOURCE="https://www.formula1.com/en/racing/2026/brazil";
export function saoPauloMobileSession(now:number,raceFinished=false) {
  if (!Number.isFinite(now)) return null;
  if (now>=QUALY_HOME_START && now<RACE_HOME_START)
    return {kind:"qualifying" as const,event:"GP de São Paulo",start_at:QUALY_START,source:SOURCE};
  if (now>=RACE_HOME_START && now<RACE_END && !raceFinished)
    return {kind:"race" as const,event:"GP de São Paulo",start_at:RACE_START,source:SOURCE};
  return null;
}
