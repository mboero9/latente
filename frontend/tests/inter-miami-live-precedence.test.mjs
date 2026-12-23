import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
import { liveSnapshotExpiresAt } from "../src/football-live.ts";
import { isDevelopmentLeague } from "../src/league-editorial.ts";
import { FEATURED_SIDEBAR_SECTIONS } from "../src/sidebar-featured-leagues.ts";

// Execute the production selector without mounting the application or its hooks.
const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
const selectorSource = main.slice(main.indexOf("const TOP_LEAGUES:"), main.indexOf("function Focus("));
const liveStatuses = main.match(/const LIVE = new Set\([^;]+;/)[0];
const now = Date.parse("2026-11-28T01:30:00Z");
class FixedDate extends Date { static now() { return now; } }
const selectSpotlight = runInNewContext(stripTypeScriptTypes(
  liveStatuses + "\n" + selectorSource + "\nselectSpotlight;",
), { Date: FixedDate, FEATURED_SIDEBAR_SECTIONS, isDevelopmentLeague, liveSnapshotExpiresAt });

const fixture = (id, home, away, league_id, country, overrides = {}) => ({
  id, home: { id: id * 2, name: home }, away: { id: id * 2 + 1, name: away },
  league_id, league: { id: league_id, name: "Senior league", country },
  kickoff: new Date(now - 20 * 60_000).toISOString(),
  updated_at: new Date(now - 30_000).toISOString(),
  status: "1H", elapsed: 20, home_goals: 0, away_goals: 0, stale: false,
  ...overrides,
});
const miami = fixture(1, "Columbus Crew", "Inter Miami", 253, "USA");
const moron = fixture(2, "Deportivo Moron", "Colon Santa Fe", 129, "Argentina");
const argentina = fixture(3, "Argentina", "Brazil", 5, "World");
const europe = fixture(4, "Real Madrid", "Barcelona", 140, "Spain");
const primera = fixture(5, "Boca Juniors", "River Plate", 128, "Argentina");

test("Argentine Primera A leads, but Europe beats Argentine ascenso", () => {
  for (const home of [false, true]) {
    for (const status of ["1H", "HT", "2H", "ET", "BT", "P", "LIVE"]) {
      const current = { ...miami, status };
      assert.equal(selectSpotlight([moron, europe, argentina, current], home).id, europe.id, status);
      assert.equal(selectSpotlight([current, argentina, europe, moron, primera], home).id, primera.id, status);
    }
  }
});

test("Inter Miami without a current live score cannot displace another live fixture", () => {
  for (const overrides of [
    { status: "NS" }, { status: "TBD" }, { status: "FT" }, { status: "AET" }, { status: "PEN" },
    { status: "INT" }, { stale: true },
    { updated_at: new Date(now - 11 * 60_000).toISOString() },
    { kickoff: new Date(now + 30 * 60_000).toISOString() },
    { league: { ...miami.league, name: "MLS NEXT Pro Reserve League" } },
  ]) {
    assert.equal(selectSpotlight([{ ...miami, ...overrides }, moron]).id, moron.id, JSON.stringify(overrides));
  }
});

test("the competition order also applies when Inter Miami is absent", () => {
  assert.equal(selectSpotlight([europe, moron]).id, europe.id);
  assert.equal(selectSpotlight([moron, europe, argentina]).id, europe.id);
  assert.equal(selectSpotlight([europe, argentina]).id, europe.id);
  assert.equal(selectSpotlight([miami, argentina]).id, argentina.id);
  // Pedido editorial del 22/12/2026: el fútbol argentino va antes que la MLS.
  assert.equal(selectSpotlight([miami, moron]).id, moron.id);
  assert.equal(selectSpotlight([miami]).id, miami.id);
  assert.equal(selectSpotlight([]), undefined);
});

