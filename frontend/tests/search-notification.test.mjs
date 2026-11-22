import test from 'node:test';
import assert from 'node:assert/strict';
import { changedPageUrls } from '../scripts/build-search-notification.mjs';

test('unchanged builds do not resubmit the sitemap', () => {
  const pages = { 'https://latente.ar/': 'same', 'https://latente.ar/metodologia.html': 'same' };
  assert.deepEqual(changedPageUrls(pages, pages), []);
});

test('new, modified and removed pages are notified once', () => {
  assert.deepEqual(changedPageUrls(
    { 'https://latente.ar/': 'new', 'https://latente.ar/new.html': 'new' },
    { 'https://latente.ar/': 'old', 'https://latente.ar/old.html': 'old' }
  ), ['https://latente.ar/', 'https://latente.ar/new.html', 'https://latente.ar/old.html']);
});

test('previous manifests cannot introduce other hosts or hash/query URLs', () => {
  assert.deepEqual(changedPageUrls({}, {
    'https://example.org/': 'old', 'https://latente.ar/#/sport': 'old',
    'https://latente.ar/?spam=1': 'old', 'malformed': 'old'
  }), []);
});
