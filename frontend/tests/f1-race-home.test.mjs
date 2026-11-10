import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source=path=>readFileSync(new URL("../src/"+path,import.meta.url),"utf8");

test("mobile homepage swaps the ordinary watch link for an F1 race board, not desktop",()=>{
  const main=source("main.tsx");
  const css=source("f1-race-home.css");
  const focus=main.indexOf('class="mobile-home-focus"');
  const race=main.indexOf('<F1RaceMobileSpotlight/>');
  const ordinary=main.indexOf('class="watch-home-cta watch-home-cta-desktop"');
  assert.ok(focus>=0 && race>focus && ordinary>race);
  assert.match(main, /!league && <div class="f1-mobile-race-host">/);
  assert.match(css, /max-width:800px/);
  assert.match(css, /\.watch-home-cta-desktop \{display:none!important;/);
  assert.match(css, /\.f1-mobile-race-host \{display:none;/);
});

test("race board checks verified race timing and automatically restores the TV link",()=>{
  const component=source("f1-race-home.tsx");
  assert.match(component, /useApi<RaceFeed>\("\/api\/f1\/live-timing",20000\)/);
  assert.match(component, /const visible=Boolean\(featured\|\|insideWindow\)/);
  assert.match(component, /feed\?\.race_finished/);
  assert.ok(component.includes("const finished=Boolean(feed?.race_finished);"));
  assert.ok(!component.includes("finished=Boolean(feed?.race_finished ||"));
  assert.match(component, /const confirmed=Boolean\(\(featured\|\|insideWindow\) && feed\?\.active && providerMatches/);
  assert.match(component, /session\?\.kind==="race"/);
  assert.match(component, /activityPhase\(session,clock,finished\)==="active"/);
  assert.match(component, /freshActivitySnapshot\(feed\?\.updated_at,clock\)/);
  assert.match(component, /if \(!visible\) return null;/);
  assert.match(source("main.tsx"), /watch-home-cta watch-home-cta-mobile/);
  assert.match(component, /\.sort\(\(a,b\)=>a.rank-b.rank\)/);
  assert.match(component, /<F1TeamLogo name=\{row.team\|\|""\}\/>/);
  assert.doesNotMatch(component, /mockData|Math\.random\(\).*rank|faker/i);
});

