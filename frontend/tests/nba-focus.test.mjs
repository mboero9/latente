import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { liveGames, sameNBAEvent } from "../src/live-priority-model.ts";

const now = new Date("2027-01-01T22:25:00Z");
const preview = {id:"apisports-basketball-520008", home:"Washington Wizards", away:"San Antonio Spurs",
  date:"2027-01-01T22:00:00Z", state:"pre", home_score:null, away_score:null, updated_at:"2027-01-01T17:18:05Z"};
const observed = {id:"fs-nba-example", home:preview.home, away:preview.away, state:"in",
  home_score:19, away_score:21, observed_at:now.toISOString(), status_detail:"Cuarto 1"};
const picks = (game, backup=observed, time=now) =>
  liveGames({nba:{games:[game]}}, time, {nba:{games:[backup]}});

test("Wizards–Spurs uses one live observation instead of an old preview, then refreshes",()=>{
  assert.deepEqual(picks(preview).map(p=>p.game),[observed]);
  const next = new Date(+now+60_000);
  const update = {...observed,home_score:24,away_score:27,observed_at:next.toISOString()};
  assert.deepEqual(picks(preview,update,next).map(p=>p.game),[update]);
  assert.deepEqual(picks(preview,observed,new Date(+now+181_000)),[]);
});

test("the same game is identified across feeds but separate games are retained",()=>{
  assert.equal(sameNBAEvent(observed,preview),true);
  assert.equal(sameNBAEvent(observed,{...preview,home:preview.away,away:preview.home}),true);
  assert.equal(sameNBAEvent(observed,{...preview,away:"Detroit Pistons"}),false);
  assert.equal(sameNBAEvent(observed,{...preview,date:"2027-01-02T22:00:00Z"}),false);
  assert.equal(sameNBAEvent(observed,{...preview,date:"invalid"}),false);
  assert.equal(sameNBAEvent(observed,{id:observed.id}),true);
});

test("confirmed quarters and leaders use the same live row and a final ends the feature",()=>{
  const current = {...preview, state:"in", home_score:24,away_score:27,updated_at:now.toISOString(),
    nba:{home:{periods:[{period:1,points:24}],scorer:{name:"A",points:8}},away:{periods:[{period:1,points:27}]}}};
  assert.deepEqual(picks(current).map(p=>p.game),[current]);
  assert.deepEqual(picks({...current,state:"post",completed:true}),[]);
});

test("the home page has no independent daily NBA selection or repeated focus in the carousel",()=>{
  const source = file => readFileSync(new URL("../src/"+file,import.meta.url),"utf8");
  assert.doesNotMatch(source("share-actions.tsx"),/MobileNBADaily|mobile-nba-daily|scoreboard\/nba/);
  const main=source("main.tsx");
  assert.match(main,/liveSportGames\.shift\(\)/);
  assert.match(main,/NBAPeriodScores game=\{game\}/);
  assert.match(main,/NBAScoringLeaders game=\{game\}/);
  assert.match(source("multisport-home.tsx"),/sameNBAEvent\(focusedNBA,/);
});
