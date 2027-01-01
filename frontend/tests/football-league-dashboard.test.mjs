import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { availableFootballFeaturedLeagues, selectedFootballGroup } from "../src/football-featured-leagues.ts";
const main=readFileSync(new URL("../src/main.tsx",import.meta.url),"utf8");
const panel=readFileSync(new URL("../src/football-league-dashboard.tsx",import.meta.url),"utf8");
const styles=readFileSync(new URL("../src/football-league-dashboard.css",import.meta.url),"utf8");

test("football selectors show only synced leagues and keep Argentina before Europe and America",()=>{
  const shown=availableFootballFeaturedLeagues([
    {id:128,name:"Liga Profesional"},{id:39,name:"Premier League"},
    {id:140,name:"LaLiga"},{id:71,name:"Serie A Brasil"},
    {id:253,name:"MLS"},{id:13,name:"Copa Libertadores"},
  ]);
  assert.deepEqual(shown.map(g=>g.name),["Argentina","Europa","América"]);
  assert.deepEqual(shown[0].entries.map(x=>x.id),[128]);
  assert.deepEqual(shown[1].entries.map(x=>x.id),[39,140]);
  assert.deepEqual(shown[2].entries.map(x=>x.id),[71,253]);
  assert.ok(!shown.flatMap(g=>g.entries).some(x=>x.id===13));
  assert.deepEqual(availableFootballFeaturedLeagues([]),[]);
});
test("Argentina Clausura is preferred only when its phase is explicitly identified",()=>{
  assert.equal(selectedFootballGroup(["Apertura · A","Clausura · A"],"",true),"Clausura · A");
  assert.equal(selectedFootballGroup(["Apertura · A","Zona B"],"",true),"Zona B");
  assert.equal(selectedFootballGroup(["Zona A","Zona B"],"Zona B",true),"Zona B");
  assert.equal(selectedFootballGroup(["Apertura A","Clausura A"],"",false),"Apertura A");
});
test("Home keeps standings/scorers dashboard off the main column; separate routes use it",()=>{
  assert.ok(!main.includes("<FootballLeagueDashboard leagues={leagues} compact/>"));
  // La columna derecha de la portada conserva F1, combate e históricos.
  assert.ok(main.includes('class="home-historics"'));
  assert.ok(main.includes("<F1Champions compact/>"));
  assert.ok(main.includes("<CombatSportsPanel compact/>"));
  assert.equal(main.split("<MultisportHome focusedNBA={focusedNBA} />").length - 1, 2);
  assert.ok(main.includes('<F1LiveTiming compact homePlacement="desktop"/>'));
  assert.ok(main.includes('["/football/standings", "Posiciones fútbol"]'));
  assert.ok(main.includes('["/football/scorers", "Goleadores fútbol"]'));
  assert.ok(main.includes('view === "football" && (rawId==="standings"||rawId==="scorers")'));
  assert.ok(panel.includes('"/api/leagues/"+league.id+"/"+(view==="standings"?"standings":"scorers")'));
  assert.ok(panel.includes('result?.meta.provisional'));
  assert.ok(panel.includes('result?.meta.coverage===false'));
  assert.ok(panel.includes('standingGroups.map(name=>'));
  assert.ok(!panel.includes("Math.random"));
});
test("League tabs are interactive, pressed state is exposed, and mobiles scroll",()=>{
  assert.ok(panel.includes('aria-pressed={featured?.id===item.id}'));
  assert.ok(panel.includes('onClick={()=>setLeague(item.id)}'));
  assert.ok(panel.includes('aria-label="Elegir estadísticas de fútbol"'));
  assert.ok(styles.includes(".football-league-3d.active"));
  assert.ok(styles.includes("overflow-x:auto"));
  assert.ok(styles.includes("prefers-reduced-motion"));
  assert.ok(panel.includes("media.api-sports.io/football/leagues/"));
  assert.ok(panel.includes("onError={()=>setFailed(true)}"));
  assert.ok(panel.includes("<LeagueBadge id={item.id} label={item.label}/>"));
  assert.ok(!panel.includes("item.flag"));
  assert.ok(!styles.includes(".football-league-flag"));
});
