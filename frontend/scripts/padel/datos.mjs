// Datos de la sección Pádel: lectura, validación y lista de lo que hay que actualizar.
//   node scripts/padel/datos.mjs --revisar      valida content/padel/datos.json (corre también en npm run build)
//   node scripts/padel/datos.mjs --pendientes   dice qué falta: resultados, ranking o calendario. No usa la red.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ARCHIVO = fileURLToPath(new URL("../../content/padel/datos.json", import.meta.url));
export const CATEGORIAS = ["major", "p1", "p2", "finals", "mundial"];
const FECHA = /^20\d\d-\d\d-\d\d$/, PAIS = /^[A-Z]{2}$/, SET = /^\d{1,2}-\d{1,2}$/;
const DIA = 86400e3, dias = (desde, hasta) => Math.round((Date.parse(hasta) - Date.parse(desde)) / DIA);
const texto = (v) => typeof v === "string" ? v.length > 1 : ["es", "en", "pt"].every((l) => v?.[l]?.length > 1);
const fecha = (v) => FECHA.test(v || "") && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v;

/** Cada set tiene que ser posible (6-0 a 6-4, 7-5 o 7-6) y el campeón gana dos. */
export function marcadorValido(marcador) {
  const sets = String(marcador).split(" ");
  if (sets.length < 2 || sets.length > 3 || !sets.every((s) => SET.test(s))) return false;
  const ganados = sets.map((s) => {
    const [a, b] = s.split("-").map(Number), [mayor, menor] = [Math.max(a, b), Math.min(a, b)];
    return (mayor === 6 && menor <= 4) || (mayor === 7 && (menor === 5 || menor === 6)) ? a > b : null;
  });
  return !ganados.includes(null) && ganados.filter(Boolean).length === 2 && ganados.at(-1) === true;
}

