import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INDEPENDENT_WATCH_SOURCES as sources, selectIndependentSources as select } from '../src/watch-sources.ts';

test('Selected country combines its local guides with international sources, without implying another market has local rights', () => {
  const argentina = select(sources, { country: 'AR', category: 'argentina' }).map(s => s.id);
  assert.deepEqual(argentina, ['luna-soccer', 'futbol-argentina', 'live-soccer-tv', 'wheresports']);
  const brazil = select(sources, { country: 'BR', category: 'libertadores' }).map(s => s.id);
  assert.ok(brazil.includes('futebol-brasil'));
  assert.ok(!brazil.includes('futbol-argentina'));
  assert.deepEqual(select(sources, { country: 'AU', category: 'champions' }).map(s => s.id), ['luna-soccer', 'live-soccer-tv', 'wheresports']);
});
test('Regional exploration reveals other markets while preserving the sport filter', () => {
  const europe = select(sources, { country: 'AR', category: 'premier-league', region: 'europe' });
  assert.equal(europe.length, 3);
  assert.ok(europe.every(s => s.region === 'europe'));
  assert.ok(select(sources, { country: 'AR', category: 'nba', region: 'all' }).every(s => !['luna-soccer', 'live-soccer-tv', 'futbol-argentina'].includes(s.id)));
  assert.equal(select(sources, { country: 'AR', category: 'f1-support', region: 'all' }).length, 0);
  assert.equal(select(sources, { country: 'AR', category: 'handball', region: 'all' }).length, 0);
  assert.ok(select(sources, { country: 'GB', category: 'cricket' }).some(s => s.id === 'wheresthematch'));
});
test('Search handles accents and whitespace, unknown categories stay empty, and source data is immutable through filtering', () => {
  const before = JSON.stringify(sources);
  assert.equal(select(sources, { country: 'AR', category: 'laliga', region: 'all', query: '  Espana  ' })[0].id, 'futbol-espana');
  assert.equal(select(sources, { country: 'AR', category: 'nba', region: 'all', query: 'Luna' }).length, 0);
  assert.equal(select(sources, { country: 'AR', category: 'unknown', region: 'all' }).length, 0);
  assert.equal(JSON.stringify(sources), before);
});
test('Luna is explicitly a scores app and all independent sources have distinct HTTPS destinations and declared markets', () => {
  const luna = sources.find(s => s.id === 'luna-soccer');
  assert.equal(luna.kind, 'scores');
  assert.equal(new URL(luna.url).hostname, 'play.google.com');
  assert.match(luna.description, /No se confirmó que ofrezca transmisiones/);
  assert.equal(new Set(sources.map(s => s.id)).size, sources.length);
  assert.equal(new Set(sources.map(s => s.url)).size, sources.length);
  for (const s of sources) {
    assert.equal(new URL(s.url).protocol, 'https:');
    assert.ok(s.market && s.description && s.sports.length);
    assert.equal(s.region === 'international', s.countries.length === 0);
  }
});
