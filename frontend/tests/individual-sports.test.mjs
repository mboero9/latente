import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { INDIVIDUAL_SPORTS as data } from '../src/individual-sports-data.ts';
import { eventStatus,selectEvents,selectPlayers,rankingNeedsReview } from '../src/individual-sports-model.ts';
const readSource = name => fs.readFileSync(new URL('../../'+name,import.meta.url),'utf8');

test('Date-only event boundaries stay inclusive, without labelling tomorrow live',()=>{
 const event={start:'2026-10-26',end:'2026-11-01'};
 assert.equal(eventStatus(event,'2026-10-25'),'scheduled');
 assert.equal(eventStatus(event,'2026-10-26'),'in-progress');
 assert.equal(eventStatus(event,'2026-11-01'),'in-progress');
 assert.equal(eventStatus(event,'2026-11-02'),'finished');
});
test('Major and tour filters keep the four Slams and four golf majors distinct',()=>{
 for(const sport of Object.values(data)) {
  const major=selectEvents(sport.events,{scope:'major',today:'2026-10-19'});
  const tour=selectEvents(sport.events,{scope:'tour',today:'2026-10-19'});
  assert.equal(major.length,4);
  assert.equal(major.length+tour.length,sport.events.length);
  assert.ok(tour.every(e=>!e.major));
 }
 assert.equal(selectEvents(data.tennis.events,{scope:'tour',query:'masters 1000',today:'2026-10-19'}).length,9);
});
test('Calendar filters search accents, cross month boundaries and preserve the source collection',()=>{
 const original=data.tennis.events.map(e=>e.id).join(',');
 const upcoming=selectEvents(data.tennis.events,{phase:'upcoming',today:'2026-10-19'});
 assert.ok(upcoming.every(e=>e.end>='2026-10-19'));
 assert.equal(upcoming.at(-1).id,'finals');
 assert.equal(selectEvents(data.tennis.events,{query:'Paris',today:'2026-10-19'}).length,2);
 assert.equal(selectEvents(data.tennis.events,{scope:'major',phase:'upcoming',today:'2026-10-19'}).length,0);
 assert.equal(data.tennis.events.map(e=>e.id).join(','),original);
});
test('Player search and alphabetic sort retain original ranking positions',()=>{
 const original=data.tennis.players.map(p=>p.id).join(',');
 const alphabetic=selectPlayers(data.tennis.players,'','name');
 assert.equal(alphabetic[0].name,'Alejandro Davidovich Fokina');
 assert.equal(alphabetic[0].rank,13);
 assert.equal(selectPlayers(data.tennis.players,'Espana','rank').length,3);
 assert.equal(selectPlayers(data.tennis.players,'zzzz','rank').length,0);
 assert.equal(data.tennis.players.map(p=>p.id).join(','),original);
});
test('Each top 15 is unique, ordered and sourced; golf averages determine the ordering',()=>{
 for(const sport of Object.values(data)) {
  assert.equal(sport.players.length,15);
  assert.equal(new Set(sport.players.map(p=>p.id)).size,15);
  assert.equal(sport.players.map(p=>p.rank).join(','),Array.from({length:15},(_,i)=>i+1).join(','));
  assert.ok(sport.rankingDate<=sport.checkedAt);
  for(const p of sport.players) {
   assert.ok(p.name&&p.country&&p.points>0&&p.previous>0);
   assert.equal(new URL(p.profile).protocol,'https:');
   if(p.photo)assert.equal(new URL(p.photo).hostname,'a.espncdn.com');
  }
  for(const e of sport.events) {
   assert.ok(e.start<=e.end);
   assert.equal(new URL(e.source).protocol,'https:');
  }
 }
 assert.ok(data.golf.players.every((p,i,rows)=>p.average>0&&p.events>0&&(!i||rows[i-1].average>=p.average)));
});
test('A stale snapshot requests a weekly review instead of silently looking current',()=>{
 assert.equal(rankingNeedsReview('2026-10-15','2026-10-19'),false);
 assert.equal(rankingNeedsReview('2026-10-15','2026-10-23'),true);
 assert.equal(rankingNeedsReview('2026-10-18','2027-01-01'),true);
});
test('Golf follows Tennis and MLB sits beside NFL with every sport route available',()=>{
 const main=readSource('frontend/src/main.tsx');
 const order=main.match(/const SPORT_NAV_ORDER: string\[\] = \[([\s\S]*?)\];/)[1];
 assert.match(order,/"tennis", "padel", "motogp", "golf", "badminton", "cricket"/);
 assert.match(order,/"nfl", "mlb"/);
 assert.ok(!main.includes('.filter(sport => sport.slug !== "mlb")'));
 const other=readSource('frontend/src/other-sports.tsx');
 const catalog=readSource('frontend/src/sport-catalog.ts');
 for(const slug of ['f1','motogp','tennis','cricket','golf','badminton','nba','nfl','nhl','mlb','wnba','basketball'])
  assert.equal((catalog.match(new RegExp(`slug: "${slug}"`,'g'))||[]).length,1);
 assert.match(other,/IndividualSportPage key=\{slug\} slug=\{slug\}/);
});
