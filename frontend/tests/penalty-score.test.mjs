import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifiedShootout } from '../src/penalty-score.ts';

const match = (status, home, away) => ({
  status, score: { penalty: { home, away } },
});

test('a verified shootout can be shown live and after the game', () => {
  assert.deepEqual(verifiedShootout(match('P', 3, 2)), { home: 3, away: 2 });
  assert.deepEqual(verifiedShootout(match('PEN', 5, 4)), { home: 5, away: 4 });
  assert.deepEqual(verifiedShootout(match('P', 0, 0)), { home: 0, away: 0 });
});

test('never invent shootout tallies or present regular-time scores as penalties', () => {
  for (const status of ['NS','1H','2H','ET','FT','AET']) {
    assert.equal(verifiedShootout(match(status, 3, 2)), null);
  }
  for (const [home,away] of [[null,2],[1,null],[-1,0],['3',2],[3.5,1]]) {
    assert.equal(verifiedShootout(match('PEN', home, away)), null);
  }
  assert.equal(verifiedShootout({status:'PEN',score:{}}), null);
});

test('home and focus show shootouts and provider-verified live incidents', () => {
  const main = readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
  const incidents = readFileSync(new URL('../src/live-incidents.tsx',import.meta.url),'utf8');
  assert.match(main,/Tanda de penales: \{shootout\.home\}/);
  assert.match(main,/incidents=\{incidentsByFixture\.get\(m\.id\)\}/);
  assert.match(main,/LiveIncidentStrip/);
  assert.match(incidents,/penalty_missed/);
  assert.match(incidents,/penal no convertido/);
});
