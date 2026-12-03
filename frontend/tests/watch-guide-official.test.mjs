import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const file=name=>readFileSync(new URL("../src/"+name,import.meta.url),"utf8");
const guide=file("watch-guide.tsx");
const perMatch=file("watch-options.tsx");
const home=file("main.tsx");
const multisport=file("multisport-home.tsx");
const priority=file("live-priority-widget.tsx");

test("Country directory has visible, clearly separated official and informational sections",()=>{
  assert.match(guide,/aria-label="Fuentes oficiales"/);
  assert.doesNotMatch(guide,/UnverifiedWatchInfo/);
  assert.doesNotMatch(perMatch,/UnverifiedWatchInfo/);
  assert.match(guide,/<label>País<select/);
  assert.match(guide,/<label>Deporte \/ torneo<select/);
  assert.match(guide,/No confirmamos que una señal transmita un encuentro concreto/);
});

test("Unofficial IPTV apps are never named, linked or shown with logos",()=>{
  // Google Publisher Policies: no content that helps users reach infringing streams.
  const src=new URL("../src/",import.meta.url);
  for(const name of readdirSync(src)){
    if(!/\.(tsx?|css)$/.test(name)) continue;
    const text=file(name);
    assert.doesNotMatch(text,/Magis TV|Xuper TV|Zuper TV|Bix Plus|watch-brands/i,name);
  }
  assert.match(perMatch,/Latente no aloja transmisiones ni enlaza emisiones no autorizadas/);
});

test("Home and other sports route Dónde ver through the TV guide with event context",()=>{
  assert.match(home,/href=\{link\(\`\/tv\/\$\{m\.id\}\`\)\}/);
  assert.match(home,/view === "tv"/);
  assert.match(home,/WatchView id=\{id\}/);
  assert.match(home,/\["\/tv", "📺 Dónde ver"\]/);
  assert.match(home,/nav-watch-feature/);
  assert.match(home,/tvEventLabel\(route\)/);
  assert.match(multisport,/encodeURIComponent\(game\.home\)/);
  assert.match(multisport,/encodeURIComponent\(game\.away\)/);
  assert.match(priority,/encodeURIComponent\(game\.home\)/);
});

test("Official guide keeps source selection scoped by country and tournament",()=>{
  assert.match(guide,/guide\[country\]\?\.\[category\]/);
  assert.match(guide,/setCountry\(e\.currentTarget\.value as Country\)/);
  assert.match(guide,/setCategory\(e\.currentTarget\.value as Category\)/);
  assert.match(perMatch,/officialViewingForMatch\(country,category\)/);
});
