import type { Language } from "./i18n";

export type Texto = string | Record<Language, string>;
export type Genero = "hombres" | "mujeres";
export type Categoria = "major" | "p1" | "p2" | "finals" | "mundial";
export type Jugador = { puesto: number; nombre: string; pais: string; puntos: number; anterior?: number };
export type Final = { campeones: string[]; rivales: string[]; marcador: string };
export type Selecciones = { campeon: string; rival: string; marcador: string };
export type Torneo = {
  id: string; nombre: Texto; categoria: Categoria; inicio: string; fin: string; ciudad?: Texto; pais: string; sede?: string;
  final?: Record<Genero, Final>; selecciones?: Record<Genero, Selecciones>; sin_resultado?: boolean;
};
export type Estado = "proximo" | "en-juego" | "terminado";
type Fuente = { medio: string; url: string };
export type DatosPadel = {
  ranking: { fecha: string; oficial: string; fuentes: Fuente[] } & Record<Genero, Jugador[]>;
  calendario: { revisado: string; oficial: string; fuentes: Fuente[] };
  resultados: { fuentes: Fuente[] };
  torneos: Torneo[];
  mundial: { fuentes: Fuente[]; ediciones: { anio: number; hombres: string | null; mujeres: string | null }[] };
};

/** Puntos del ranking FIP para cada campeón, por categoría (2026). */
export const PUNTOS: Partial<Record<Categoria, number>> = { major: 2000, finals: 1500, p1: 1000, p2: 600 };

export const enIdioma = (t: Texto | undefined, l: Language) => t === undefined ? "" : typeof t === "string" ? t : t[l];
export const temporada = (t: Torneo) => Number(t.inicio.slice(0, 4));
/** Fechas de calendario, sin hora: el último día todavía está en juego. */
export const estado = (t: Pick<Torneo, "inicio" | "fin">, hoy: string): Estado => t.fin < hoy ? "terminado" : t.inicio > hoy ? "proximo" : "en-juego";
export const diasHasta = (fecha: string, hoy: string) => Math.round((Date.parse(fecha) - Date.parse(hoy)) / 86400000);

/** El torneo en juego o, si no hay, el que sigue. */
export const siguiente = (torneos: readonly Torneo[], hoy: string) => torneos.find(t => estado(t, hoy) !== "terminado");
export const ultimoConFinal = (torneos: readonly Torneo[], hoy: string) =>
  torneos.filter(t => t.final && estado(t, hoy) === "terminado").sort((a, b) => a.fin.localeCompare(b.fin)).at(-1);

/** Títulos por pareja en una temporada, contados desde las finales cargadas. */
export function titulos(torneos: readonly Torneo[], anio: number, genero: Genero) {
  const cuenta = new Map<string, { pareja: string[]; total: number; majors: number }>();
  for (const t of torneos) {
    const pareja = t.final?.[genero].campeones;
    if (!pareja || temporada(t) !== anio) continue;
    const clave = [...pareja].sort().join("/"), fila = cuenta.get(clave) || { pareja, total: 0, majors: 0 };
    fila.total++; if (t.categoria === "major") fila.majors++;
    cuenta.set(clave, fila);
  }
  return [...cuenta.values()].sort((a, b) => b.total - a.total || b.majors - a.majors || a.pareja[0].localeCompare(b.pareja[0]));
}
export function mundiales(datos: DatosPadel, genero: Genero) {
  const cuenta = new Map<string, number>();
  for (const e of datos.mundial.ediciones) if (e[genero]) cuenta.set(e[genero]!, (cuenta.get(e[genero]!) || 0) + 1);
  return [...cuenta].map(([pais, total]) => ({ pais, total })).sort((a, b) => b.total - a.total);
}
/** «Arturo Coello» → «Coello»; conserva los apellidos compuestos cargados como tales. */
export const apellido = (nombre: string) => nombre.replace(/^\S+\s/, "");
