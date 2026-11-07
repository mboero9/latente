import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {
  SAO_PAULO_QUALY, SAO_PAULO_GRID, SAO_PAULO_QUALY_PUBLISHED_AT,
  SAO_PAULO_QUALY_SOURCE, SAO_PAULO_GRID_SOURCE,
} from "../src/f1-sao-paulo-2026.ts";

test("São Paulo 2026 classification includes 22 published results, distinct from grid",()=>{
  assert.equal(SAO_PAULO_QUALY.length,22);
  assert.equal(SAO_PAULO_GRID.length,22);
  assert.equal(new Set(SAO_PAULO_GRID.map(row=>row.driver)).size,22);
  assert.equal(SAO_PAULO_QUALY[0].driver,"Lando Norris");
  assert.equal(SAO_PAULO_QUALY[0].lap_time,"1:27.470");
  assert.equal(SAO_PAULO_QUALY[1].driver,"George Russell");
  assert.equal(SAO_PAULO_QUALY[2].driver,"Kimi Antonelli");
  assert.equal(SAO_PAULO_QUALY[16].driver,"Franco Colapinto");
  assert.equal(SAO_PAULO_GRID[1].driver,"Kimi Antonelli");
  assert.equal(SAO_PAULO_GRID[6].driver,"George Russell");
  assert.equal(SAO_PAULO_GRID[14].driver,"Franco Colapinto");
  assert.equal(SAO_PAULO_GRID[21].driver,"Lewis Hamilton");
  assert.equal(SAO_PAULO_GRID[6].qualifying_position,2);
  assert.ok(SAO_PAULO_QUALY_SOURCE.includes("formula1.com"));
  assert.ok(SAO_PAULO_GRID_SOURCE.includes("motorsport.com"));
});

test("mobile session uses published qualy and pre-race grid, never stale LIVE",()=>{
  const src=readFileSync(new URL("../src/f1-race-home.tsx",import.meta.url),"utf8");
  assert.ok(SAO_PAULO_QUALY_PUBLISHED_AT > Date.parse("2026-11-07T18:00:00Z"));
  assert.match(src,/const finishedQualy=featured\?\.kind==="qualifying"/);
  assert.match(src,/const gridPreview=featured\?\.kind==="race"/);
  assert.match(src,/const verifiedLive=confirmed && !showStatic/);
  assert.match(src,/showStatic\?\(gridPreview\?t\.gridStatus:t\.qualyFinal\)/);
  assert.match(src,/SAO_PAULO_GRID_SOURCE:SAO_PAULO_QUALY_SOURCE/);
});
