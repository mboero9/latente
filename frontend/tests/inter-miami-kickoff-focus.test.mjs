import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");

test("Inter Miami live takes priority and delayed NS at kickoff remains featured",()=>{
  assert.match(main,/const miamiLive = active\.find\(isInterMiamiMatch\)/);
  assert.match(main,/if \(miamiLive\) return miamiLive;/);
  assert.match(main,/const next = upcoming\.filter/);
  assert.match(main,/const isArgentineMarquee=\(m:Match\)=>/);
  assert.match(main,/const relevantLive = active\.filter\(m => focusPriority\(m\) >= 900\);/);
  assert.match(main,/const selection = relevantLive\.length \? relevantLive : next\.length \? next : active;/);
});

test("En foco strips accents only, keeping letters and digits for club and league matching",()=>{
  const line=main.split("const normalizeForFocus",2)[1].split(";",1)[0];
  assert.ok(line.includes('replace(/[\\u0300-\\u036f]/g, "")'),line);
  assert.ok(!line.includes("\\\\u0300"),line);
  const normalize=v=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/[^a-z0-9]+/g," ").trim();
  assert.equal(normalize("Boca Juniors"),"boca juniors");
  assert.equal(normalize("Atlético Madrid"),"atletico madrid");
  assert.equal(normalize("UEFA Champions League"),"uefa champions league");
});

test("Provider delay must not be mislabeled as live or invent a score",()=>{
  assert.match(main,/const pendingUpdate = \["NS", "TBD"\]\.includes\(m\.status\)/);
  assert.match(main,/pendingUpdate \? "Datos pendientes" : "Próximamente"/);
  assert.match(main,/aguardando actualización/);
  assert.match(main,/LIVE\.has\(m\.status\) \? "En juego"/);
  assert.match(main,/<Focus match=\{spotlight\}/);
});

test("Boca/River current fixtures are eligible during provider NS lag without faking LIVE",()=>{
  assert.match(main,/const isArgentineMarquee=\(m:Match\)=>/);
  assert.match(main,/m\.league_id===128/);
  assert.match(main,/const marqueeNearNow = next\.filter/);
  assert.match(main,/focusPriority\(marqueeNearNow\)>focusPriority\(strongestLive\)/);
  assert.match(main,/pendingUpdate \? "Datos pendientes" : "Próximamente"/);
});

test("En foco name fallback requires the right country for generic league names",()=>{
  const block=main.split("function focusPriority(m: Match): number {",2)[1].split("// Dar peso real",1)[0];
  assert.match(block,/const country = normalizeForFocus\(m\.league\.country \|\| ""\);/);
  assert.match(block,/\/premier league\/\.test\(league\) && country === "england"/);
  assert.match(block,/\/\^uefa champions league\/\.test\(league\)/);
  assert.match(block,/\/bundesliga\/\.test\(league\) && country === "germany"/);
  assert.match(block,/\/ligue 1\/\.test\(league\) && country === "france"/);
  assert.doesNotMatch(block,/\/premier league\/\.test\(league\) \? 1380/);
});
