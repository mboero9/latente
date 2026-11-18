import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const media=readFileSync(new URL("../src/f1-media.tsx",import.meta.url),"utf8");
const gallery=readFileSync(new URL("../src/f1-driver-gallery.tsx",import.meta.url),"utf8");
const standings=readFileSync(new URL("../src/reference-sports.tsx",import.meta.url),"utf8");

test("Official 2026 Lindblad portrait overrides OpenF1 placeholder with known profile asset",()=>{
 assert.match(media,/OFFICIAL_DRIVER_PORTRAITS/);
 assert.match(media,/"arvid lindblad":"https:\/\/media\.formula1\.com\/image\/upload\//);
 assert.match(media,/arvlin01\/2026racingbullsarvlin01right\.webp/);
 assert.match(media,/const chosen=OFFICIAL_DRIVER_PORTRAITS\[name\.trim\(\)\.toLowerCase\(\)\]\|\|photo/);
 assert.match(media,/src={chosen!}/);
 assert.doesNotMatch(media,/src={photo!}/);
});

test("Driver portrait is reused throughout F1 standings, current race archive and gallery",()=>{
 assert.match(gallery,/<F1Portrait name={d.name} photo={d.photo}\/>/);
 assert.match(standings,/<F1Portrait name={d.name} photo={d.photo}\/>/);
 assert.match(standings,/<F1Portrait name={d.driver} photo={data.drivers.find/);
});

test("If a real image fails, show driver initials instead of a broken img",()=>{
 assert.match(media,/onError=\{\(\)=>setBad\(true\)\}/);
 assert.match(media,/initials/);
});
