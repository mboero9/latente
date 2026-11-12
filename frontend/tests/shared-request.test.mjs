import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sharedRequest } from '../src/shared-request.ts';

test('simultaneous widgets share a request but each can read its own body', async t => {
  let complete;
  const fetch = t.mock.method(globalThis, 'fetch', () => new Promise(resolve => { complete = resolve; }));
  const a = sharedRequest('/test/scores', new AbortController().signal);
  const b = sharedRequest('/test/scores', new AbortController().signal);
  assert.equal(fetch.mock.calls.length, 1);
  complete(new Response('{"score":2}'));
  assert.deepEqual(await (await a).json(), {score:2});
  assert.deepEqual(await (await b).json(), {score:2});
  const fresh = sharedRequest('/test/scores', new AbortController().signal);
  assert.equal(fetch.mock.calls.length, 2, 'a later poll must fetch fresh results');
  complete(new Response('{"score":3}'));
  assert.equal((await (await fresh).json()).score, 3);
});

test('leaving one widget does not abort the other', async t => {
  let complete;
  t.mock.method(globalThis, 'fetch', () => new Promise(resolve => { complete = resolve; }));
  const controller = new AbortController();
  const a = sharedRequest('/test/cancel', controller.signal);
  const b = sharedRequest('/test/cancel', new AbortController().signal);
  controller.abort();
  const rejected = assert.rejects(a, {name:'AbortError'});
  complete(new Response('ok'));
  await rejected;
  assert.equal(await (await b).text(), 'ok');
});

 test('failed requests are removed so a later attempt can recover', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {throw new Error('offline');});
  await assert.rejects(sharedRequest('/test/retry', new AbortController().signal), /offline/);
  fetch.mock.mockImplementation(async () => new Response('recovered'));
  assert.equal(await (await sharedRequest('/test/retry', new AbortController().signal)).text(), 'recovered');
  assert.equal(fetch.mock.calls.length, 2);
});
