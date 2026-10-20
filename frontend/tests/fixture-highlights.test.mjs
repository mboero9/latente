import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixtureHighlightsHref } from '../src/fixture-highlights.ts';

test('finished games in all six continental cups have a direct recap link', () => {
  for (const league_id of [2,3,848,13,11,16]) {
    for (const status of ['FT','AET','PEN']) {
      assert.equal(fixtureHighlightsHref({id:7654321,league_id,status}),
        '#/match/7654321/highlights');
    }
  }
});

test('live, scheduled, interrupted and cancelled games never advertise postmatch highlights', () => {
  for (const status of ['NS','TBD','1H','HT','2H','ET','BT','P','LIVE','INT',
      'SUSP','PST','CANC','ABD','AWD','WO','BREAK','']) {
    assert.equal(fixtureHighlightsHref({id:123,league_id:2,status}),null,status);
  }
});

test('recap links stay within the requested cups and reject invalid fixture IDs', () => {
  for (const league_id of [128,39,253,906,14,99999]) {
    assert.equal(fixtureHighlightsHref({id:123,league_id,status:'FT'}),null);
  }
  for (const id of [0,-1,NaN,Infinity,2.5,Number.MAX_SAFE_INTEGER+1]) {
    assert.equal(fixtureHighlightsHref({id,league_id:13,status:'FT'}),null);
  }
});
