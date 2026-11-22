import test from 'node:test';
import assert from 'node:assert/strict';
import {selectRaceFinish,resultTime,LAS_VEGAS_FINISH} from '../src/f1-race-finish-model.ts';

const result=(date,name='Another Grand Prix')=>({name,date,circuit:'Circuit',results:[1,2,3].map(position=>({position,driver:'Driver '+position,team:'Team',time:position===1?'1:30:00.000':'+5.000'}))});

test('a stale previous-race cache cannot hide the new finish; another season cannot show it',()=>{
  assert.equal(selectRaceFinish(2026,result('2026-11-08')).name,LAS_VEGAS_FINISH.name);
  assert.equal(selectRaceFinish(2025),null);
  const old=result('2025-11-23');
  assert.equal(selectRaceFinish(2025,old),old);
});
test('the next published race supersedes the editorial snapshot',()=>{
  const next=result('2026-11-29','Qatar Grand Prix');
  assert.equal(selectRaceFinish(2026,next),next);
  assert.equal(selectRaceFinish(2026,{...next,results:[]}).name,LAS_VEGAS_FINISH.name);
});
test('a partial same-race refresh keeps matching timing but never assigns an old gap to a changed position',()=>{
  const race={...LAS_VEGAS_FINISH,results:LAS_VEGAS_FINISH.results.map(row=>({...row,time:'—'}))};
  const saved=selectRaceFinish(2026,race);
  assert.equal(saved.results.find(row=>row.driver==='Franco Colapinto').time,'+7.955');
  const amended={...race,results:race.results.map(row=>row.driver==='Franco Colapinto'?{...row,position:7}:row)};
  assert.equal(selectRaceFinish(2026,amended).results.find(row=>row.driver==='Franco Colapinto').time,undefined);
});
test('unpublished totals never become fabricated race times',()=>{
  assert.equal(resultTime({position:1,driver:'Winner',team:'Team',time:null}),'Ganador');
  assert.equal(resultTime({position:6,driver:'Driver',team:'Team',time:'—'}),'Tiempo pendiente');
  assert.equal(resultTime({position:6,driver:'Driver',team:'Team',time:'+7.955'}),'+7.955 s');
});
