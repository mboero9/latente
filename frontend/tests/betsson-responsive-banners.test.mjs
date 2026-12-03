import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ads = readFileSync(new URL("../src/ads.tsx", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");

test("official mobile and desktop campaigns retain their independent tracking codes", () => {
  assert.match(ads, /c\.bannerflow\.net\/a\/6687b6185c0c75372b08a43f/);
  assert.match(ads, /media=208343&campaign=1/);
  assert.match(ads, /c\.bannerflow\.net\/a\/6a35541c1a5b863d11126646/);
  assert.match(ads, /media=210836&campaign=1/);
  assert.match(ads, /betssonCreatives\[variant\]/);
  assert.match(ads, /matchMedia\("\(max-width: 800px\)"\)/);
  assert.match(ads, /IntersectionObserver/);
});

test("banner is shared by Home and sports/league routes, not individual matches", () => {
  assert.match(main, /view !== "bet" && view !== "match" && <BetssonResponsiveBanner \/>/);
  assert.equal((main.match(/<BetssonResponsiveBanner \/>/g) || []).length, 2);
  assert.match(main, /!view \? \([\s\S]*?<BetssonResponsiveBanner \/>/);
  assert.match(main, /view !== "" && view !== "bet" && view !== "match"/);
  assert.doesNotMatch(main, /<BetssonMobileHomeBanner/);
});

test("raised ad surface has no white border or duplicate +18 top label", () => {
  const banner = ads.split("export function BetssonResponsiveBanner()", 2)[1];
  assert.ok(banner);
  assert.doesNotMatch(banner, /Publicidad · \+18/);
  assert.match(banner, /Jugá responsablemente\. Solo mayores de 18 años\./);
  assert.match(styles, /\.latente-ad--betsson\s*\{[\s\S]*?border: 0;/);
  assert.match(styles, /box-shadow:/);
});
