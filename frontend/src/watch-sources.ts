/** Editorial directory, checked against the linked sites on 2026-10-19.
 * These are independent guides/apps, not rights holders or confirmed streams.
 * Review URLs, markets and features periodically; never invent mirror domains.
 * Luna Soccer is the Android listing by Polidevm. Other similarly named apps
 * have different publishers. Its listing describes scores, not video streaming.
 */
export const WATCH_SOURCES_CHECKED_AT = "2026-10-19";
export type SourceRegion = "americas" | "europe" | "international";
export type SourceRegionFilter = "selected" | "all" | SourceRegion;
type Sport = "football" | "basketball" | "nfl" | "nhl" | "mlb" | "f1" | "rugby" | "cricket" | "afl" | "tennis" | "golf";
export type IndependentWatchSource = {
  id: string; name: string; url: string; kind: "schedule" | "scores";
  region: SourceRegion; countries: string[]; market: string;
  sports: Sport[]; description: string;
};
const football: Sport[] = ["football"];
export const INDEPENDENT_WATCH_SOURCES: IndependentWatchSource[] = [
  {
    id: "luna-soccer", name: "Luna Soccer", kind: "scores",
    url: "https://play.google.com/store/apps/details?id=com.lunasoccer.score",
    region: "international", countries: [], market: "Internacional · Android",
    sports: football,
    description: "App de Polidevm con resultados, calendario y estadísticas de fútbol. No se confirmó que ofrezca transmisiones de video. Disponibilidad según la tienda de tu país.",
  },
  {
    id: "futbol-argentina", name: "Fútbol en vivo Argentina", kind: "schedule",
    url: "https://www.futbolenvivoargentina.com/",
    region: "americas", countries: ["AR"], market: "Argentina · América",
    sports: football, description: "Agenda de fútbol televisado con horarios y canales para Argentina. Consultá el partido y el operador indicado.",
  },
  {
    id: "futebol-brasil", name: "Jogos de hoje na TV", kind: "schedule",
    url: "https://www.jogosdehojenatv.com.br/",
    region: "americas", countries: ["BR"], market: "Brasil · América",
    sports: football, description: "Guía en portugués para consultar dónde pasan los partidos de fútbol en Brasil.",
  },
  {
    id: "livesports-us", name: "LiveSportsOnTV", kind: "schedule",
    url: "https://www.livesportsontv.com/",
    region: "americas", countries: ["US"], market: "Estados Unidos · América",
    sports: ["football", "basketball", "nfl", "nhl", "mlb", "f1", "tennis", "golf"],
    description: "Agenda de deportes por TV y streaming para Estados Unidos. Es una guía de canales; no transmite los partidos.",
  },
  {
    id: "futbol-espana", name: "Fútbol en la TV", kind: "schedule",
    url: "https://www.futbolenlatv.es/",
    region: "europe", countries: ["ES"], market: "España · Europa",
    sports: football, description: "Programación de fútbol con horarios y canales de televisión para España.",
  },
  {
    id: "wheresthematch", name: "WherestheMatch", kind: "schedule",
    url: "https://www.wheresthematch.com/",
    region: "europe", countries: ["GB"], market: "Reino Unido · Europa",
    sports: ["football", "basketball", "nfl", "nhl", "mlb", "f1", "rugby", "cricket", "afl", "tennis", "golf"],
    description: "Agenda británica de fútbol, rugby, cricket, F1, tenis y otros deportes. Muestra horarios y canales del Reino Unido.",
  },
  {
    id: "fussballgucken", name: "Fussballgucken", kind: "schedule",
    url: "https://fussballgucken.info/",
    region: "europe", countries: ["DE"], market: "Alemania · Europa",
    sports: football, description: "Guía en alemán de canales, plataformas y horarios de fútbol. La disponibilidad corresponde al mercado indicado por la agenda.",
  },
  {
    id: "live-soccer-tv", name: "Live Soccer TV", kind: "schedule",
    url: "https://www.livesoccertv.com/",
    region: "international", countries: [], market: "Internacional · Fútbol",
    sports: football, description: "Directorio internacional de horarios y canales de fútbol. Elegí tu país en el sitio para consultar la programación local.",
  },
  {
    id: "wheresports", name: "WhereSports", kind: "schedule",
    url: "https://www.wheresports.com/",
    region: "international", countries: [], market: "América, Europa, Australia y otros países",
    sports: ["football", "basketball", "nfl", "nhl", "mlb", "f1", "tennis", "golf"],
    description: "Directorio independiente de canales y plataformas deportivas por país. Incluye mercados de América, Europa y Australia; confirmá el territorio de cada evento.",
  },
];
const footballCategories = new Set([
  "argentina", "libertadores", "champions", "laliga", "mls", "copa-america", "mundial",
  "sudamericana", "europa-league", "premier-league", "serie-a", "bundesliga", "ligue1", "libertadores-fem", "football",
]);
function sportForCategory(category: string): string {
  if (footballCategories.has(category)) return "football";
  if (["nba", "wnba", "basquet", "basketball"].includes(category)) return "basketball";
  if (["rugby-cups", "rugby-clubs"].includes(category)) return "rugby";
  if (category === "f1-support") return "motorsport-support";
  return category;
}
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function selectIndependentSources(sources: IndependentWatchSource[], filters: {
  country: string; category: string; region?: SourceRegionFilter; query?: string;
}): IndependentWatchSource[] {
  const { country, category, region = "selected", query = "" } = filters;
  const sport = sportForCategory(category);
  const search = normalize(query.trim());
  return sources.filter(source => {
    if (!source.sports.some(item => item === sport)) return false;
    if (region === "selected" && source.region !== "international" && !source.countries.includes(country)) return false;
    if (region !== "selected" && region !== "all" && source.region !== region) return false;
    return !search || normalize(`${source.name} ${source.market} ${source.description}`).includes(search);
  });
}
