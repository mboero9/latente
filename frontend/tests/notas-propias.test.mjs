import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { DEPORTES, IDIOMAS, IMAGENES, POR_PAGINA, leerNotas, rutaDeporte, urlNota, validar } from "../scripts/notas/modelo.mjs";
import { paginaNota, paginasListado, resumen } from "../scripts/notas/paginas.mjs";
import { ICONOS } from "../scripts/notas/iconos.mjs";
import { grafica } from "../scripts/notas/graficas.mjs";

const { notas, errores } = leerNotas();
const base = notas.find((n) => n.idioma === "es");
const con = (cambios) => validar({ ...structuredClone(base), ...cambios }, { imagenes: false });

test("todas las notas publicadas cumplen las reglas editoriales", () => {
  assert.deepEqual(errores, []);
  for (const l of Object.keys(IDIOMAS)) assert.ok(notas.some((n) => n.idioma === l), l);
});

test("cada idioma admite solo sus países", () => {
  assert.deepEqual(con({}), []);
  assert.match(con({ paises: ["US"] }).join(), /paises/);
  assert.match(con({ paises: ["BR"] }).join(), /paises/);
  assert.deepEqual(Object.keys(IDIOMAS.en.paises), ["US", "CA", "GB"]);
  assert.deepEqual(Object.keys(IDIOMAS.pt.paises), ["BR", "PT"]);
});

test("se rechazan notas sin firma, sin dos medios, sin gráfica o con citas largas", () => {
  assert.match(con({ autor: "Redacción" }).join(), /autor/);
  assert.match(con({ fuentes: [base.fuentes[0], { ...base.fuentes[0], titulo: "Otra" }] }).join(), /dos medios/);
  assert.match(con({ cuerpo: base.cuerpo.filter((b) => b.tipo !== "grafica") }).join(), /gráfica/);
  const cita = "“" + Array(20).fill("palabra").join(" ") + "”";
  assert.match(con({ cuerpo: [...base.cuerpo, { tipo: "p", texto: cita }] }).join(), /cita demasiado larga/);
  assert.match(con({ cuerpo: [...base.cuerpo, { tipo: "p", texto: "<b>hola</b>" }] }).join(), /HTML/);
  assert.match(con({ publicado: "2099-01-01T10:00:00-03:00" }).join(), /futura/);
});

test("la página de una nota lleva firma, fuentes, portada propia y dirección canónica", () => {
  for (const n of notas) {
    const html = paginaNota(n, notas);
    assert.match(html, /Martín Boero/);
    assert.ok(html.includes(`<link rel="canonical" href="https://latente.ar${urlNota(n)}"/>`));
    for (const f of n.fuentes) assert.ok(html.includes(f.url.replace(/&/g, "&amp;")), f.url);
    // La única imagen de cada nota es la portada dibujada por Latente (más las de otras notas y la marca).
    for (const [, src] of html.matchAll(/<img src="([^"]+)"/g)) assert.match(src, /^\/images\/(?:notas|brand)\//);
    assert.doesNotMatch(html, / style="/);
    assert.equal(html.match(/<h1>/g).length, 1);
  }
});

test("los listados filtran por deporte y se dividen en páginas sin perder notas", () => {
  const muchas = Array.from({ length: POR_PAGINA + 5 }, (_, i) => ({ ...base, slug: `${base.slug}-${i}` }));
  const [uno, dos, ...resto] = paginasListado("es", muchas);
  assert.equal(resto.length, 0);
  assert.equal(uno.ruta, "/noticias/"); assert.equal(dos.ruta, "/noticias/pagina/2/");
  assert.equal((uno.html + dos.html).match(/<article class="tarjeta/g).length, muchas.length);
  const f1 = paginasListado("es", notas, "f1")[0];
  assert.equal(f1.ruta, "/noticias/formula-1/");
  assert.equal(f1.html.match(/<article class="tarjeta/g).length, notas.filter((n) => n.idioma === "es" && n.deporte === "f1").length);
});

test("el resumen para la aplicación no mezcla idiomas ni enlaza a otros sitios", () => {
  for (const l of Object.keys(IDIOMAS)) for (const n of resumen(l, notas).notas) {
    assert.ok(n.url.startsWith(IDIOMAS[l].base)); assert.ok(n.imagen.startsWith(`/images/notas/${l}/`)); assert.equal(n.autor, "Martín Boero");
  }
});

test("los datos de una gráfica se escapan y cada deporte tiene ícono y dirección únicos", () => {
  const html = grafica({ clase: "barras", titulo: "<script>", datos: "x", filas: [{ nombre: "<img>", valor: 1, color: "red;}" }, { nombre: "b", valor: 2 }] }, "es");
  assert.doesNotMatch(html, /<script>|<img>|red;/);
  for (const l of Object.keys(IDIOMAS)) assert.equal(new Set(Object.keys(DEPORTES).map((d) => rutaDeporte(d, l))).size, Object.keys(DEPORTES).length);
  for (const [icono] of Object.values(DEPORTES)) assert.ok(ICONOS[icono], icono);
});

test("sin carpeta de notas el listado queda vacío y fuera de buscadores", () => {
  const vacia = leerNotas({ carpeta: mkdtempSync("/tmp/notas-") });
  assert.deepEqual(vacia.notas, []);
  const [p] = paginasListado("pt", []);
  assert.equal(p.indexar, false); assert.match(p.html, /noindex/);
});

test("la aplicación usa el idioma del sitio y conserva la zona anterior solo como respaldo por deporte", () => {
  const zona = readFileSync(new URL("../src/latente-notas.tsx", import.meta.url), "utf8");
  assert.match(zona, /`\/notas\/\$\{language\}\.json`/);
  assert.match(zona, /if \(sport && fallback/);
  assert.doesNotMatch(zona, /source_url|target="_blank"/);
  assert.ok(existsSync(IMAGENES));
});
