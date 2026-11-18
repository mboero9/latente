import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localWatchLogo, watchLogoInitials } from "../src/watch-logos.ts";

const cases=[
  ["TNT Sports Argentina","tnt-sports.svg"],
  ["ESPN Premium","espn-premium.svg"],
  ["TyC Sports Play","tyc-sports-play.svg"],
  ["LPF Play · ascenso y fútbol femenino","lpf-play.svg"],
];

test("Argentine broadcaster names resolve to self-hosted logos, not external favicons",()=>{
  for(const [name,file] of cases) {
    const path=localWatchLogo(name);
    assert.equal(path,`/watch-logos/${file}`);
    const svg=readFileSync(new URL(`../public/watch-logos/${file}`,import.meta.url),"utf8");
    assert.match(svg,/<svg[\s\S]*viewBox=/);
    assert.match(svg,/<\/svg>/);
    assert.doesNotMatch(svg,/<script|(?:href|src)="https?:\/\//i);
  }
  assert.equal(localWatchLogo("Unknown Broadcaster"),null);
  assert.equal(watchLogoInitials("Unknown Broadcaster"),"UB");
});

test("Official cards never request Google favicons or show broken icons",()=>{
  const card=readFileSync(new URL("../src/watch-platform-card.tsx",import.meta.url),"utf8");
  assert.match(card,/localWatchLogo\(source\.name\)/);
  assert.match(card,/watch-local-brand-image/);
  assert.match(card,/watch-logo-fallback/);
  assert.match(card,/!hasWorkingLogo\s*&&\s*<span class="watch-logo-fallback"/);
  assert.match(card,/hasWorkingLogo\s*&&\s*<img class="watch-local-brand-image"/);
  assert.match(card,/setFailedLogoSrc\(logoSrc\s*\?\?\s*null\)/);
  assert.doesNotMatch(card,/google\.com\/s2\/favicons/);
  assert.doesNotMatch(card,/officialWatchFavicon\(/);
  assert.doesNotMatch(card, /\/favicon\.ico/);
  assert.match(card,/Google Play/);
});

test("Freely available sharp TV marks replace low-resolution favicons",()=>{
  for(const name of ["Telefe","TV Pública · Canal 7","DeporTV","eltrece","El Nueve · Canal 9","América TV","TV Brasil · EBC",
      "Señal Colombia","Canal Once","RTVE Play · La 1 y La 2",
      "RTP1 · RTP Play","RaiPlay · Rai 1/2/3","Rai Sport","PBS · TV local"]){
    const src=localWatchLogo(name);
    assert.ok(src?.startsWith("https://upload.wikimedia.org/wikipedia/commons/"),name);
    assert.match(src,/\.(svg|png)$/);
    assert.doesNotMatch(src,/favicon/i);
  }
  assert.equal(localWatchLogo("Canal sin imagen verificada"),null);
});
