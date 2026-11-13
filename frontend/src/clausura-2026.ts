export const CLAUSURA_PLAYOFFS = "#/bracket/128/clausura";
export const CLAUSURA_SCHEDULE = "https://www.ligaprofesional.ar/notas/primera/2026/11/11/agenda-de-los-octavos-de-final-2/";

type Team = readonly [id: number, name: string];
type OfficialFixture = {
  home: Team;
  away: Team;
  kickoff: string;
};

// Slot numbers follow article 14.2 of the LPF regulations. The zone positions
// for River and Lanús are confirmed by the published bracket and final tables.
export const CLAUSURA_ROUND_OF_16: Readonly<Record<string, OfficialFixture>> = {
  O1: { home: [478, "Instituto"], away: [445, "Huracán"], kickoff: "2026-11-22T22:00:00-03:00" },
  O2: { home: [437, "Rosario Central"], away: [1066, "Gimnasia de Mendoza"], kickoff: "2026-11-22T16:00:00-03:00" },
  O3: { home: [451, "Boca Juniors"], away: [473, "Independiente Rivadavia"], kickoff: "2026-11-25T21:00:00-03:00" },
  O4: { home: [458, "Argentinos Juniors"], away: [453, "Independiente"], kickoff: "2026-11-21T17:00:00-03:00" },
  O5: { home: [438, "Vélez"], away: [440, "Belgrano"], kickoff: "2026-11-20T20:00:00-03:00" },
  O6: { home: [434, "Gimnasia La Plata"], away: [457, "Newell’s"], kickoff: "2026-11-23T17:00:00-03:00" },
  O7: { home: [442, "Defensa y Justicia"], away: [2432, "Barracas Central"], kickoff: "2026-11-21T15:00:00-03:00" },
  O8: { home: [435, "River Plate"], away: [446, "Lanús"], kickoff: "2026-11-22T19:00:00-03:00" },
};
