import {test} from "node:test";
import assert from "node:assert/strict";
import {priorityOfficialChannels} from "../src/official-broadcasters.ts";
import {readFileSync} from "node:fs";
const watch=readFileSync(new URL("../src/watch-guide.tsx",import.meta.url),"utf8");

test("verified listings cover main regional broadcasters without unlicensed streams",()=>{
 const cases=[
  ["AR","argentina",["TNT Sports Argentina","ESPN Premium","TyC Sports Play"]],
  ["BR","brasileirao",["Premiere / SporTV","Record","CazéTV","Prime Video"]],
  ["US","nba",["NBC / Peacock","ESPN / ABC","Prime Video"]],
  ["ES","laliga",["Movistar Plus+","DAZN"]],
  ["GB","premier-league",["Sky Sports","TNT Sports"]],
  ["DE","bundesliga",["Sky Sport / WOW","DAZN"]],
  ["FR","ligue1",["Ligue 1+"]],
  ["IT","champions",["Sky Sport / NOW","Prime Video"]],
  ["MX","champions",["Max","FOX Sports"]],
 ];
 for(const [country,sport,names] of cases){
  const results=priorityOfficialChannels(country,sport);
  for(const name of names) assert.ok(results.some(row=>row.name===name),country+" "+sport+" "+name);
  for(const row of results) {
    assert.equal(new URL(row.url).protocol,"https:");
    assert.ok(row.coverage && row.evidence);
  }
 }
});
test("no local rights invented for unsupported market/competition",()=>{
 assert.deepEqual(priorityOfficialChannels("BR","champions"),[]);
 assert.deepEqual(priorityOfficialChannels("BO","liga-mx"),[]);
});
test("official guide shows priority local options first and includes tennis",()=>{
 assert.match(watch,/priorityOfficialChannels\(country,category\)/);
 assert.match(watch,/\[\.\.\.verified,\.\.\.current,\.\.\.general\]/);
 assert.match(watch,/code:"tennis"/);
 assert.match(watch,/code:"brasileirao"/);
 assert.doesNotMatch(watch,/No oficiales|INDEPENDENT_WATCH_SOURCES/);
});
