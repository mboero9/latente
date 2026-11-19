import test from 'node:test';
import assert from 'node:assert/strict';
import { selectDailyNBA } from '../src/mobile-nba-model.ts';
const now = new Date('2026-11-19T00:45:00Z');
const game = (id, date, state = 'pre', completed = false) => ({id, date, state, completed, home:'Local', away:'Visitante', home_score:null, away_score:null});
test('prioritizes live over scheduled and final games', () => {
  assert.equal(selectDailyNBA([game('final','2026-11-18T23:00Z','post',true),game('next','2026-11-19T01:00Z'),game('live','2026-11-19T00:00Z','in')],now).id,'live');
});
test('uses the Argentina date after UTC midnight and ignores yesterday live games', () => {
  assert.equal(selectDailyNBA([game('old','2026-11-18T00:00Z','in'),game('today','2026-11-19T00:00Z')],now).id,'today');
});
test('chooses nearest tipoff and restores the agenda after all games finish', () => {
  assert.equal(selectDailyNBA([game('later','2026-11-19T02:00Z'),game('next','2026-11-19T01:00Z')],now).id,'next');
  assert.equal(selectDailyNBA([game('early','2026-11-18T20:00Z','post',true),game('late','2026-11-18T23:00Z','post',true)],now),undefined);
});
test('does not invent a game on an empty day or select invalid/canceled games', () => {
  assert.equal(selectDailyNBA([game('bad','invalid'),game('tomorrow','2026-11-20T00:00Z'),{...game('canceled','2026-11-19T01:00Z'),status_detail:'Canceled'}],now),undefined);
});
test('features New Orleans versus Detroit today even while another game is live', () => {
  const featured = {...game('401910013','2026-11-19T01:00Z'),home:'New Orleans Pelicans',away:'Detroit Pistons'};
  const other = game('live','2026-11-19T00:00Z','in');
  assert.equal(selectDailyNBA([other,featured],now).id,featured.id);
  assert.equal(selectDailyNBA([other,{...featured,state:'post',completed:true}],now).id,other.id);
});
test('keeps NBA while one game remains scheduled, then restores agenda', () => {
  const final = game('final','2026-11-19T00:00Z','post',true);
  const next = game('next','2026-11-19T02:00Z');
  assert.equal(selectDailyNBA([final,next],now).id,'next');
  assert.equal(selectDailyNBA([final,{...next,state:'post'}],now),undefined);
});
test('a live game crossing Argentine midnight stays until it finishes', () => {
  const midnight = new Date('2026-11-19T03:30Z');
  const live = game('late','2026-11-19T02:00Z','in');
  assert.equal(selectDailyNBA([live],midnight).id,'late');
  assert.equal(selectDailyNBA([{...live,completed:true}],midnight),undefined);
});
test('only canceled/postponed games and no-game days restore the agenda', () => {
  assert.equal(selectDailyNBA([],now),undefined);
  assert.equal(selectDailyNBA([{...game('delayed','2026-11-19T01:00Z'),status_detail:'Postponed'},game('final','2026-11-19T00:00Z','final')],now),undefined);
});
test('editorial pick expires the next Argentine day and does not hide the fallback if missing', () => {
  const next = new Date('2026-11-20T00:00Z');
  assert.equal(selectDailyNBA([game('401910013','2026-11-20T01:00Z'),game('live','2026-11-20T00:00Z','in')],next).id,'live');
  assert.equal(selectDailyNBA([game('live','2026-11-19T00:00Z','in')],now).id,'live');
});
