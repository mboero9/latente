import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
const css=readFileSync(new URL("../src/style.css",import.meta.url),"utf8");

test("Home renders a mobile-only En foco before the matchday heading",()=>{
  const home=main.split('<div class={"content-columns" + (!league ? " home-content-columns" : "")}>',2)[1];
  assert.ok(home);
  const mobile=home.indexOf('class="mobile-home-focus"');
  const heading=home.indexOf('class="home-match-heading"');
  assert.ok(mobile>=0 && mobile<heading,"mobile focus must precede fixtures");
  assert.match(home,/!league && <div class="mobile-home-focus">/);
  assert.match(home,/spotlight \? <Focus/);
  assert.match(home,/focus-placeholder panel/);
  assert.match(css,/\.mobile-home-focus\{min-height:365px\}/);
  assert.match(home,/<Focus match=\{spotlight\} tz=\{tz\} incidents=\{incidentsByFixture\.get\(spotlight\.id\)\}/);
});

test("Desktop keeps the existing En foco sidebar, unchanged",()=>{
  assert.match(main,/<aside class=\{"right-column" \+ \(!league \? " home-right-column" : ""\)\}/);
  assert.match(main,/\{league\?\.id !== 253 && spotlight && <Focus match=\{spotlight\} tz=\{tz\} incidents=\{incidentsByFixture\.get\(spotlight\.id\)\} \/>\}/);
  assert.match(css,/\.home-content-columns \.mobile-home-focus \{ display: none; \}/);
  const mobile=css.split("/* Mobile-only promotion of the original En foco card.",2)[1];
  assert.match(mobile,/@media \(max-width: 800px\)/);
  assert.match(mobile,/\.home-content-columns \.home-right-column > \.focus-card\s*\{\s*display: none;/);
  assert.doesNotMatch(mobile,/@media \(min-width:/);
});


