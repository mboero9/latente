import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
import { liveSnapshotExpiresAt } from "../src/football-live.ts";
import { isDevelopmentLeague } from "../src/league-editorial.ts";
import { FEATURED_SIDEBAR_SECTIONS } from "../src/sidebar-featured-leagues.ts";

const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
const source = main.slice(main.indexOf("const TOP_LEAGUES:"), main.indexOf("function Focus("));
const liveStatuses = main.match(/const LIVE = new Set\([^;]+;/)[0];
const now = Date.parse("2026-11-28T20:20:00Z");
class FixedDate extends Date { static now() { return now; } }
const selectSpotlight = runInNewContext(stripTypeScriptTypes(
  liveStatuses + "\n" + source + "\nselectSpotlight;",
), { Date: FixedDate, FEATURED_SIDEBAR_SECTIONS, isDevelopmentLeague, liveSnapshotExpiresAt });
const fixture = (id, home, away, league_id, country, overrides = {}) => ({
  id, home: { id: id * 2, name: home }, away: { id: id * 2 + 1, name: away },
  league_id, league: { id: league_id, name: "Senior league", country },
  kickoff: new Date(now - 20 * 60_000).toISOString(),
  updated_at: new Date(now - 30_000).toISOString(),
  status: "1H", elapsed: 20, home_goals: 0, away_goals: 0, stale: false,
  ...overrides,
});
const final = fixture(1647178, "Palmeiras", "Estudiantes L.P.", 13, "World", {
  round: "Final", league: { id: 13, name: "CONMEBOL Libertadores", country: "World" },
});
const miami = fixture(1, "Inter Miami", "Columbus Crew", 253, "USA");
const argentina = fixture(2, "Argentina", "Brazil", 5, "World");
const boca = fixture(3, "Boca Juniors", "River Plate", 128, "Argentina");

test("Libertadores final leads ahead of Miami and national teams but not Primera A", () => {
  for (const home of [false, true]) {
    for (const status of ["1H", "HT", "2H", "ET", "BT", "P", "LIVE"]) {
      const current = { ...final, status };
      for (const matches of [[miami, argentina, boca, current], [current, boca, argentina, miami]]) {
        assert.equal(selectSpotlight(matches, home).id, boca.id, status);
        assert.equal(selectSpotlight(matches.filter(m => m.id !== boca.id), home).id, final.id, status);
      }
    }
  }
});

test("a scheduled final is previewed only when there is no confirmed live game", () => {
  for (const status of ["NS", "TBD"]) {
    const preview = { ...final, status, elapsed: null, home_goals: null, away_goals: null,
      kickoff: new Date(now + 2 * 3600_000).toISOString() };
    assert.equal(selectSpotlight([preview], true), preview);
    assert.equal(selectSpotlight([miami, preview], true).id, miami.id);
    assert.equal(preview.status, status);
    assert.equal(preview.home_goals, null);
  }
});

test("other rounds, completed finals and outdated live data restore normal priorities", () => {
  for (const overrides of [
    { round: "Semi-finals" }, { round: "Quarter-finals" }, { round: "1/8 Final" },
    { league_id: 3 }, { league: { ...final.league, name: "Libertadores U20" } },
    { status: "FT" }, { status: "AET" }, { status: "PEN" },
    { status: "PST" }, { status: "CANC" }, { status: "INT" },
    { resolution: { completed: true } }, { stale: true },
    { updated_at: new Date(now - 11 * 60_000).toISOString() },
    { kickoff: new Date(now - 5 * 3600_000).toISOString() },
    { kickoff: new Date(now + 5 * 3600_000).toISOString() },
    { kickoff: "invalid" },
  ]) {
    assert.equal(selectSpotlight([{ ...final, ...overrides }, miami, boca], true).id, boca.id,
      JSON.stringify(overrides));
  }
});

test("Sudamericana finals retain the same live priority as Libertadores", () => {
  const sudamericana = { ...final, league_id: 11,
    league: { id: 11, name: "CONMEBOL Sudamericana", country: "World" } };
  assert.equal(selectSpotlight([boca, miami, sudamericana]).id, boca.id);
  assert.equal(selectSpotlight([miami, sudamericana]).id, final.id);
});

test("scheduled finals outside the preview window cannot displace live games", () => {
  for (const offset of [-5, 5, 365 * 24]) {
    const upcoming = { ...final, status: "NS", kickoff: new Date(now + offset * 3600_000).toISOString() };
    assert.equal(selectSpotlight([upcoming, miami], true).id, miami.id);
  }
});

