import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {footballBroadcastCategory, priorityOfficialChannels} from "../src/official-broadcasters.ts";

const source=file=>readFileSync(new URL("../src/"+file,import.meta.url),"utf8");

test("fixture league is resolved before matching an official broadcaster",()=>{
  const match=(id,name,country)=>({
    league_id:id,league:{name,country},
  });
  assert.equal(footballBroadcastCategory(match(128,"Liga Profesional","Argentina")),"argentina");
  assert.equal(footballBroadcastCategory(match(39,"Premier League","England")),"premier-league");
  assert.equal(footballBroadcastCategory(match(71,"Brasileirão","Brazil")),"brasileirao");
  assert.equal(footballBroadcastCategory(match(140,"LaLiga","Spain")),"laliga");
  assert.equal(footballBroadcastCategory(match(13,"Libertadores","World")),"libertadores");
  assert.equal(footballBroadcastCategory(match(2,"UEFA Champions League","World")),"champions");
  assert.equal(footballBroadcastCategory(match(999999,"Liga nueva","Other")),null);
});
test("regional broadcasters are not reused for the wrong viewer country",()=>{
  assert.ok(priorityOfficialChannels("AR","argentina").some(x=>x.name==="TNT Sports Argentina"));
  assert.ok(priorityOfficialChannels("GB","premier-league").some(x=>x.name==="Sky Sports"));
  assert.deepEqual(priorityOfficialChannels("GB","argentina"),[]);
  assert.deepEqual(priorityOfficialChannels("AR","premier-league"),[]);
});
test("the live-match watch page detects country, permits manual override and never assigns generic services",()=>{
  const view=source("watch-options.tsx");
  assert.match(view,/\/api\/visitor\/country/);
  assert.match(view,/officialViewingForMatch\(country,category\)/);
  assert.match(view,/footballBroadcastCategory\(match\)/);
  assert.match(view,/setManualCountry\(true\)/);
  assert.doesNotMatch(view,/servicesForLeague\(|\[FIFA,\s*TYC,\s*DISNEY\]/);
});
test("compact navigation hides volley and handball and places MotoGP directly before golf",()=>{
  const main=source("main.tsx");
  const nav=main.split("const SPORT_NAV_ORDER: string[] = [",2)[1].split("];",1)[0];
  assert.match(nav,/"tennis", "padel", "motogp", "golf"/);
  assert.doesNotMatch(nav,/"volleyball"|"handball"/);
  assert.match(main,/\["volleyball","handball"\]\.includes\(sport\.slug\)/);
  const home=source("multisport-home.tsx");
  assert.match(home,/\/api\/sports\/volleyball\/overview/);
  assert.match(home,/\/api\/sports\/handball\/overview/);
  assert.match(home,/slug:"volleyball"/);
  assert.match(home,/slug:"handball"/);
  const watchGuide=source("watch-guide.tsx");
  assert.doesNotMatch(watchGuide,/\{code:"(volleyball|handball)",name:/);
});
