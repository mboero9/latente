import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isConfirmedLive, pickPriorityGame, PRIORITY_LEAGUES } from "../src/live-priority-model.ts";
const main=readFileSync(new URL("../src/main.tsx", import.meta.url),"utf8");
const widget=readFileSync(new URL("../src/live-priority-widget.tsx", import.meta.url),"utf8");
const guide=readFileSync(new URL("../src/watch-guide.tsx", import.meta.url),"utf8");
test("Rugby remains available in the navigation without reinstating old home tables",()=>{
  assert.doesNotMatch(main,/RugbyHomeTables/);
  assert.match(main,/\.filter\(sport=>!\["volleyball","handball"\]\.includes\(sport\.slug\)\)/);
  assert.match(main,/LivePriorityWidget/);
});
test("A single confirmed game follows NBA, MLB, NFL, tennis, NHL priority with fallback",()=>{
  const now=new Date("2026-10-23T01:00:00Z");
  const game={id:"1",date:"2026-10-23T00:30:00Z",home:"Local",away:"Visitante",
    home_score:20,away_score:18,state:"in",completed:false};
  const order=["nba","mlb","nfl","tennis","nhl"];
  assert.deepEqual(PRIORITY_LEAGUES.map(l=>l.slug),order);
  const feeds=Object.fromEntries(order.map(slug=>[slug,{available:true,games:[{...game,id:slug}]}]));
  for(const slug of order){
    const picked=pickPriorityGame(feeds,now);
    assert.equal(picked.league.slug,slug);
    assert.equal(picked.game.id,slug);
    feeds[slug]={available:true,games:[]};
  }
  assert.equal(pickPriorityGame(feeds,now),null);
  assert.match(widget,/if\(!pick\) return null/);
  assert.match(widget,/game\.clock/);
});
test("Old, future, finished and unconfirmed games cannot claim the live card",()=>{
  const now=new Date("2026-10-23T01:00:00Z");
  const game={id:"1",date:"2026-10-23T00:30:00Z",home:"Local",away:"Visitante",
    home_score:20,away_score:18,state:"in",completed:false};
  assert.equal(isConfirmedLive(game,now),true);
  for(const patch of [{state:"pre"},{state:"post"},{completed:true},{date:"invalid"},
    {date:"2026-10-14T14:00:00Z"},{date:"2026-10-23T02:00:00Z"}])
    assert.equal(isConfirmedLive({...game,...patch},now),false);
  for(const patch of [{stale:true},{available:false}]){
    const result=pickPriorityGame({nba:{games:[game],...patch},nhl:{games:[game]}},now);
    assert.equal(result.league.slug,"nhl");
  }
});
test("The broadcaster directory keeps official sources in distinct branded cards",()=>{
  const card=readFileSync(new URL("../src/watch-platform-card.tsx",import.meta.url),"utf8");
  assert.match(guide,/WatchPlatformCard/);
  assert.match(card,/watch-official-app-icon/);
  assert.match(card,/watch-logo-link/);
  assert.match(guide,/CHAMPIONS_PARTNERS_2026/);
  assert.doesNotMatch(guide,/INDEPENDENT_WATCH_SOURCES/);
});
