import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read = path => readFileSync(new URL("../src/"+path,import.meta.url),"utf8");

test("Mexico qualifying is directly beneath F1 historic winners on the home rail",()=>{
 const main=read("main.tsx");
 assert.ok(main.includes('const F1MexicoQualifying = lazy(() => import("./f1-mexico-qualifying")'));
 const winners=main.indexOf("<F1Champions compact/>");
 const board=main.indexOf("<F1MexicoQualifying/>");
 const next=main.indexOf("<CombatSportsPanel compact/>");
 assert.ok(winners>0&&board>winners&&next>board);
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

test("mobile home has a prominent Qualy shortcut before the fixture filters",()=>{
 const page=read("main.tsx"),css=read("style.css");
 const quick=page.indexOf('class="f1-qualy-mobile-shortcut"');
 const shortcuts=page.indexOf('class="argentina-conmebol-shortcuts"');
 const filters=page.indexOf('class="match-controls"');
 assert.ok(quick>0 && shortcuts>quick && filters>quick);
 assert.match(page,/getElementById\("f1-mexico-qualifying"\)/);
 assert.match(page,/scrollIntoView/);
 assert.match(page,/F1 · Clasificación Qualy/);
 assert.match(page,/prefers-reduced-motion/);
 assert.match(css,/@media\(max-width:900px\)/);
 assert.match(css,/\.f1-qualy-mobile-shortcut/);
 assert.match(css,/#f1-mexico-qualifying\s*\{scroll-margin-top:/);
});

test("Qualy promotion ends at the actual race start, not hours after the race",()=>{
 const page=read("main.tsx"), widget=read("f1-mexico-qualifying.tsx");
 assert.match(page,/2026-11-01T20:00:00Z/);
 assert.match(widget,/2026-11-01T20:00:00Z/);
 assert.doesNotMatch(page,/2026-11-02T03:00:00Z/);
});
