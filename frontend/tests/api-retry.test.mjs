import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('temporary Railway wake-up errors retry the same API URL for all users',()=>{
  const code=readFileSync(new URL('../src/api.ts',import.meta.url),'utf8');
  assert.match(code,/\[429, 502, 503, 504\]\.includes\(response\.status\)/);
  assert.match(code,/attempt < 4 && alive/);
  assert.match(code,/controller\.signal\.aborted/);
  assert.match(code,/\[1200, 2000, 3000\]/);
  assert.match(code,/const body = \(await response\.json\(\)\)/);
  // Never alter content or error handling for Google Ads crawlers.
  assert.doesNotMatch(code,/AdsBot-Google|Googlebot|navigator\.userAgent/);
});

test('HTTP 429 is retried with a bounded backoff and does not disable protections',()=>{
  const code=readFileSync(new URL('../src/api.ts',import.meta.url),'utf8');
  assert.match(code,/response\.headers\.get\("Retry-After"\)/);
  assert.match(code,/\[1200, 2400, 4800\]/);
  assert.match(code,/Math\.min\(8000, retryAfterSeconds \* 1000\)/);
  assert.match(code,/response\?\.status === 429/);
  assert.match(code,/attempt === 3/);
});
