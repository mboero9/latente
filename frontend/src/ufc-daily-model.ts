export const UFC_QATAR_FEATURE = {
  fightId: "401927850", eventId: "600061665",
  startsAt: "2026-11-21T03:00:00Z", expiresAt: "2026-11-22T03:00:00Z",
  prelimsAt: "2026-11-21T15:00:00Z", mainCardAt: "2026-11-21T18:00:00Z",
  source: "https://us.ufcespanol.com/event/ufc-fight-night-november-21-2026",
  watch: "https://www.paramountplus.com/ar/",
} as const;

export type FeaturedFightStatus = {
  id:string; state:string; completed:boolean; updated_at?:string;
};

export function showUfcDaily(now:number, status?:FeaturedFightStatus|null) {
  if (!Number.isFinite(now) || now<Date.parse(UFC_QATAR_FEATURE.startsAt) ||
      now>=Date.parse(UFC_QATAR_FEATURE.expiresAt)) return false;
  return status?.id!==UFC_QATAR_FEATURE.fightId ||
    !(status.completed || ["post","cancelled","canceled","finished"].includes(status.state));
}

export function ufcDailyIsLive(now:number, status?:FeaturedFightStatus|null) {
  const updated=Date.parse(status?.updated_at||"");
  return showUfcDaily(now,status) && status?.id===UFC_QATAR_FEATURE.fightId &&
    status.state==="in" && Number.isFinite(updated) && updated<=now+60_000 && now-updated<90_000;
}
