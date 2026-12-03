import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("finished rugby recap cannot mount on the current rugby dashboard", () => {
  const source = readFileSync(new URL("../src/weekend-publications.tsx", import.meta.url), "utf8");
  const wrapper = source.slice(source.indexOf("export function WeekendPublications("));
  assert.match(wrapper, /if \(section !== "libertadores"\) return null;/);
  assert.doesNotMatch(wrapper, /<PumasScotlandPublication\b/);
  assert.match(wrapper, /Date\.now\(\) >= Date\.parse\("2026-12-02T03:00:00Z"\)/);
  const rugby = readFileSync(new URL("../src/rugby-hub.tsx", import.meta.url), "utf8");
  assert.match(rugby, /<RugbyDashboardPanel\s*\/>/);
});
