import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BOXING_BODIES, BOXING_DIVISIONS, boxingWeightLimit,
  boxingSnapshotNeedsReview, selectBoxingHistory,
} from '../src/boxing-history-model.ts';

const json = name => JSON.parse(readFileSync(new URL('../src/' + name, import.meta.url), 'utf8'));
const snapshot = json('boxing-champions.json');
const archive = json('boxing-history-data.json');
const filters = { category: 'men', division: '', body: '', query: '', argentina: false };

test('title snapshots cover four bodies and distinguish vacant from absent titles', () => {
  assert.deepEqual([...new Set(snapshot.champions.map(row => row.body))].sort(), [...BOXING_BODIES].sort());
  const keys = new Set();
  for (const row of snapshot.champions) {
    const key = [row.category, row.division, row.body, row.title].join('/');
    assert.ok(!keys.has(key), key);
    keys.add(key);
    assert.ok(BOXING_DIVISIONS.some(division => division.id === row.division));
    assert.ok(['men', 'women'].includes(row.category));
    assert.ok(['champion', 'vacant'].includes(row.status));
    assert.equal(row.name === null, row.status === 'vacant');
    assert.ok(Date.parse(row.asOf) <= Date.parse(snapshot.checkedAt));
    const host = new URL(row.source).hostname.replace(/^www\./, '');
    assert.ok(['wbaboxing.com', 'wbcboxing.com', 'ibf-usba-boxing.com', 'wboboxing.com'].includes(host), host);
    assert.doesNotMatch(row.title, /interim|interino|gold|silver|regional|recess/i);
  }
  // These are different full-title classes; neither is an interim crown.
  const heavy = snapshot.champions.filter(row => row.category === 'men' && row.division === 'heavyweight' && row.body === 'AMB');
  assert.deepEqual(new Set(heavy.map(row => row.title)), new Set(['Súper', 'Regular']));
  assert.ok(snapshot.champions.some(row => row.status === 'vacant'));
  // An absent female full OMB welter record must not become a vacant full belt
  // just because the source displays a vacant INTERIM slot.
  assert.ok(!snapshot.champions.some(row => row.body === 'OMB' && row.category === 'women' && row.division === 'welterweight'));
});

test('historical filters combine gender, weight, body and accent-insensitive search', () => {
  const copy = JSON.stringify(archive);
  const rows = selectBoxingHistory(archive, { ...filters, division: 'super-flyweight', body: 'OMB', query: 'narvaez', argentina: true });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, 'Omar Narváez');
  assert.equal(rows[0].firstTitle, 2010);
  const women = selectBoxingHistory(archive, { ...filters, category: 'women', argentina: true });
  assert.ok(women.length > 0 && women.every(row => row.category === 'women' && row.country === 'Argentina'));
  assert.equal(selectBoxingHistory(archive, { ...filters, query: 'not-a-boxer' }).length, 0);
  assert.equal(JSON.stringify(archive), copy);
});

test('historical data covers each traditional male weight, with distinct multiweight crowns', () => {
  for (const division of BOXING_DIVISIONS.filter(item => item.id !== 'atomweight')) {
    assert.ok(archive.some(row => row.category === 'men' && row.division === division.id), division.id);
  }
  const crowns = selectBoxingHistory(archive, { ...filters, query: 'Maidana' });
  assert.deepEqual(crowns.map(row => row.division), ['super-lightweight', 'welterweight']);
  const castano = archive.find(row => row.name === 'Brian Castaño');
  assert.equal(castano.firstTitle, 2017); // Full crown promotion, not the 2016 interim belt.
  const seen = new Set();
  for (const row of archive) {
    const key = [row.category, row.division, row.name].join('/');
    assert.ok(!seen.has(key), key);
    seen.add(key);
    assert.ok(row.firstTitle >= 1850 && row.firstTitle <= Number(snapshot.checkedAt.slice(0, 4)));
    assert.equal(new URL(row.source).protocol, 'https:');
  }
});

test('freshness is measured by source review dates and catches invalid or future dates', () => {
  assert.equal(boxingSnapshotNeedsReview('2026-12-12', '2026-12-19'), false);
  assert.equal(boxingSnapshotNeedsReview('2026-12-12', '2026-12-20'), true);
  assert.equal(boxingSnapshotNeedsReview('2026-12-13', '2026-12-12'), true);
  assert.equal(boxingSnapshotNeedsReview('invalid', '2026-12-12'), true);
  assert.equal(boxingWeightLimit(BOXING_DIVISIONS.find(row => row.id === 'light-heavyweight')), '175 lb · 79,38 kg');
  assert.equal(boxingWeightLimit(BOXING_DIVISIONS[0]), 'Sin límite máximo');
});
