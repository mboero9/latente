import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");

test("the Home and En foco show the sourced minute with no provider or backup badge", () => {
  assert.doesNotMatch(main, />ESPN · respaldo</);
  assert.doesNotMatch(main, /ESPN \(respaldo\)/);
  assert.doesNotMatch(main, /Último reporte|Último marcador/);
  assert.match(main, /function footballMatchTime\(m: Match\): string/);
  assert.match(main, /inProgress \? footballMatchTime\(m\)/);
  assert.match(main, /active \|\| delayedLive \? footballMatchTime\(m\)/);
  assert.match(main, /delayedLive \? "Minuto del último dato recibido/);
});
