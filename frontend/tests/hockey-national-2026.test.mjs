import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const hockey = readFileSync(new URL("../src/hockey-field.tsx",import.meta.url),"utf8");
const catalog = readFileSync(new URL("../src/sport-catalog.ts",import.meta.url),"utf8");
const nav = readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
test("Hockey sobre césped independiente del hockey sobre hielo", () => {
  assert.match(catalog,/slug: "hockey", name: "Hockey césped"/);
  assert.match(nav,/"nhl", "hockey", "rugby"/);
  assert.match(hockey,/Argentino de Selecciones/);
  assert.match(hockey,/Súper Liga/);
  assert.match(hockey,/Damas/);
  assert.match(hockey,/Caballeros/);
  assert.match(hockey,/Buenos Aires/);
  assert.match(hockey,/Últimos partidos/);
  assert.match(hockey,/Próximos encuentros/);
  assert.match(hockey,/Noticias/);
  assert.match(hockey,/no son en vivo/);
});
