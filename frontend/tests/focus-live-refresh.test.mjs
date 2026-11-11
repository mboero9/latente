import assert from "node:assert/strict";
import { test } from "node:test";
import { newestFootballFixtures } from "../src/football-live.ts";

test("separately cached requests cannot restore an old live minute or finished match", () => {
  const old = { id: 1648690, status: "1H", elapsed: 16, updated_at: "2026-11-10T23:46:00Z" };
  const secondHalf = { ...old, status: "2H", elapsed: 67, updated_at: "2026-11-11T00:55:00Z" };
  const final = { ...secondHalf, status: "FT", elapsed: 90, updated_at: "2026-11-11T01:25:00Z" };
  const other = { ...secondHalf, id: 1649464 };

  assert.deepEqual(newestFootballFixtures([old, secondHalf, other]), [secondHalf, other]);
  assert.deepEqual(newestFootballFixtures([old, final, other, secondHalf]), [final, other]);
});
