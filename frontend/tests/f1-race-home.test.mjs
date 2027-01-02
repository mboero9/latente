import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source=path=>readFileSync(new URL("../src/"+path,import.meta.url),"utf8");

test("homepage promotes one active session per viewport and restores ordinary content when hidden",()=>{
  const main=source("main.tsx");
  const css=source("f1-live-timing.css");
  const focus=main.indexOf('class="mobile-home-focus"');
  const race=main.indexOf('<F1LiveTiming compact homePlacement="desktop"/>');
  assert.ok(race>=0 && focus>=0);
  assert.match(main, /<LivePriorityWidget games=\{liveSportGames\} \/>/);
  assert.doesNotMatch(main, /<F1RaceMobileSpotlight/);
  assert.equal((main.match(/<F1LiveTiming /g)||[]).length,2);
  assert.ok(main.indexOf('<F1LiveTiming compact homePlacement="mobile"/>')<main.indexOf('<MobileHomeShortcuts '));
  assert.match(css, /max-width:1100px/);
  assert.match(css, /\.f1-home-session--mobile\{display:none;/);
  assert.match(css, /\.f1-home-session--mobile\{display:block;/);
  assert.match(css, /\.f1-home-session--desktop\{display:none;/);
  assert.match(source("f1-live-timing.tsx"), /if \(!inViewport \|\| \(homePlacement && !homeKind\)\) return null;/);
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
  assert.match(component, /\.sort\(\(a,b\)=>a.rank-b.rank\)/);
  assert.match(component, /<F1TeamLogo name=\{row.team\|\|""\}\/>/);
  assert.doesNotMatch(component, /mockData|Math\.random\(\).*rank|faker/i);
});


