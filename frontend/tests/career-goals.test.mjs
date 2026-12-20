import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ACTIVE_CAREER_BASELINES,verifiedCareerGoals,withImportedMessiGoals} from "../src/career-goals.ts";
import {LEGENDS,legendsWithCareerGoals,goalContributions,goalContributionsPerGame,goalsPerGame} from "../src/football-legends-data.ts";

const ledger=JSON.parse(readFileSync(new URL("../src/historical-verified-events.json",import.meta.url))).events;
const goal982=ledger.find(e=>e.player==="Cristiano Ronaldo" && e.verified_total===982);
const nextGoal={...goal982,event_id:"verified-next-match",date:"2026-10-29",verified_total:983};

test("the existing official Ronaldo goal reaches every legends view from the shared ledger",()=>{
  const goals=verifiedCareerGoals(ledger,"2026-10-27");
  assert.equal(goals["Cristiano Ronaldo"].goals,982);
  assert.equal(goals["Cristiano Ronaldo"].asOf,"23/10/2026");
  assert.equal(goals["Cristiano Ronaldo"].source,goal982.official_source);
  const legends=legendsWithCareerGoals(goals);
  const ronaldo=legends.find(p=>p.id==="cristiano");
  assert.equal(ronaldo.goals,982);
  assert.equal(ronaldo.goalsSource,goal982.official_source);
  assert.deepEqual(legends.filter(p=>!p.active),LEGENDS.filter(p=>!p.active));
  // Cards and every table row receive the same resolved player collection.
  const ui=readFileSync(new URL("../src/football-legends.tsx",import.meta.url),"utf8");
  assert.ok(!ui.includes("LEGENDS.map"));
  assert.equal((ui.match(/<TableMetric /g)||[]).length,
    (ui.match(/<TableMetric players=\{players\}/g)||[]).length);
  assert.ok(readFileSync(new URL("../src/world-scorers.tsx",import.meta.url),"utf8").includes("useCareerGoals()"));
});

test("a future verified goal updates both views without adding season totals or duplicates",()=>{
  const goals=verifiedCareerGoals([nextGoal,...ledger,nextGoal,goal982],"2026-10-30");
  assert.equal(goals["Cristiano Ronaldo"].goals,983);
  assert.equal(legendsWithCareerGoals(goals).find(p=>p.id==="cristiano").goals,983);
  assert.equal(ACTIVE_CAREER_BASELINES["Cristiano Ronaldo"].goals,981);
  assert.equal(LEGENDS.find(p=>p.id==="cristiano").goals,981);
});

test("invalid, old, future and unconfirmed ledger entries cannot inflate a career total",()=>{
  const invalid=[
    {...nextGoal,verified_total:1000}, {...nextGoal,goals:-1},
    {...nextGoal,goals:1.5}, {...nextGoal,date:"2026-02-31"},
    {...nextGoal,date:"2026-10-12"}, {...nextGoal,date:"2026-12-01"},
    {...nextGoal,official_source:"javascript:alert(1)"},
    {...nextGoal,official_source:"https://password@example.com/"},
    {...nextGoal,player:"toString"},
  ];
  for (const event of invalid) {
    assert.equal(verifiedCareerGoals([...ledger,event],"2026-10-30")["Cristiano Ronaldo"].goals,985);
  }
  // Removing an officially reassigned goal restores the dated baseline.
  assert.equal(verifiedCareerGoals([],"2026-10-30")["Cristiano Ronaldo"].goals,981);
});

test("29 October SPL hat-trick yields 985 in historical ranking and legends, without VAR disallowed goals",()=>{
  const goals=verifiedCareerGoals(ledger,"2026-10-30");
  const hattrick=ledger.find(e=>e.event_id==="spl-2026-10-29-al-nassr-al-kholood-cristiano-hattrick");
  assert.equal(hattrick.goals,3);
  assert.equal(hattrick.verified_total,985);
  assert.equal(goals["Cristiano Ronaldo"].goals,985);
  assert.equal(goals["Cristiano Ronaldo"].asOf,"29/10/2026");
  assert.equal(goals["Cristiano Ronaldo"].source,hattrick.official_source);
  assert.equal(legendsWithCareerGoals(goals).find(p=>p.id==="cristiano").goals,985);
  assert.equal(goals["Lionel Messi"].goals,936);
});

