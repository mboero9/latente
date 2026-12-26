import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isConfirmedLive, pickPriorityGame, liveGames, rugbyFeed, PRIORITY_LEAGUES } from "../src/live-priority-model.ts";
const main=readFileSync(new URL("../src/main.tsx", import.meta.url),"utf8");
const widget=readFileSync(new URL("../src/live-priority-widget.tsx", import.meta.url),"utf8");
const guide=readFileSync(new URL("../src/watch-guide.tsx", import.meta.url),"utf8");
test("Rugby remains available in the navigation without reinstating old home tables",()=>{
  assert.doesNotMatch(main,/RugbyHomeTables/);
  assert.match(main,/\.filter\(sport=>!\["volleyball","handball"\]\.includes\(sport\.slug\)\)/);
  assert.match(main,/LivePriorityWidget/);
});
test("The first game follows the eight-sport priority with fallback",()=>{
  const now=new Date("2026-10-23T01:00:00Z");
  const game={id:"1",date:"2026-10-23T00:30:00Z",home:"Local",away:"Visitante",
    home_score:20,away_score:18,state:"in",completed:false};
  const order=["nba","rugby","mlb","nfl","tennis","nhl","hockey","boxing"];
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

const now=new Date("2026-12-19T14:00:00Z");
const game={id:"1234",date:"2026-12-19T13:30:00Z",home:"Local",away:"Visitante",
  home_score:0,away_score:0,state:"in",completed:false};
test("Every active sport is visible before a second NBA game, including separate hockey codes",()=>{
  const feeds={nba:{games:[game,game,{...game,id:"2"}]},nhl:{games:[game]}};
  const extra={hockey:{games:[game]},boxing:{games:[game]}};
  const list=liveGames(feeds,now,extra);
  assert.deepEqual(list.map(p=>p.key),["nba:1234","nhl:1234","hockey:1234","boxing:1234","nba:2"]);
  assert.match(guide,/code:"hockey",name:"Hockey sobre césped"/);
  assert.match(widget,/Evento siguiente/);
  assert.match(widget,/prefers-reduced-motion/);
});
test("Rugby only accepts current explicit live rows, never the recent or upcoming sections",()=>{
  const match={...game,state:undefined,live:true,home:"LOU Rugby",away:"RC Toulon",status:"1H"};
  const rugby=rugbyFeed({recent:[match],upcoming:[match],live:[
    {...match,live:false},{...match,completed:true},{...match,updated_at:"2026-12-19T13:40:00Z"},match,
  ]});
  assert.deepEqual(liveGames({rugby},now).map(p=>p.game.home),["LOU Rugby"]);
  assert.equal(liveGames({rugby},new Date("2026-12-21T18:30:00Z")).length,0);
  assert.equal(liveGames({rugby:rugbyFeed({recent:[match],upcoming:[match]})},now).length,0);
});
test("Fresh backup replaces a missing or delayed feed without duplicating the primary game",()=>{
  const observed={...game,date:undefined,id:"backup",observed_at:now.toISOString()};
  const backup={nfl:{games:[observed]}};
  assert.equal(liveGames({nfl:{games:[game]}},now,backup).length,1);
  assert.equal(liveGames({nfl:{games:[game]}},now,backup)[0].game.id,game.id);
  assert.equal(liveGames({nfl:{games:[{...game,delayed:true}]}},now,backup)[0].game.id,"backup");
  assert.equal(liveGames({},new Date(+now+181000),backup).length,0);
  assert.equal(liveGames({mlb:{games:[game],updated_at:"2026-12-19T12:00:00Z"}},now).length,0);
  assert.equal(liveGames({boxing:{games:[{...observed,state:"pre"}]}},now).length,0);
});

test("Rugby backup uses actual URC crests and never copies scores from old games",()=>{
  const logo="https://r2.thesportsdb.com/images/media/team/badge/zctq2h1552074123.png";
  const live={...game,home:"Ospreys",away:"Scarlets",league:"WORLD: United Rugby Championship",home_score:26,away_score:10};
  const backup={rugby:{games:[live]}};
  const result=liveGames({},now,backup)[0].game;
  assert.equal(result.home_logo,logo);
  assert.match(result.away_logo,/vtxpxp1453652163/);
  assert.equal(result.home_score,26);
  const old={...live,home:"Other club",away:"Scarlets",home_logo:logo,completed:true,state:"post"};
  const recovered=liveGames({rugby:rugbyFeed({recent:[old]})},now,{rugby:{games:[{...live,home:"Other club",home_score:2}]}})[0].game;
  assert.equal(recovered.home_logo,logo);
  assert.equal(recovered.home_score,2);
});
