import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseSeason, parseDetails, parseStandings, collectSnapshot } from "../scripts/refresh-colapinto.mjs";
import { lapMilliseconds, lapDifference, finishLabel, headToHead, ageAt } from "../src/f1-colapinto-data.ts";

const table=rows=>`<table><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const seasonHTML=(driver="colapinto")=>table([
  ['<a href="/en/results/2026/races/1298/mexico/race-result">Mexico</a>',"01 Nov","Alpine",driver==="colapinto"?"15":"17","0"],
  ['<a href="/en/results/2026/races/1299/brazil/race-result">Brazil</a>',"08 Nov","Alpine",driver==="colapinto"?"13":"14","0"],
]);
const standingsHTML=table([
  ["12",'<a href="/en/results/2026/drivers/FRACOL01/franco-colapinto">Franco Colapinto COL</a>',"ARG","Alpine","27"],
  ["10",'<a href="/en/results/2026/drivers/PIEGAS01/pierre-gasly">Pierre Gasly GAS</a>',"FRA","Alpine","42"],
]);
const raceHTML=table([
  ["13","43","Franco&nbsp;Colapinto COL","Alpine","70","+1 lap","0"],
  ["14","10","Pierre Gasly GAS","Alpine","70","+1 lap","0"],
]);
const lapsHTML=table([
  ["7","43","Franco Colapinto COL","Alpine","56","15:18:00","1:13.710","210.000"],
  ["15","10","Pierre Gasly GAS","Alpine","53","15:15:00","1:14.462","208.000"],
]);
const now=new Date("2026-11-10T12:00:00Z");
test("only completed same-season official results enter the comparison",()=>{
  const junk=table([
    ['<a href="https://evil.test/en/results/2026/races/1299/brazil/race-result">Bad</a>',"08 Nov","Alpine","1","25"],
    ['<a href="/en/results/2025/races/1299/brazil/race-result">Old</a>',"08 Nov","Alpine","1","25"],
    ['<a href="/en/results/2026/races/1301/qatar/race-result">Future</a>',"29 Nov","Alpine","1","25"],
  ]);
  const rows=parseSeason(seasonHTML()+junk,2026,now);
  assert.equal(rows.length,2);assert.equal(rows[1].name,"Brasil");assert.equal(rows[1].result.position,13);
});
test("unclassified and missing times never become zero or a finishing position",()=>{
  const rows=parseDetails(table([["NC","43","Franco Colapinto COL","Alpine","35","DNF","0"]]),"race");
  assert.equal(rows.colapinto.position,null);assert.equal(rows.colapinto.status,"DNF");assert.equal(rows.colapinto.laps,35);
  assert.equal(finishLabel(rows.colapinto),"Abandono");assert.equal(finishLabel(null),"—");
  assert.equal(lapMilliseconds(null),null);assert.equal(lapMilliseconds("+1 lap"),null);assert.equal(lapMilliseconds("1:99.000"),null);
});
test("driver number and name must agree; total points include the official championship",()=>{
  const mixed=table([["1","43","Pierre Gasly GAS","Alpine","71","1:20:00.000","25"]]);
  assert.deepEqual(parseDetails(mixed,"race"),{});
  assert.deepEqual(parseStandings(standingsHTML).colapinto,{position:12,points:27,team:"Alpine"});
});
test("lap chart uses comparable lap units and a negative delta means Colapinto is faster",()=>{
  const times=parseDetails(lapsHTML,"laps");
  assert.equal(lapMilliseconds(times.colapinto.fastest_lap),73710);
  assert.equal(lapDifference({colapinto:times.colapinto,gasly:times.gasly}),-.752);
  assert.equal(lapDifference({colapinto:times.colapinto,gasly:null}),null);
});
test("head to head excludes DNF/DNS and absent drivers, and age respects birthday",()=>{
  const results=[[13,14],[null,10],[15,17],[null,null],[9,null]].map(([a,b])=>({colapinto:{position:a},gasly:{position:b}}));
  assert.deepEqual(headToHead(results),{colapinto:2,gasly:0,compared:2});
  assert.equal(ageAt("2003-05-27",new Date("2026-05-26")),22);
  assert.equal(ageAt("2003-05-27",new Date("2026-05-27")),23);
});
test("refresh joins each race by ID, records official timing sources, and rejects a partial season",async()=>{
  const request=async url=>url.endsWith("/drivers")?standingsHTML:url.endsWith("/franco-colapinto")?seasonHTML():url.endsWith("/pierre-gasly")?seasonHTML("gasly"):url.endsWith("/fastest-laps")?lapsHTML:raceHTML;
  const data=await collectSnapshot({request,now});
  assert.equal(data.races.length,2);assert.equal(data.through,"2026-11-08");
  assert.equal(data.races[1].gasly.fastest_lap,"1:14.462");
  assert.match(data.races[1].fastest_laps_source,/1299\/brazil\/fastest-laps$/);
  await assert.rejects(collectSnapshot({request,now,previous:{season:2026,races:[1,2,3]}}),/Partial season/);
});
test("unavailable timing does not fabricate lap data and a failed classification cannot replace the snapshot",async()=>{
  const request=async url=>{
    if(url.endsWith("/fastest-laps"))throw Error("unavailable");
    return url.endsWith("/drivers")?standingsHTML:url.endsWith("/franco-colapinto")?seasonHTML():url.endsWith("/pierre-gasly")?seasonHTML("gasly"):raceHTML;
  };
  const data=await collectSnapshot({request,now});
  assert.equal(data.races[0].colapinto.fastest_lap,null);
  await assert.rejects(collectSnapshot({request:async()=>"<html>Unavailable</html>",now}),/Incomplete official/);
});
test("shipped snapshot has real source URLs, aligned dates, and no future race",()=>{
  const data=JSON.parse(readFileSync(new URL("../public/data/colapinto.json",import.meta.url))).data;
  assert.equal(data.version,1);assert.ok(data.races.length>=6);
  for(const r of data.races){
    assert.equal(new URL(r.source).hostname,"www.formula1.com");
    assert.ok(r.date<=data.updated_at.slice(0,10));
    assert.ok(r.colapinto.position===null||r.colapinto.position>0);
  }
  assert.equal(new Set(data.races.map(r=>r.id)).size,data.races.length);
});

test("complete comparison collects all GP timing and identifies additional pilots by surname",async()=>{
  const extended=raceHTML.replace('</tbody>',[
    ['1','3','Max Verstappen VER','Red Bull','71','1:20:00.000','25'],
    ['2','12','Kimi Antonelli ANT','Mercedes','71','+2.000s','18'],
    ['3','44','Lewis Hamilton HAM','Ferrari','71','+3.000s','15'],
    ['4','1','Lando Norris NOR','McLaren','71','+4.000s','12'],
  ].map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')+'</tbody>');
  const seen=[];
  const request=async url=>{seen.push(url);return url.endsWith('/drivers')?standingsHTML:url.endsWith('/franco-colapinto')?seasonHTML():url.endsWith('/pierre-gasly')?seasonHTML('gasly'):url.endsWith('/fastest-laps')?lapsHTML:extended;};
  const data=await collectSnapshot({request,now});
  assert.equal(data.races[0].comparisons.verstappen.position,1);
  assert.equal(data.races[0].comparisons.norris.time,'+4.000s');
  assert.equal(data.races[0].comparisons.norris.fastest_lap,null);
  for(const race of data.races)assert.ok(seen.includes(race.source));
});
