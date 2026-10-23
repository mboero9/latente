import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const src=(path)=>readFileSync(new URL("../src/"+path,import.meta.url),"utf8");
test("Sport panels explain provider rules without changing official points",()=>{
  const rules=src("competition-rules.tsx");
  const tables=src("main.tsx");
  const scoreboard=src("scoreboards.tsx");
  assert.match(rules,/SIMULACIÓN:/);
  assert.match(rules,/no modifica la tabla oficial/);
  assert.match(rules,/MatchDecisionNote/);
  assert.match(rules,/unified_3210/);
  assert.match(tables,/CompetitionRulesPanel/);
  assert.match(tables,/MatchDecisionNote match=\{m\}/);
  assert.match(scoreboard,/CompetitionRulesPanel sport=\{sport\}/);
});
