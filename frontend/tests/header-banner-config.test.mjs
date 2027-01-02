import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

for (const [width, height] of [[320, 50], [728, 90]]) {
  test(`Adsterra ${width}x${height} uses the public placement of its loader`, () => {
    const file = new URL(`../public/ads/adsterra-${width}x${height}.html`, import.meta.url);
    const html = readFileSync(file, "utf8");
    const placement = html.match(/data-placement="([a-f0-9]{32})"/)?.[1];
    assert.ok(placement);
    const loader = `src="https://czernik.org/22/${placement}"`;
    const init = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(init && html.indexOf(loader) > init.index);
    const window = {};
    const document = { getElementById: id => id === "adsterra-unit" ? { dataset: { placement } } : null };
    runInNewContext(init[1], { window, document }, { timeout: 1000 });
    assert.equal(window.atOptions.key, placement);
    assert.equal(window.atOptions.format, "iframe");
    assert.equal(window.atOptions.width, width);
    assert.equal(window.atOptions.height, height);
  });
}
