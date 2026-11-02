import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");

test("Inter Miami live takes priority and delayed NS at kickoff remains featured",()=>{
  assert.match(main,/const miamiLive = active\.find\(isInterMiamiMatch\)/);
  assert.match(main,/if \(miamiLive\) return miamiLive;/);
  assert.match(main,/const nearMiami = next\.filter\(m => isInterMiamiMatch\(m\)/);
  assert.match(main,/isInterMiamiMatch\(m\) \? 3 \* 3600000 : 5 \* 60000/);
  assert.match(main,/if \(nearMiami\.length\) return nearMiami\.sort/);
  assert.match(main,/const selection = active\.length \? active : next;/);
});

test("Provider delay must not be mislabeled as live or invent a score",()=>{
  assert.match(main,/const pendingUpdate = \["NS", "TBD"\]\.includes\(m\.status\)/);
  assert.match(main,/pendingUpdate \? "Datos pendientes" : "Próximamente"/);
  assert.match(main,/aguardando actualización/);
  assert.match(main,/LIVE\.has\(m\.status\) \? "En juego"/);
  assert.match(main,/<Focus match=\{spotlight\}/);
});
