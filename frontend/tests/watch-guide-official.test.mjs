import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const file=name=>readFileSync(new URL("../src/"+name,import.meta.url),"utf8");
const guide=file("watch-guide.tsx");
const perMatch=file("watch-options.tsx");
const unverified=file("watch-unverified.tsx");
const home=file("main.tsx");
const multisport=file("multisport-home.tsx");
const priority=file("live-priority-widget.tsx");

test("Country directory has visible, clearly separated official and informational sections",()=>{
  assert.match(guide,/aria-label="Fuentes oficiales"/);
  assert.match(unverified,/aria-label="Servicios informales y sin derechos verificados"/);
  assert.match(guide,/<UnverifiedWatchInfo country=\{country\} \/>/);
  assert.match(perMatch,/<UnverifiedWatchInfo country=\{country\} \/>/);
  assert.match(guide,/Elegí tu país y competencia/);
});

test("Named informal providers are informational, not outbound streaming or APK links",()=>{
  for(const provider of ["Magis TV","Xuper TV","Bix Plus","Luna Soccer"]){
    assert.ok(unverified.includes(provider),provider);
  }
  assert.match(unverified,/playStoreSearch\(item.playSearch\)/);
  assert.match(unverified,/LUNA_SOCCER_PLAY\.url/);
  assert.doesNotMatch(unverified,/href=\{item\.(?:url|website|streamUrl)/);
  assert.doesNotMatch(unverified,/\.apk|descargar apk|instalar apk/i);
  assert.match(unverified,/No se incluyen enlaces a APK/);
  assert.match(unverified,/REPORTED_BY_COUNTRY\[country\]/);
});

test("Home and other sports route Dónde ver through the TV guide with event context",()=>{
  assert.match(home,/href=\{link\(\`\/tv\/\$\{m\.id\}\`\)\}/);
  assert.match(home,/view === "tv"/);
  assert.match(home,/WatchView id=\{id\}/);
  assert.match(home,/watch-home-cta/);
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
