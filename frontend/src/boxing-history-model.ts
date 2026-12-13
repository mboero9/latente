export type BoxingCategory = "men" | "women";
export type BoxingBody = "AMB" | "CMB" | "FIB" | "OMB";
export type BoxingDivision = {
  id: string;
  label: string;
  pounds: number | null;
};
export type BoxingChampion = {
  division: string;
  category: BoxingCategory;
  body: BoxingBody;
  name: string | null;
  status: "champion" | "vacant";
  title: string;
  source: string;
  asOf: string;
};
export type BoxingHistoric = {
  name: string;
  country: string;
  division: string;
  category: BoxingCategory;
  firstTitle: number;
  recognition: string;
  source: string;
};

export const BOXING_BODIES: readonly BoxingBody[] = ["AMB", "CMB", "FIB", "OMB"];
// Limits for the traditional men's divisions. Female limits can differ by body;
// the UI therefore only displays these limits when the male category is selected.
export const BOXING_DIVISIONS: readonly BoxingDivision[] = [
  { id: "heavyweight", label: "Pesado", pounds: null },
  { id: "bridgerweight", label: "Bridger", pounds: 224 },
  { id: "cruiserweight", label: "Crucero", pounds: 200 },
  { id: "light-heavyweight", label: "Semipesado", pounds: 175 },
  { id: "super-middleweight", label: "Supermediano", pounds: 168 },
  { id: "middleweight", label: "Mediano", pounds: 160 },
  { id: "super-welterweight", label: "Superwélter", pounds: 154 },
  { id: "welterweight", label: "Wélter", pounds: 147 },
  { id: "super-lightweight", label: "Superligero", pounds: 140 },
  { id: "lightweight", label: "Ligero", pounds: 135 },
  { id: "super-featherweight", label: "Superpluma", pounds: 130 },
  { id: "featherweight", label: "Pluma", pounds: 126 },
  { id: "super-bantamweight", label: "Supergallo", pounds: 122 },
  { id: "bantamweight", label: "Gallo", pounds: 118 },
  { id: "super-flyweight", label: "Supermosca", pounds: 115 },
  { id: "flyweight", label: "Mosca", pounds: 112 },
  { id: "light-flyweight", label: "Minimosca", pounds: 108 },
  { id: "minimumweight", label: "Mínimo / paja", pounds: 105 },
  { id: "atomweight", label: "Átomo", pounds: 102 },
];

export function boxingDivisionLabel(id: string) {
  return BOXING_DIVISIONS.find(division => division.id === id)?.label ?? id;
}

export function boxingWeightLimit(division: BoxingDivision) {
  if (division.pounds === null) return "Sin límite máximo";
  return `${division.pounds} lb · ${(division.pounds * 0.45359237).toFixed(2).replace(".", ",")} kg`;
}

export function normalizeBoxingQuery(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function selectBoxingHistory(rows: readonly BoxingHistoric[], filters: {
  category: BoxingCategory; division: string; body: string; query: string; argentina: boolean;
}) {
  const query = normalizeBoxingQuery(filters.query);
  return rows.filter(row => row.category === filters.category
    && (!filters.division || row.division === filters.division)
    && (!filters.body || row.recognition.split(" / ").includes(filters.body))
    && (!filters.argentina || row.country === "Argentina")
    && (!query || normalizeBoxingQuery(`${row.name} ${row.country} ${boxingDivisionLabel(row.division)}`).includes(query)))
    .sort((a, b) => a.firstTitle - b.firstTitle || a.name.localeCompare(b.name, "es"));
}

export function boxingSnapshotNeedsReview(asOf: string, today = new Date().toISOString().slice(0, 10)) {
  const age = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${asOf}T00:00:00Z`)) / 86400000;
  return !Number.isFinite(age) || age < 0 || age > 7;
}
