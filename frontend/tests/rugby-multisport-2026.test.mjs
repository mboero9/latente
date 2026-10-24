import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=name=>readFileSync(new URL("../src/"+name,import.meta.url),"utf8");
test("home shows all-league rugby and upcoming motorsport from verified APIs",()=>{
 const code=source("multisport-home.tsx");
 assert.match(code,/\/api\/rugby\/dashboard/);
 assert.doesNotMatch(code,/rugbyUrba|rugbyChampionship/);
 assert.match(code,/\/api\/reference\/motogp/);
 assert.match(code,/\/api\/f1\/live-timing/);
 assert.match(code,/Próximas carreras y sesiones/);
 assert.match(code,/EN VIVO CONFIRMADO/);
 assert.match(code,/Horario oficial/);
 assert.match(code,/raceInProgress\.includes\(event\)/);
});
test("rugby has a real multi-league panel and opens on upcoming fixtures",()=>{
 const hub=source("rugby-hub.tsx");
 const summary=source("rugby-dashboard.tsx");
 assert.match(hub,/useState<"all" \| "past" \| "today" \| "future">\("future"\)/);
 assert.match(hub,/<RugbyDashboardPanel\/>/);
 assert.match(summary,/\/api\/rugby\/dashboard/);
 assert.match(summary,/data\?\.upcoming/);
 assert.match(summary,/data\.live/);
 assert.match(summary,/data\?\.tables/);
 assert.match(summary,/No se inventan partidos/);
});
