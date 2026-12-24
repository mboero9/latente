import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { marcadorValido, pendientes, validarPadel } from "../scripts/padel/datos.mjs";
import { apellido, estado, mundiales, siguiente, titulos, ultimoConFinal } from "../src/padel-model.ts";
import { DEPORTES } from "../scripts/notas/modelo.mjs";
import { logoDeporte } from "../scripts/notas/logos.mjs";

const leer = ruta => readFileSync(new URL("../" + ruta, import.meta.url), "utf8");
const datos = JSON.parse(leer("content/padel/datos.json"));
const copia = () => structuredClone(datos);

test("los datos de pádel cumplen las reglas y el build los revisa", () => {
  assert.deepEqual(validarPadel(datos), []);
  assert.match(JSON.parse(leer("package.json")).scripts.build, /scripts\/padel\/datos\.mjs --revisar/);
});

test("el validador frena puestos, marcadores y fechas imposibles", () => {
  const a = copia(); a.ranking.hombres[2].puesto = 9; assert.ok(validarPadel(a).some(x => x.includes(a.ranking.hombres[2].nombre)));
  const b = copia(); b.torneos[0].final.hombres.marcador = "7-3 6-1"; assert.ok(validarPadel(b).some(x => /marcador/.test(x)));
  const c = copia(); c.torneos[1].inicio = "2026-02-30"; assert.ok(validarPadel(c).some(x => /fechas/.test(x)));
  const d = copia(); d.ranking.fuentes = [d.ranking.fuentes[0]]; assert.ok(validarPadel(d).some(x => /dos fuentes/.test(x)));
  for (const m of ["6-4 6-2", "6-7 6-3 7-5", "3-6 6-1 7-6"]) assert.ok(marcadorValido(m), m);
  for (const m of ["6-4", "4-6 3-6", "6-5 6-2", "8-6 6-2", "6-4 6-2 6-1", "6-4 2-6"]) assert.ok(!marcadorValido(m), m);
});

test("los títulos por pareja se cuentan desde las finales", () => {
  const h = titulos(datos.torneos, 2026, "hombres"), m = titulos(datos.torneos, 2026, "mujeres");
  assert.deepEqual(h.slice(0, 3).map(x => [apellido(x.pareja[0]), x.total, x.majors]), [["Coello", 14, 4], ["Galán", 7, 0], ["Lebrón", 3, 0]]);
  assert.deepEqual(m.slice(0, 5).map(x => x.total), [8, 7, 5, 3, 1]);
  const hasta2026 = { mundial: { ediciones: datos.mundial.ediciones.filter(e => e.anio <= 2026) } };
  assert.deepEqual(mundiales(hasta2026, "hombres"), [{ pais: "AR", total: 12 }, { pais: "ES", total: 5 }]);
  assert.deepEqual(mundiales(hasta2026, "mujeres"), [{ pais: "ES", total: 10 }, { pais: "AR", total: 8 }]);
});

// Ejemplo fijo: las pruebas no dependen de los datos que se van actualizando.
const par = (a, b) => ({ campeones: [a, b], rivales: ["Rival Uno", "Rival Dos"], marcador: "6-4 6-4" });
const ejemplo = [
  { id: "uno-p1-2027", nombre: "Uno P1", categoria: "p1", inicio: "2027-02-15", fin: "2027-02-21", pais: "AE", final: { hombres: par("Ana Paz", "Eva Sol"), mujeres: par("Lía Mar", "Isa Luz") } },
  { id: "dos-p1-2027", nombre: "Dos P1", categoria: "p1", inicio: "2027-05-10", fin: "2027-05-16", pais: "AR" },
];
test("el próximo torneo y el estado salen de las fechas", () => {
  assert.equal(siguiente(ejemplo, "2027-02-21").id, "uno-p1-2027");
  assert.equal(siguiente(ejemplo, "2027-02-22").id, "dos-p1-2027");
  assert.equal(siguiente(ejemplo, "2028-01-01"), undefined);
  assert.equal(ultimoConFinal(ejemplo, "2027-06-01").id, "uno-p1-2027");
  assert.deepEqual(["2027-05-09", "2027-05-10", "2027-05-16", "2027-05-17"].map(d => estado(ejemplo[1], d)), ["proximo", "en-juego", "en-juego", "terminado"]);
});

test("la lista de pendientes avisa qué actualizar", () => {
  const d = { torneos: ejemplo, ranking: { fecha: "2027-05-10" }, calendario: { revisado: "2027-05-10" } };
  assert.deepEqual(pendientes(d, "2027-05-16"), []);
  assert.deepEqual(pendientes(d, "2027-05-17").map(x => x.id || x.tipo), ["dos-p1-2027", "ranking"]);
  assert.deepEqual(pendientes(d, "2027-05-25").map(x => x.tipo), ["resultado", "ranking", "calendario"]);
  assert.ok(pendientes(d, "2027-12-20").some(x => /2028/.test(x.detalle)));
});

test("pádel está en el menú al lado de tenis, con página, ícono propio y noticias", () => {
  assert.match(leer("src/main.tsx"), /"tennis", "padel"/);
  assert.match(leer("src/sport-catalog.ts"), /slug: "tennis"[^\n]+\n\s+\{ slug: "padel", name: "Pádel"/);
  assert.match(leer("src/other-sports.tsx"), /if \(slug === "padel"\) return <PadelPage/);
  assert.deepEqual(DEPORTES.padel.slice(1), ["Pádel", "Padel", "Padel"]);
  assert.equal(logoDeporte("padel").src, "/sports/padel-latente.svg");
  assert.ok(existsSync(new URL("../public/sports/padel-latente.svg", import.meta.url)));
});

test("la página de pádel está completa en español, inglés y portugués", () => {
  const hub = leer("src/padel-hub.tsx"), bloque = l => hub.split(`\n  ${l}: {`)[1].split("\n  },")[0];
  const claves = l => [...bloque(l).matchAll(/(?:^|[ ,{])([a-zA-Z]+): (?=["(){]|\()/g)].map(m => m[1]).sort();
  assert.ok(claves("es").length > 30);
  assert.deepEqual(claves("en"), claves("es")); assert.deepEqual(claves("pt"), claves("es"));
  assert.match(hub, /data-no-translate/);
});
