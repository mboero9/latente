// El día pertenece a la edición de Buenos Aires, incluso si el JSON usa UTC.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

export const DESDE = "2026-12-31";
export const MAXIMO = 4;
export const FORMATOS = ["accion-retrato", "panoramica", "secuencia", "duelo", "detalle", "mosaico"];
const fecha = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" });
export const diaART = instante => fecha.format(new Date(instante));
const clave = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const id = r => r.idioma + "/" + r.slug;
const igual = (a, b) => id(a) === id(b) && a.hecho === b.hecho && a.formato === b.formato;

// Una reserva en trámite y su nota integrada ocupan la misma posición.
export function unir(publicadas, reservas) {
  const filas = [];
  for (const r of [...publicadas, ...reservas]) {
    if (!r || !["es", "en", "pt"].includes(r.idioma) ||
        ![r.slug, r.hecho].every(x => typeof x === "string" && clave.test(x) && x.length <= 120) ||
        !FORMATOS.includes(r.formato) || !Number.isInteger(r.turno) || r.turno < 1 || r.turno > MAXIMO)
      throw Error("Reserva inválida");
    if (filas.some(f => igual(f, r) && f.turno === r.turno)) continue;
    if (filas.some(f => id(f) === id(r) || f.hecho === r.hecho)) throw Error("Nota o hecho duplicado");
    if (filas.some(f => f.turno === r.turno)) throw Error("Turno ocupado");
    if (filas.some(f => f.formato === r.formato)) throw Error("Variá la composición de la portada");
    filas.push(r);
  }
  return filas.sort((a, b) => a.turno - b.turno);
}

export function reservar(publicadas, reservas, pedido) {
  const filas = unir(publicadas, reservas);
  const anterior = filas.find(r => id(r) === id(pedido));
  if (anterior && igual(anterior, pedido)) return anterior;
  if (filas.length >= MAXIMO) throw Error("Cupo diario agotado (4/4)");
  const turno = [1, 2, 3, 4].find(n => !filas.some(f => f.turno === n));
  const registro = { ...pedido, turno };
  unir(filas, [registro]);
  return registro;
}

export function comprobarDia(notas, registros) {
  if (notas.length > MAXIMO) throw Error("Máximo cuatro notas nuevas por día ART");
  const filas = unir(registros, []);
  const urls = new Set(notas.map(id));
  if (urls.size !== notas.length || filas.length !== registros.length ||
      filas.length !== urls.size || filas.some(f => !urls.has(id(f))))
    throw Error("Cada nota requiere su propio turno, sin reservas huérfanas");
}

// La compilación, incluida la de Railway, funciona sin Git ni credenciales.
export function validarCupo(notas, raiz) {
  const dir = join(raiz, "content/cupos");
  const dias = new Map();
  const portadas = new Map();
  for (const n of notas) {
    const dia = diaART(n.publicado);
    if (dia < DESDE) continue;
    if (!dias.has(dia)) dias.set(dia, []);
    dias.get(dia).push(n);
    const jpg = readFileSync(join(raiz, "public/images/notas", id(n) + ".jpg"));
    const huella = createHash("sha256").update(jpg).digest("hex");
    if (portadas.has(huella)) throw Error("Portada repetida: " + id(n) + " y " + portadas.get(huella));
    portadas.set(huella, id(n));
  }
  // Edición extraordinaria autorizada en bloque. El manifiesto cerrado evita
  // que otra nota o fecha use la excepción. Las cuatro plazas siguen intactas.
  const especial = join(raiz, "content/especiales/2027-01-02.json");
  if (existsSync(especial)) {
    const datos = readFileSync(especial, "utf8").replaceAll("\r\n", "\n");
    if (createHash("sha256").update(datos).digest("hex") !==
        "6afb526cb69ae64aefae6369e7d0fa9f6b209d3fbcd7e82c40298a72db2f19a9")
      throw Error("Manifiesto extraordinario modificado");
    const permitidas = new Set(JSON.parse(datos).map(id));
    const dia = "2027-01-02";
    const grupo = dias.get(dia) ?? [];
    const edicion = grupo.filter(n => permitidas.has(id(n)));
    if (edicion.length !== 15 || new Set(edicion.map(id)).size !== 15 ||
        new Set(edicion.map(n => n.publicado)).size !== 1)
      throw Error("La edición extraordinaria requiere las 15 notas juntas");
    dias.set(dia, grupo.filter(n => !permitidas.has(id(n))));
  }
  const archivos = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith(".json")) : [];
  for (const archivo of archivos) {
    const dia = archivo.slice(0, -5);
    if (!dias.has(dia)) throw Error("Cupo sin notas: " + archivo);
  }
  for (const [dia, grupo] of dias) {
    try {
      const registros = JSON.parse(readFileSync(join(dir, dia + ".json"), "utf8"));
      if (!Array.isArray(registros)) throw Error("Registro diario inválido");
      comprobarDia(grupo, registros);
    } catch (e) { throw Error(dia + " ART: " + e.message); }
  }
}
