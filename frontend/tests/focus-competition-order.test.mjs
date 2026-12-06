import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
import { liveSnapshotExpiresAt } from "../src/football-live.ts";
import { isDevelopmentLeague } from "../src/league-editorial.ts";

const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
const source = main.slice(main.indexOf("const TOP_LEAGUES:"), main.indexOf("function Focus("));
const liveStatuses = main.match(/const LIVE = new Set\([^;]+;/)[0];
const now = Date.parse("2026-11-29T18:30:00Z");
class FixedDate extends Date { static now() { return now; } }
const selectSpotlight = runInNewContext(stripTypeScriptTypes(
  liveStatuses + "\n" + source + "\nselectSpotlight;",
), { Date: FixedDate, isDevelopmentLeague, liveSnapshotExpiresAt });
const fixture = (id, overrides = {}) => ({
  id, league_id: id, league: { id, name: "Senior league", country: "World" },
  home: { id: id * 2, name: "Local" }, away: { id: id * 2 + 1, name: "Visitante" },
  kickoff: new Date(now - 20 * 60_000).toISOString(),
  updated_at: new Date(now - 30_000).toISOString(),
  status: "1H", elapsed: 20, home_goals: 0, away_goals: 0, stale: false,
  ...overrides,
});
const requestedOrder = [128, 2, 3, 39, 140, 135, 78, 61, 848, 94, 88, 45, 13, 11, 5, 16, 253, 262, 71, 130, 129, 131, 132, 133, 134];
const miami = fixture(253, { home: { id: 9568, name: "Inter Miami" } });
const national = fixture(5, { home: { id: 26, name: "Argentina" } });

test("Primera A, Europe, CONMEBOL, CONCACAF and lower divisions keep their order in every live phase", () => {
  for (const status of ["1H", "HT", "2H", "ET", "BT", "P", "LIVE"]) {
    for (let index = 0; index < requestedOrder.length; index++) {
      const games = requestedOrder.slice(index).map(id => fixture(id, { status }));
      for (const home of [false, true]) {
        assert.equal(selectSpotlight([...games].reverse(), home).id,
          requestedOrder[index], `${status}, first league ${requestedOrder[index]}`);
      }
    }
  }
});

test("club bonuses cannot move a lower competition above a preferred league", () => {
  const clasico = fixture(140, {
    home: { id: 541, name: "Real Madrid" }, away: { id: 529, name: "Barcelona" },
  });
  assert.equal(selectSpotlight([clasico, fixture(39)]).id, 39);
  const first = fixture(39, { id: 391 });
  const city = fixture(39, { id: 392, home: { id: 50, name: "Manchester City" } });
  assert.equal(selectSpotlight([first, city]).id, city.id);
});

test("upcoming games use the same competition order when no games are live", () => {
  const games = requestedOrder.map(id => fixture(id, {
    status: "NS", elapsed: null, home_goals: null, away_goals: null,
    kickoff: new Date(now + 60 * 60_000).toISOString(),
  }));
  for (let index = 0; index < games.length; index++) {
    assert.equal(selectSpotlight(games.slice(index).reverse(), true).id, requestedOrder[index]);
  }
  assert.equal(selectSpotlight([games[0], miami]).id, miami.id);
  assert.equal(games[0].status, "NS");
  assert.equal(games[0].home_goals, null);
});

test("competition name fallback preserves the order and verifies generic names by country", () => {
  for (const [name, country] of [
    ["Liga Profesional Argentina", "Argentina"], ["UEFA Champions League", "World"],
    ["UEFA Europa League", "World"], ["Premier League", "England"],
    ["La Liga", "Spain"], ["Serie A", "Italy"],
  ]) {
    const alternative = fixture(90000, { league: { id: 90000, name, country } });
    assert.equal(selectSpotlight([fixture(13), alternative]).id, alternative.id, name);
  }
  for (const [name, country] of [
    ["Premier League", "Jamaica"], ["Serie A", "Brazil"],
    ["Bundesliga", "Austria"], ["Ligue 1", "Senegal"],
    ["CAF Champions League", "World"],
  ]) {
    assert.equal(selectSpotlight([
      fixture(90000, { league: { id: 90000, name, country } }), miami,
    ]).id, miami.id, `${country}: ${name}`);
  }
});

test("completed, interrupted, future, stale and youth games cannot displace a current senior match", () => {
  for (const overrides of [
    { status: "FT" }, { status: "AET" }, { status: "PEN" }, { status: "INT" },
    { resolution: { completed: true } }, { stale: true },
    { updated_at: new Date(now - 11 * 60_000).toISOString() },
    { kickoff: new Date(now - 5 * 3600_000).toISOString() },
    { kickoff: new Date(now + 30 * 60_000).toISOString() }, { kickoff: "invalid" },
    { league: { id: 128, name: "Torneo de Reserva", country: "Argentina" } },
  ]) {
    assert.equal(selectSpotlight([fixture(128, overrides), fixture(39)]).id, 39,
      JSON.stringify(overrides));
  }
});

test("Barcelona in Primera A of Spain beats Argentine lower divisions, not Argentine Primera A", () => {
  const barca = fixture(140, {home:{id:529,name:"Barcelona"}});
  const lower = [129,130,131,132,133,134].map(id => fixture(id));
  assert.equal(selectSpotlight([...lower,barca]).id,barca.id);
  assert.equal(selectSpotlight([...lower,barca,fixture(128)]).id,128);
  assert.equal(selectSpotlight([fixture(129),miami,barca]).id,barca.id);
  assert.equal(selectSpotlight([fixture(129),miami,fixture(16)]).id,16);
  assert.equal(selectSpotlight([miami,national]).id,national.id);
  for (const name of ["Primera Nacional","Copa Argentina"]) {
    const alternate = fixture(90000,{league:{id:90000,name,country:"Argentina"}});
    assert.equal(selectSpotlight([alternate,barca]).id,barca.id);
  }
  assert.equal(selectSpotlight([fixture(128,{status:"NS"}),barca]).id,barca.id);
});
