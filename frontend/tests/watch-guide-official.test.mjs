import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const guide=readFileSync(new URL("../src/watch-guide.tsx", import.meta.url),"utf8");
const perMatch=readFileSync(new URL("../src/watch-options.tsx", import.meta.url),"utf8");

test("Dónde ver shows only official broadcaster sources",()=>{
  assert.match(guide,/aria-label="Fuentes oficiales"/);
  assert.match(guide,/Solo plataformas y guías de transmisión oficiales/);
  assert.doesNotMatch(guide,/watch-source-tabs|watch-independent|Opciones no oficiales|No oficiales|sourceType|INDEPENDENT_WATCH_SOURCES/);
});
test("No third-party unofficial links are rendered on the TV pages",()=>{
  for(const source of [guide,perMatch]){
    assert.doesNotMatch(source,/watch-sources|luna-soccer|futbolenvivoargentina|jogosdehojenatv|livesoccertv|wheresthematch/i);
  }
  assert.match(perMatch,/Plataformas oficiales para consultar/);
});
test("Official guide preserves selected country and competition",()=>{
  assert.match(guide,/guide\[country\]\?\.\[category\]/);
  assert.match(guide,/setCountry\(e\.currentTarget\.value as Country\)/);
  assert.match(guide,/setCategory\(e\.currentTarget\.value as Category\)/);
});
