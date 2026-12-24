import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ads = readFileSync(new URL("../src/ads.tsx", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");

const sponsors = readFileSync(new URL("../src/sponsor-banners.tsx", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the retired campaign has no loader, tracking, links or styles", () => {
  for (const source of [main, ads, styles, sponsors, html]) {
    assert.doesNotMatch(source, /betsson|bannerflow|\.bet\.ar\b|Jugá responsablemente/i);
  }
});

test("home and sports pages use the sponsor carousel directly, excluding match pages", () => {
  assert.match(main, /import \{ SponsorBanners \} from "\.\/sponsor-banners"/);
  assert.match(main, /class="latente-home-top-row">\s*<SponsorBanners \/>/);
  assert.match(main, /view !== "" && view !== "bet" && view !== "match" && <SponsorBanners \/>/);
  assert.equal((main.match(/<SponsorBanners \/>/g) || []).length, 2);
  assert.match(styles, /\.latente-home-top-row > \.sponsor-banners/);
});

test("sponsor links go directly to the current advertisers", () => {
  assert.match(sponsors, /https:\/\/estudiohasandallago\.com\.ar\//);
  assert.match(sponsors, /seatflipUrl\(language, "carrusel"\)/);
  assert.doesNotMatch(sponsors, /appes/i);
  assert.match(sponsors, /rel="noopener noreferrer sponsored"/);
  assert.doesNotMatch(sponsors, /createElement\(["']script["']\)|<iframe/);
});
