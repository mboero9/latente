export type IndividualSport = "tennis" | "golf";
export type RankedPlayer = {
  id: string; rank: number; previous: number; name: string; country: string;
  photo?: string; profile: string; points: number; average?: number; events?: number;
};
export type TourEvent = {
  id: string; name: string; category: string; major: boolean;
  start: string; end: string; location: string; country: string;
  surface?: string; venue?: string; source: string;
};
export type IndividualSportData = {
  name: string; icon: string; circuit: string; season: number;
  rankingDate: string; checkedAt: string; rankingSource: string;
  rankingProvider: string; officialRanking: string; calendarSource: string;
  players: RankedPlayer[]; events: TourEvent[];
};
export type CalendarPhase = "all" | "upcoming" | "past";
export type EventStatus = "scheduled" | "in-progress" | "finished";
/** Compare date-only tournament boundaries, never UTC midnight timestamps.
 * An event ending today remains in progress until its local date has ended.
 * This is a calendar state, not a live score or a confirmed playing status.
 */
export function eventStatus(event: Pick<TourEvent,"start"|"end">, today: string): EventStatus {
  return event.end < today ? "finished" : event.start > today ? "scheduled" : "in-progress";
}
export function normalizedSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
}
export function selectEvents(events: readonly TourEvent[], options: {
  scope?: "all"|"major"|"tour"; phase?: CalendarPhase; query?: string; today: string;
}): TourEvent[] {
  const query = normalizedSearch(options.query || "");
  return events.filter(event => {
    if (options.scope === "major" && !event.major) return false;
    if (options.scope === "tour" && event.major) return false;
    const status = eventStatus(event, options.today);
    if (options.phase === "past" && status !== "finished") return false;
    if (options.phase === "upcoming" && status === "finished") return false;
    return !query || normalizedSearch([event.name,event.location,event.category,event.surface || ""].join(" ")).includes(query);
  }).sort((a,b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
}
export function selectPlayers(players: readonly RankedPlayer[], query: string, sort: "rank"|"name"): RankedPlayer[] {
  const term = normalizedSearch(query);
  return players.filter(player => normalizedSearch(player.name + " " + player.country).includes(term))
    .sort((a,b) => sort === "name" ? a.name.localeCompare(b.name,"es") : a.rank - b.rank);
}
export function rankingNeedsReview(rankingDate: string, today: string): boolean {
  return Date.parse(today + "T12:00:00Z") - Date.parse(rankingDate + "T12:00:00Z") > 7 * 86400000;
}