export function validarPadel(d) {
  const e = [], pedir = (ok, m) => { if (!ok) e.push(m); };
  const fuentes = (f, donde) => pedir(f?.length >= 2 && f.every((x) => x.medio && /^https:\/\//.test(x.url)) && new Set(f.map((x) => new URL(x.url).hostname)).size >= 2, `${donde}: dos fuentes distintas o más, con medio y url https`);
  pedir(fecha(d.ranking?.fecha), "ranking.fecha: AAAA-MM-DD"); fuentes(d.ranking?.fuentes, "ranking");
  for (const g of ["hombres", "mujeres"]) {
    const filas = d.ranking?.[g] || [];
    pedir(filas.length >= 20, `ranking.${g}: 20 puestos o más`);
    pedir(new Set(filas.map((f) => f.nombre)).size === filas.length, `ranking.${g}: hay un nombre repetido`);
    filas.forEach((f, i) => {
      const previa = filas[i - 1], esperado = previa && previa.puntos === f.puntos ? previa.puesto : i + 1;
      pedir(f.nombre?.length > 3 && PAIS.test(f.pais || "") && Number.isInteger(f.puntos) && f.puntos > 0, `ranking.${g}: fila ${i + 1} incompleta`);
      pedir(f.puesto === esperado && (!previa || previa.puntos >= f.puntos), `ranking.${g}: ${f.nombre} tiene puesto ${f.puesto} y le corresponde ${esperado}, o los puntos no están en orden`);
      pedir(f.anterior === undefined || (Number.isInteger(f.anterior) && f.anterior > 0), `ranking.${g}: anterior de ${f.nombre}`);
    });
  }
  pedir(fecha(d.calendario?.revisado), "calendario.revisado: AAAA-MM-DD"); fuentes(d.calendario?.fuentes, "calendario"); fuentes(d.resultados?.fuentes, "resultados");
  const ids = new Set(); let anterior = "";
  for (const t of d.torneos || []) {
    const aca = `torneo ${t.id}`;
    pedir(/^[a-z0-9-]+-20\d\d$/.test(t.id || "") && !ids.has(t.id), `${aca}: id en minúsculas, terminado en el año y sin repetir`); ids.add(t.id);
    pedir(texto(t.nombre) && CATEGORIAS.includes(t.categoria) && PAIS.test(t.pais || ""), `${aca}: nombre, categoria (${CATEGORIAS.join(", ")}) y pais de dos letras`);
    pedir(t.ciudad === undefined || texto(t.ciudad), `${aca}: ciudad`);
    pedir(fecha(t.inicio) && fecha(t.fin) && dias(t.inicio, t.fin) >= 2 && dias(t.inicio, t.fin) <= 14 && t.id?.endsWith((t.inicio || "").slice(0, 4)), `${aca}: fechas`);
    pedir(t.inicio >= anterior, `${aca}: los torneos van por fecha de inicio`); anterior = t.inicio;
    if (t.final) for (const g of ["hombres", "mujeres"]) {
      const f = t.final[g];
      pedir(f?.campeones?.length === 2 && f?.rivales?.length === 2 && new Set([...f.campeones, ...f.rivales]).size === 4, `${aca}: final de ${g}, dos campeones y dos rivales`);
      pedir(marcadorValido(f?.marcador), `${aca}: marcador de ${g} imposible (${f?.marcador}); va desde el lado de los campeones, por ejemplo "6-4 3-6 7-5"`);
    }
    if (t.selecciones) for (const g of ["hombres", "mujeres"]) { const s = t.selecciones[g]; pedir(PAIS.test(s?.campeon || "") && PAIS.test(s?.rival || "") && s.campeon !== s.rival && /^2-[01]$/.test(s.marcador || ""), `${aca}: selecciones de ${g}`); }
  }
  pedir((d.torneos || []).filter((t) => t.categoria === "major").length >= 4, "torneos: faltan los Majors");
  fuentes(d.mundial?.fuentes, "mundial");
  const anios = (d.mundial?.ediciones || []).map((x) => x.anio);
  pedir(anios.length >= 18 && anios.every((a, i) => !i || a < anios[i - 1]), "mundial: ediciones de la más nueva a la más vieja");
  return e;
}

/** Lo que hay que actualizar hoy. Vacío: no hay nada que buscar. */
export function pendientes(d, hoy) {
  const p = [];
  for (const t of d.torneos) if (t.fin < hoy && !t.final && !t.selecciones && !t.sin_resultado) p.push({ tipo: "resultado", id: t.id, detalle: `${typeof t.nombre === "string" ? t.nombre : t.nombre.es} terminó el ${t.fin}: faltan campeones, finalistas y marcador` });
  const edad = dias(d.ranking.fecha, hoy);
  if (edad >= 7) p.push({ tipo: "ranking", detalle: `el ranking es del ${d.ranking.fecha} (${edad} días); la FIP publica uno nuevo los lunes` });
  const revision = dias(d.calendario.revisado, hoy);
  if (revision >= 14) p.push({ tipo: "calendario", detalle: `el calendario se revisó por última vez el ${d.calendario.revisado}: buscar torneos nuevos, cambios de fecha y sedes` });
  const proximo = String(Number(hoy.slice(0, 4)) + 1);
  if (hoy.slice(5) >= "12-15" && !d.torneos.some((t) => t.inicio.startsWith(proximo))) p.push({ tipo: "calendario", detalle: `falta cargar la temporada ${proximo}` });
  return p;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = JSON.parse(readFileSync(ARCHIVO, "utf8")), errores = validarPadel(d);
  if (errores.length) { console.error("Pádel: hay datos para corregir\n- " + errores.join("\n- ")); process.exit(1); }
  if (process.argv.includes("--pendientes")) {
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }), p = pendientes(d, hoy);
    console.log(p.length ? p.map((x) => `[${x.tipo}] ${x.id ? x.id + ": " : ""}${x.detalle}`).join("\n") : "Pádel al día: no hay nada para actualizar.");
  } else console.log(`Pádel: ${d.torneos.length} torneos y ${d.ranking.hombres.length + d.ranking.mujeres.length} jugadores, sin errores.`);
}
