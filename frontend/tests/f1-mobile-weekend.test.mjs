import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {saoPauloMobileSession} from "../src/f1-mobile-weekend.ts";
const at=s=>Date.parse(s);
test("Legacy Saturday schedule keeps its Argentina time; current mobile Home keeps its verified focus and live priority widget",()=>{
  assert.equal(saoPauloMobileSession(at("2026-11-07T15:04:00Z"))?.kind,"qualifying");
  assert.equal(saoPauloMobileSession(at("2026-11-07T23:00:00Z"))?.start_at,"2026-11-07T18:00:00Z");
  const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
  assert.match(main, /class="mobile-home-focus"/);
  assert.match(main, /<Focus match=\{spotlight\}/);
  assert.match(main, /<LivePriorityWidget games=\{liveSportGames\} \/>/);
  assert.match(main, /!view && <F1LiveTiming compact homePlacement="mobile"\/>/);
});
test("Sunday shows race and then automatically restores ordinary Home",()=>{
  assert.equal(saoPauloMobileSession(at("2026-11-08T12:00:00Z"))?.kind,"race");
  assert.equal(saoPauloMobileSession(at("2026-11-08T17:00:00Z"))?.start_at,"2026-11-08T17:00:00Z");
  assert.equal(saoPauloMobileSession(at("2026-11-08T18:00:00Z"),true),null);
  assert.equal(saoPauloMobileSession(at("2026-11-08T19:00:00Z")),null);
  assert.equal(saoPauloMobileSession(at("2026-11-09T15:00:00Z")),null);
});
test("No stale practice feed can pass for São Paulo Qualy",()=>{
  const panel=readFileSync(new URL("../src/f1-race-home.tsx",import.meta.url),"utf8");
  assert.match(panel,/saoPauloContext && \(qualifying \? isQualy : isRace\)/);
  assert.match(panel,/freshActivitySnapshot\(feed\?\.updated_at,clock\)/);
  assert.match(panel,/if \(!visible\) return null;/);
});


