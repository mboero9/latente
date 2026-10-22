import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const main=readFileSync(new URL("../src/main.tsx", import.meta.url),"utf8");
const widget=readFileSync(new URL("../src/live-priority-widget.tsx", import.meta.url),"utf8");
const guide=readFileSync(new URL("../src/watch-guide.tsx", import.meta.url),"utf8");
test("Rugby disappears from desktop right rail but remains a sport",()=>{
  assert.doesNotMatch(main,/RugbyHomeTables/);
  assert.match(main,/\.filter\(sport=>sport\.slug!=="rugby"\)/);
  assert.match(main,/LivePriorityWidget/);
});
test("One live widget uses requested priority and confirmed in-progress status",()=>{
  assert.match(widget,/slug:"nba".*\n\s*\{slug:"mlb".*\n\s*\{slug:"nfl".*\n\s*\{slug:"tennis".*\n\s*\{slug:"nhl"/);
  assert.match(widget,/LIVE_STATE\.has/);
  assert.match(widget,/if\(!pick\) return null/);
  assert.match(widget,/game\.clock/);
});
test("Official-only broadcaster directory has channel logos and no nonofficial tabs",()=>{
  assert.match(guide,/watch-official-logo/);
  assert.match(guide,/CHAMPIONS_PARTNERS_2026/);
  assert.doesNotMatch(guide,/No oficiales|Opciones no oficiales|INDEPENDENT_WATCH_SOURCES/);
});
