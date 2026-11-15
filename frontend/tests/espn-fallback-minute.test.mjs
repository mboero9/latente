import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");

test("the home shows a verified match minute instead of an ESPN backup label", () => {
  assert.doesNotMatch(main, />ESPN · respaldo</);
  assert.doesNotMatch(main, /ESPN \(respaldo\)/);
  assert.match(main, /m\.score_provider === "ESPN" && live && m\.elapsed !== null/);
  assert.match(main, /<small class="live-text" title="Minuto de juego">\{minute\}<\/small>/);
  assert.match(main, /\(espn \|\| m\.score_provider === "ESPN"\) && m\.elapsed !== null/);
});
