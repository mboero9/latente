export const OPEN = Date.parse("2026-12-11T20:00:00Z");
export const RING_WALK_ESTIMATE = Date.parse("2026-12-12T01:30:00Z");
export const CLOSE = Date.parse("2026-12-12T06:00:00Z");

export type Round = {
  number: number;
  joshua: number | null;
  fury: number | null;
  source: "cbs" | "mma";
};
export type Coverage = {
  state: "waiting" | "on_air" | "reported" | "final" | "expired" | "unavailable";
  rounds: Round[];
  result?: { winner: "Joshua" | "Fury" | "draw"; method: string | null } | null;
  result_source?: "cbs" | "mma" | "netflix" | null;
  checked_at: string;
  scorecard_available: boolean;
};

export function showFight(now: number) {
  return now >= OPEN && now < CLOSE;
}

export function fightView(now: number, data?: Coverage, failed = false) {
  const age = now - Date.parse(data?.checked_at || "");
  const delayed = failed || data?.state === "unavailable" ||
    Boolean(data && !(age >= -60_000 && age < 120_000));
  const rounds = Array.from({length: 12}, (_, i) => data?.rounds.find(r => r.number === i + 1));
  const latest = rounds.reduce((n, r) => r?.number ?? n, 0);
  const scored = rounds.filter((r): r is Round => r?.joshua != null && r.fury != null);
  const sum = (boxer: "joshua" | "fury") => scored.length && scored.length === latest
    ? scored.reduce((total, r) => total + (r[boxer] ?? 0), 0) : null;
  const final = data?.state === "final" ? data.result : null;
  return {rounds, latest, delayed, final, onAir: !delayed && data?.state === "on_air",
    totals: {joshua: sum("joshua"), fury: sum("fury")}};
}
