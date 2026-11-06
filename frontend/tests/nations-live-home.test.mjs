import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isNationsLiveMatch } from "../src/nations-featured-match.ts";

const start = Date.parse("2026-11-06T20:10:00Z");
const game = status => ({ status, kickoff: "2026-11-06T20:10:00Z" });

test("Home only highlights matches actually live or at half-time", () => {
  for (const status of ["live", "half-time"]) {
    assert.equal(isNationsLiveMatch(game(status), start + 80 * 60_000), true);
  }
  for (const status of ["scheduled", "final", "unknown"]) {
    assert.equal(isNationsLiveMatch(game(status), start + 80 * 60_000), false);
  }
});

test("Home never promotes expired or invalid live markers", () => {
  assert.equal(isNationsLiveMatch(game("live"), start + 4 * 60 * 60_000), false);
  assert.equal(isNationsLiveMatch(game("live"), start - 10 * 60_000), false);
  assert.equal(isNationsLiveMatch({ status: "live", kickoff: "invalid" }, start), false);
});

test("Home watches the live fixture feed rather than a hard-coded match date", () => {
  const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
  const nations = readFileSync(new URL("../src/nations-championship.tsx", import.meta.url), "utf8");
  assert.match(main, /<NationsLiveHome tz=\{tz\}/);
  assert.doesNotMatch(main, /showNationsHomeSpotlight/);
  assert.match(nations, /useApi<Fixtures>\(\x60\$\{API\}\/fixtures\x60, 30_000\)/);
  assert.match(nations, /!error && data\?\.available && !data\.stale/);
  assert.match(nations, /isNationsLiveMatch\(match, now\)/);
});
