import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=path=>readFileSync(new URL("../src/"+path,import.meta.url),"utf8");
test("F1 live panel renders only real active classifications",()=>{
 const page=source("f1-live-timing.tsx");
 assert.match(page,/if \(!homePlacement && \(!weekend \|\| weekend.session.status==="finished_window"/);
 assert.match(page,/Boolean\(data\?\.active && data\.drivers\?\.length\)/);
 assert.match(page,/\{verified&&<div class="f1-live-mini-table"/);
 assert.match(page,/!verified&&!published&&planned&&<div class="f1-live-mini-awaiting"/);
 assert.match(page,/sessionName\(weekend.next_session,t\)/);
 assert.match(page,/kind==="race"\?t.gap:t.fast/);
 assert.match(page,/\/api\/f1\/live-timing/);
 assert.match(page,/20000/);
 assert.match(page,/driver\.tyre/);
 assert.match(page,/driver\.in_pit/);
 assert.match(page,/driver\.interval/);
 assert.match(page,/driver\.gap/);
 assert.match(page,/driver\.lap_time/);
 assert.doesNotMatch(page,/Math\.random|mockData|placeholder.*drivers/i);
});
test("Home keeps focus/news/history in the rail and promotes the active F1 session above the main content",()=>{
 const main=source("main.tsx");
 const rail=main.split('aria-label="Resumen de la jornada e históricos"',2)[1].split("</aside>",1)[0];
 const order=['<Focus match={spotlight}', '<LatenteNews compact vertical />', 'class="f1-home-feature panel"',
   "<F1Champions compact/>","<CombatSportsPanel compact/>",'class="home-historics"',
   "<WorldScorersSection/>","<ClubHonours/>","<NationalHonours/>"];
 const positions=order.map(marker=>rail.indexOf(marker));
 assert.ok(positions.every(p=>p>=0),JSON.stringify(positions));
 assert.deepEqual(positions,[...positions].sort((a,b)=>a-b));
 assert.match(rail,/!league && <F1LiveTiming compact homePlacement="desktop"\/>/);
 assert.ok(rail.indexOf('<F1LiveTiming ')<rail.indexOf('<Focus match={spotlight}'));
});
test("F1 timing is tiny and responsive in the home rail",()=>{
 const css=source("f1-live-timing.css");
 assert.match(css,/\.f1-live-mini-row/);
 assert.match(css,/max-width:550px/);
 assert.match(css,/minmax\(0,1fr\)/);
});

test("F1 live module has its official logo and never mislabels scheduled sessions as live",()=>{
 const page=source("f1-live-timing.tsx");
 const css=source("f1-live-timing.css");
 assert.match(page,/<SportNavLogo slug="f1" fallback="F1"\/>/);
 assert.ok(page.includes('published?"f1-live-mini-status f1-live-mini-status--published"'));
 assert.match(page,/verified\?\(data\?\.state==="INTERRUPTED"\?t.interrupted:t.live\):/);
 assert.ok(page.includes("published?t.published:t.schedule"));
 assert.match(css,/\.f1-live-mini\{[\s\S]*?box-shadow:/);
 assert.match(css,/\.f1-live-mini-brand\s*\{/);
 assert.match(css,/\.f1-live-mini-status--live\{/);
 assert.match(css,/\.f1-home-feature\{/);
});

test("F1 post-session fallback never masquerades as live and always links official results",()=>{
 const page=source("f1-live-timing.tsx");
 assert.match(page,/const published=Boolean\(!verified && completed\?\.available/);
 assert.match(page,/published\?t\.published:t\.schedule/);
 assert.match(page,/\{published&&<div class="f1-live-mini-results"/);
 assert.match(page,/!verified&&!published&&planned/);
 assert.match(page,/completed\?\.official_url\|\|weekend\?\.official_schedule_source/);
 assert.match(page,/href="#\/sport\/f1"/);
 assert.match(page,/F1Portrait name=\{row.driver\}/);
 assert.match(page,/completed!\.kind==="qualifying"/);
 const css=source("f1-live-timing.css");
 assert.match(css,/\.f1-live-mini-status--published/);
 assert.match(css,/\.f1-live-mini-result-row/);
});


