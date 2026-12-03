import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("2026 finals data contains six unique matches and Argentina finishes seventh", () => {
  const source = readFileSync(new URL("../src/nations-championship.tsx", import.meta.url), "utf8");
  const rows = [...source.matchAll(/\{ place: (\d+), winner: "([A-Z]+)", loser: "([A-Z]+)", won: (\d+), lost: (\d+) \}/g)];
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map(r => Number(r[1])), [1,3,5,7,9,11]);
  assert.equal(new Set(rows.flatMap(r => [r[2],r[3]])).size,12);
  assert.ok(rows.every(r => Number(r[4]) > Number(r[5])));
  assert.deepEqual(rows[3].slice(1), ["7","ARG","SCO","34","26"]);
  assert.match(source, /Fase regular · tabla por hemisferio/);
  assert.match(source, /<NationsFinalRanking \/>/);
  const hub = readFileSync(new URL("../src/rugby-hub.tsx", import.meta.url), "utf8");
  assert.match(hub, /<NationsFinalRanking compact \/>/);
});
