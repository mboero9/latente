import test from 'node:test';
import assert from 'node:assert/strict';
import { SUDAMERICANA_FINAL as final, finalState, finalTimeline, finalEventLabel } from '../src/sudamericana-final-model.ts';
import { verifiedShootout } from '../src/penalty-score.ts';

const kickoff = final.kickoff;
const match = (status, extra = {}) => ({id:final.id,league_id:11,home:{id:1062},away:{id:451},status,
  elapsed:null,extra:null,home_goals:null,away_goals:null,stale:false,updated_at:new Date(kickoff).toISOString(),score:{},...extra});

test('kickoff changes the layout while waiting for provider confirmation, never inventing a live score or minute', () => {
  assert.equal(finalState(match('NS'),kickoff-1).phase,'preview');
  const waiting=finalState(match('NS'),kickoff);
  assert.equal(waiting.phase,'waiting'); assert.equal(waiting.live,false); assert.equal(waiting.minute,null);
  assert.equal(finalState(null,kickoff).badge,'EN SEGUIMIENTO');
});
test('provider phases cover halftime, added time, extra time, interruption and finished penalties', () => {
  assert.equal(finalState(match('1H',{elapsed:45,extra:3}),kickoff).minute,'45+3′');
  assert.equal(finalState(match('HT'),kickoff).label,'Entretiempo');
  assert.equal(finalState(match('ET'),kickoff).label,'Alargue');
  assert.equal(finalState(match('INT'),kickoff).badge,'INTERRUMPIDO');
  const penalties=match('PEN',{score:{penalty:{home:4,away:5}}});
  assert.equal(finalState(penalties,kickoff).phase,'finished');
  assert.deepEqual(verifiedShootout(penalties),{home:4,away:5});
  assert.equal(verifiedShootout(match('P',{score:{penalty:{home:null,away:null}}})),null);
});
test('expired, malformed or explicitly stale snapshots never carry the live badge', () => {
  assert.equal(finalState(match('2H'),kickoff+120001).delayed,true);
  assert.equal(finalState(match('2H',{updated_at:'invalid'}),kickoff).badge,'ACTUALIZACIÓN DEMORADA');
  assert.equal(finalState(match('2H',{stale:true}),kickoff).badge,'ACTUALIZACIÓN DEMORADA');
  assert.equal(finalState(match('FT'),kickoff+300000).badge,'FINAL');
  assert.equal(finalState(match('2H',{id:1}),kickoff).live,false);
});
test('timeline deduplicates, keeps only the finalists and sorts added time without mutating provider data', () => {
  const event=(minute,extra,team_id=451)=>({minute,extra,team_id,player:'Jugador',assist:null,type:'Goal',detail:'Normal Goal'});
  const input=[event(45,1),event(12,null),event(45,3),event(45,1),event(70,null,999)];
  assert.deepEqual(finalTimeline(input).map(e=>[e.minute,e.extra]),[[45,3],[45,1],[12,null]]);
  assert.equal(input.length,5); assert.equal(input[0].extra,1);
  assert.equal(finalEventLabel({type:'Goal',detail:'Missed Penalty'}).label,'Penal no convertido');
  assert.equal(finalEventLabel({type:'Var',detail:'Goal cancelled'}).label,'Gol anulado por VAR');
  assert.equal(finalEventLabel({type:'Card',detail:'Second Yellow card'}).label,'Expulsión por doble amarilla');
});
