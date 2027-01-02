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
// Pedido editorial del 22/12/2026: fútbol argentino y europeo, luego Sudamérica,
// selecciones, MLS y el resto.
const requestedOrder = [128, 2, 3, 39, 140, 135, 78, 61, 848, 94, 88, 45, 130, 129, 131, 132, 133, 134, 13, 11, 71, 5, 253, 16, 262];
const miami = fixture(253, { home: { id: 9568, name: "Inter Miami" } });
const national = fixture(5, { home: { id: 26, name: "Argentina" } });

test("Argentina and Europe, then South America, national teams, MLS and the rest keep their order in every live phase", () => {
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
  assert.equal(selectSpotlight([fixture(129),miami,fixture(16)]).id,129);
  assert.equal(selectSpotlight([miami,national]).id,national.id);
  for (const name of ["Primera Nacional","Copa Argentina"]) {
    const alternate = fixture(90000,{league:{id:90000,name,country:"Argentina"}});
    assert.equal(selectSpotlight([alternate,barca]).id,barca.id);
  }
  assert.equal(selectSpotlight([fixture(128,{status:"NS"}),barca]).id,barca.id);
});

test("En foco never stays empty while any upcoming game is loaded", () => {
  const upcoming = (id, league, overrides = {}) => fixture(id, {
    league_id: league.id, league, status: "NS", elapsed: null, home_goals: null, away_goals: null,
    kickoff: new Date(now + 10 * 3600_000).toISOString(), ...overrides,
  });
  const iran = { id: 291, name: "Azadegan League", country: "Iran" };
  assert.equal(selectSpotlight([upcoming(1, iran)]).id, 1);
  // Fuera de la lista: Argentina, Europa, Sudamérica, selecciones, EE. UU. y resto.
  const order = [
    { id: 90001, name: "Torneo Federal Regional", country: "Argentina" },
    { id: 90002, name: "Superliga", country: "Denmark" },
    { id: 90003, name: "Division Profesional", country: "Bolivia" },
    { id: 90004, name: "Friendlies", country: "World" },
    { id: 90005, name: "USL Championship", country: "USA" },
    iran,
  ].map((league, index) => upcoming(100 + index, league));
  for (let index = 0; index < order.length; index++) {
    assert.equal(selectSpotlight(order.slice(index).reverse()).id, order[index].id, order[index].league.name);
  }
  const youth = upcoming(200, { id: 90010, name: "U19 League", country: "Turkey" });
  assert.equal(selectSpotlight([youth]).id, youth.id);
  assert.equal(selectSpotlight([youth, upcoming(201, iran)]).id, 201);
  assert.equal(selectSpotlight([upcoming(202, iran), fixture(203, { league_id: 291, league: iran })]).id, 203);
  assert.equal(selectSpotlight([upcoming(204, iran, { kickoff: new Date(now - 3 * 3600_000).toISOString() })]), undefined);
  assert.equal(selectSpotlight([]), undefined);
});

test("the desktop home shows a placeholder with the agenda link instead of an empty En foco", () => {
  assert.match(main, /\{!league && !spotlight && !multiSportFocus && !loading && <div class="focus-placeholder panel" role="status">/);
  assert.match(main, /href="\/partidos-hoy\/">Ver los partidos de hoy/);
});

test("Home focus is strictly live even when the most important fixture is scheduled", () => {
  const scheduled=fixture(128,{status:"NS",kickoff:new Date(now+3600000).toISOString()});
  assert.equal(selectSpotlight([scheduled],true,true),undefined);
  assert.equal(selectSpotlight([scheduled,fixture(39)],true,true).id,39);
  assert.equal(selectSpotlight([fixture(128,{status:"FT"})],true,true),undefined);
  assert.match(main,/selectSpotlight\(focusFixtures, !league, true\)/);
  assert.match(main,/multiSportFocus \? <MultiSportFocus/);
});

test("En foco: Premier en curso antes que previas, datos viejos o encuentros interrumpidos", () => {
  const chelsea = fixture(39, {home:{name:"Coventry"},away:{name:"Chelsea"}, status:"2H",
    elapsed:87, home_goals:1, away_goals:3, kickoff:new Date(now-103*60000).toISOString()});
  const next = fixture(128,{status:"NS",kickoff:new Date(now+600000).toISOString()});
  assert.equal(selectSpotlight([next,chelsea],true,true),chelsea);
  for(const patch of [{status:"FT"},{status:"NS"},{status:"INT"},{stale:true},
      {updated_at:new Date(now-11*60000).toISOString()}]) {
    assert.equal(selectSpotlight([next,{...chelsea,...patch}],true,true),undefined);
  }
});
