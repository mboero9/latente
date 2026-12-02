import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read = path => readFileSync(new URL("../src/"+path,import.meta.url),"utf8");

test("expired Mexico qualifying stays off Home while the F1 rail remains",()=>{
 const main=read("main.tsx");
 assert.ok(!main.includes("<F1MexicoQualifying/>"));
 assert.ok(main.includes("<F1Champions compact/>"));
 assert.ok(main.includes("<CombatSportsPanel compact/>"));
 assert.ok(main.includes('<F1LiveTiming compact homePlacement="desktop"/>'));
});
test("Mexico widget has licensed Q1-Q3 timing and honest provisional labels",()=>{
 const page=read("f1-mexico-qualifying.tsx");
 assert.match(page,/\/api\/f1\/mexico-qualifying/);
 assert.match(page,/45000/);
 assert.match(page,/r\.q1/);
 assert.match(page,/r\.q2/);
 assert.match(page,/r\.q3/);
 assert.match(page,/data\?\.final/);
 assert.match(page,/grid may change|grilla de carrera puede cambiar/);
 assert.match(page,/<SportNavLogo slug="f1" fallback="F1"\/>/);
 assert.doesNotMatch(page,/Math\.random|dummyDrivers|sampleTime/);
});
test("Mexico panel is dimensional and mobile-friendly",()=>{
 const css=read("f1-mexico-qualifying.css");
 assert.match(css,/\.f1-mexico-podium/);
 assert.match(css,/perspective:/);
 assert.match(css,/box-shadow:/);
 assert.match(css,/@media\(max-width:440px\)/);
});

test("expired Qualy home shortcut does not distract from matchday fixtures",()=>{
 const main=read("main.tsx");
 assert.ok(!main.includes('class="f1-qualy-mobile-shortcut"'));
 assert.ok(!main.includes('getElementById("f1-mexico-qualifying")'));
 assert.ok(main.includes('class="match-controls"'));
 assert.ok(main.includes('class="argentina-conmebol-shortcuts"'));
});

test("the archived Mexico widget retains the official race-start boundary",()=>{
 const main=read("main.tsx"),widget=read("f1-mexico-qualifying.tsx");
 assert.doesNotMatch(main,/2026-11-01T20:00:00Z/);
 assert.match(widget,/2026-11-01T20:00:00Z/);
 assert.doesNotMatch(main,/2026-11-02T03:00:00Z/);
});
