import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
const api = readFileSync(new URL("../src/api.ts", import.meta.url), "utf8");

test("matchday queries and DOM stay bounded to the league/home limit with real server pagination", () => {
  assert.match(main, /const pageSize = league \? 35 : 300;/);
  assert.match(main, /offset=\$\{page \* pageSize\}&limit=\$\{pageSize\}/);
  assert.match(main, /setPage\(\(p\) => p \+ 1\)/);
  assert.match(main, /disabled=\{\(page \+ 1\) \* pageSize >= \(result\?\.meta\.total \|\| 0\)\}/);
  assert.match(main, /setVisible\(35\)/);
});

test("live scores, F1 timing and prioritised focus remain fast", () => {
  assert.match(api, /DISPLAY_REFRESH_MS = 5000/);
  assert.match(main, /live \? DISPLAY_REFRESH_MS : 10000/);
  assert.match(main, /<F1LiveTiming compact homePlacement="desktop"\/>/);
  assert.match(main, /<Focus match=\{spotlight\}/);
  assert.match(main, /"\/api\/fixtures\/focus"/);
  assert.match(main, /useApi<League\[\]>\("\/api\/leagues", 300000\)/);
  assert.match(main, /useApi<Status>\("\/api\/status", 60000\)/);
});

test("heavy content downloads on dedicated pages without blocking live results on Home", () => {
  for (const component of ["CupBracket", "WatchView", "FootballAnalytics",
    "PromediosPage", "ArgentinaAlltime", "FootballLeagueDashboard",
    "F1Champions", "CombatSportsPanel"]) {
    assert.match(main, new RegExp("const " + component + " = lazy\\(\\(\\) => import\\("));
  }
  assert.match(main, /Suspense fallback=/);
  assert.ok(main.includes('<F1LiveTiming compact homePlacement="desktop"/>'));
  assert.match(main, /DeferredSection minHeight=\{500\} label="Campeones de Fórmula 1"/);
  assert.ok(!main.includes("<FootballLeagueDashboard leagues={leagues} compact/>"));
});
