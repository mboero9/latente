import test from "node:test";
import assert from "node:assert/strict";
import { US_PLAYOFF_2026 } from "../src/us-playoff-data.ts";

test("MLB 2026: 11 completed series, correct World Series and progression",()=>{
 const edition=US_PLAYOFF_2026.mlb;
 assert.equal(edition.champion,"Milwaukee Brewers");
 assert.equal(edition.runnerUp,"Tampa Bay Rays");
 assert.deepEqual([edition.final.wins,edition.final.losses],[4,1]);
 assert.deepEqual(edition.sides.map(side=>side.rounds.map(r=>r.series.length)),
   [[2,2,1],[2,2,1]]);
 for(const side of edition.sides){
   const [wc,ds,cs]=side.rounds;
   for(const winner of wc.series.map(s=>s.winner))
     assert.ok(ds.series.some(s=>s.winner===winner||s.loser===winner));
   for(const winner of ds.series.map(s=>s.winner))
     assert.ok(cs.series.some(s=>s.winner===winner||s.loser===winner));
   assert.ok([edition.final.winner,edition.final.loser].includes(cs.series[0].winner));
 }
});
test("NHL 2025-26: all 15 series and consistent progression to Stanley Cup",()=>{
 const edition=US_PLAYOFF_2026.nhl;
 assert.equal(edition.champion,"Carolina Hurricanes");
 assert.equal(edition.runnerUp,"Vegas Golden Knights");
 assert.deepEqual([edition.final.wins,edition.final.losses],[4,2]);
 assert.deepEqual(edition.sides.map(side=>side.rounds.map(r=>r.series.length)),
   [[4,2,1],[4,2,1]]);
 for(const side of edition.sides){
   for(let round=1;round<side.rounds.length;round++){
     const advanced=new Set(side.rounds[round-1].series.map(s=>s.winner));
     for(const next of side.rounds[round].series){
       assert.ok(advanced.has(next.winner),next.winner+" didn't advance");
       assert.ok(advanced.has(next.loser),next.loser+" didn't advance");
     }
   }
   assert.ok([edition.final.winner,edition.final.loser].includes(side.rounds[2].series[0].winner));
 }
});
test("Every historical series has a decisive winner and nonduplicate teams",()=>{
 for(const edition of Object.values(US_PLAYOFF_2026)){
   for(const series of [edition.final,...edition.sides.flatMap(s=>s.rounds.flatMap(r=>r.series))]){
     assert.notEqual(series.winner,series.loser);
     assert.ok(series.wins>series.losses);
     assert.ok(series.losses>=0);
     assert.ok(series.wins<=4);
   }
 }
});
