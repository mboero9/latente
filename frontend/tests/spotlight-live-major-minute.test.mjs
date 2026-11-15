import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");

test("stale match rows show the last sourced minute instead of an outdated status label",()=>{
  assert.doesNotMatch(main, /Último reporte|Último marcador/);
  assert.match(main, /inProgress \? footballMatchTime\(m\)/);
  assert.match(main, /m\.stale \? "Minuto del último dato recibido/);
  assert.match(main, /m\.status === "HT"/);
});

test("En foco picks a fresh, verified major competition live game before historical Boca overrides",()=>{
  const block=main.split("function selectSpotlight(matches: Match[]",2)[1]
                  .split("function Focus(",1)[0];
  assert.ok(block);
  assert.match(block, /const majorLive = active\.filter/);
  assert.match(block, /hasCurrentLiveScore\(m, now\)/);
  assert.match(block, /isFeaturedLeague\(m\.league_id, m\.league\.name\)/);
  assert.ok(block.indexOf("if (majorLive.length)") < block.indexOf("const boca ="));
  assert.ok(block.indexOf("if (active.length)") < block.indexOf("const boca ="));
  assert.match(block, /return selection\.sort\(byEditorialPriority\)\[0\]/);
});