test("lagging Messi snapshots do not roll back verified goals and repeated totals are not summed",()=>{
  const goals=verifiedCareerGoals(ledger,"2026-10-27");
  for (const bad of [null,undefined,NaN,Infinity,25,934,"938",937.5])
    assert.equal(withImportedMessiGoals(goals,bad)["Lionel Messi"].goals,936);
  const updated=withImportedMessiGoals(goals,938);
  assert.equal(updated["Lionel Messi"].goals,938);
  assert.equal(withImportedMessiGoals(updated,938)["Lionel Messi"].goals,938);
  assert.equal(legendsWithCareerGoals(updated).find(p=>p.id==="messi").goals,938);
  assert.equal(goals["Lionel Messi"].goals,936);
});

test("fresh goals are never combined with stale appearance and assist counts",()=>{
  const ronaldo=legendsWithCareerGoals(verifiedCareerGoals(ledger,"2026-10-27"))
    .find(p=>p.id==="cristiano");
  assert.equal(ronaldo.matches,1340); // historical snapshot remains labelled
  assert.equal(ronaldo.assists,261);
  assert.equal(goalsPerGame(ronaldo),null);
  assert.equal(goalContributions(ronaldo),null);
  assert.equal(goalContributionsPerGame(ronaldo),null);
  const baseline=LEGENDS.find(p=>p.id==="cristiano");
  assert.equal(goalContributions(baseline),1242);
  assert.ok(goalsPerGame(baseline)>0);
});


test("both views refuse unverified API career totals and rely on the dated official ledger",()=>{
  const hook=readFileSync(new URL("../src/use-career-goals.ts",import.meta.url),"utf8");
  assert.ok(hook.includes("verifiedCareerGoals(historicalEvents.events)"));
  assert.ok(!hook.includes("withImportedMessiGoals("));
  assert.ok(!hook.includes("career_best_known"));
  assert.ok(!hook.includes("useApi("));
  const verified=verifiedCareerGoals(ledger,"2026-10-28");
  assert.equal(verified["Cristiano Ronaldo"].goals,982);
  assert.equal(verified["Lionel Messi"].goals,936);
  const legends=legendsWithCareerGoals(verified);
  assert.equal(legends.find(p=>p.id==="cristiano").goals,982);
  assert.equal(legends.find(p=>p.id==="messi").goals,936);
});

test("Messi 1 November MLS winner is recorded once and shared by historical and legends views",()=>{
  const winner=ledger.find(e=>e.event_id==="mls-2026-11-01-new-england-inter-miami-messi-83");
  assert.ok(winner);
  assert.equal(winner.goals,1);
  assert.equal(winner.date,"2026-11-01");
  assert.equal(winner.verified_total,937);
  assert.ok(winner.official_source.startsWith("https://www.intermiamicf.com/"));
  assert.equal(verifiedCareerGoals(ledger,"2026-10-31")["Lionel Messi"].goals,936);
  const goals=verifiedCareerGoals([...ledger,winner],"2026-11-02");
  assert.equal(goals["Lionel Messi"].goals,937);
  assert.equal(goals["Lionel Messi"].asOf,"01/11/2026");
  assert.equal(goals["Lionel Messi"].source,winner.official_source);
  assert.equal(goals["Cristiano Ronaldo"].goals,985);
  const legends=legendsWithCareerGoals(goals);
  assert.equal(legends.find(p=>p.id==="messi").goals,937);
  assert.equal(legends.find(p=>p.id==="cristiano").goals,985);
  assert.equal(goalsPerGame(legends.find(p=>p.id==="messi")),null);
  assert.equal(goalContributions(legends.find(p=>p.id==="messi")),null);
});

test("December career snapshots agree with deduplicated match goals",()=>{
 const totals=verifiedCareerGoals([...ledger,...ledger],"2026-12-20");
 const players=legendsWithCareerGoals(totals);
 for(const [id,goals,ga] of [["messi",937,1365],["cristiano",991,1253]]){
   const player=players.find(p=>p.id===id);
   assert.equal(player.goals,goals);
   assert.equal(goalContributions(player),ga);
 }
});
