import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSE, OPEN, fightView, showFight} from '../src/joshua-fury-model.ts';

const now = Date.parse('2026-12-12T01:40:00Z');
const base = {state:'waiting', checked_at:new Date(now).toISOString(), rounds:[]};
test('Cardiff crosses midnight UTC and then leaves the home page', () => {
  assert.equal(showFight(OPEN-1),false);
  assert.equal(showFight(now),true);
  assert.equal(showFight(CLOSE),false);
});
test('a clock cannot start rounds or declare a winner', () => {
  const view = fightView(now,base);
  assert.equal(view.onAir,false);
  assert.equal(view.latest,0);
  assert.equal(view.rounds.length,12);
  assert.equal(view.final,null);
  assert.equal(fightView(now + 180000,{...base,state:'on_air'}).onAir,false);
  assert.equal(fightView(now,{...base,state:'on_air'},true).delayed,true);
});
test('only complete independent scores yield an unofficial total', () => {
  const data = {...base, state:'reported',rounds:[{number:1, joshua:10,fury:9},{number:2,joshua:8,fury:10}]};
  assert.deepEqual(fightView(now,data).totals,{joshua:18,fury:19});
  assert.equal(fightView(now,data,true).latest,2);
  data.rounds.push({number:3,joshua:null,fury:null});
  assert.equal(fightView(now,data).totals.joshua,null);
  data.rounds.push({number:13,joshua:10,fury:10});
  assert.equal(fightView(now,data).latest,3);
});
