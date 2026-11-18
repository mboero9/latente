import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ads = readFileSync(new URL("../src/ads.tsx", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");

test("Smartlink is a single explicit Home-only placement", () => {
  assert.match(main, /!league && <AdsterraSmartlinkCard \/>/);
  assert.equal((main.match(/<AdsterraSmartlinkCard\b/g) || []).length, 1);
  assert.match(ads, /PUBLICIDAD · ENLACE PATROCINADO/);
  assert.match(ads, /Espacio de anunciantes/);
  assert.match(ads, /Ver publicidad/);
});

test("Smartlink uses provided Adsterra direct URL; outbound only by voluntary click", () => {
  assert.match(ads, /https:\/\/asiafilm\.org\/4\/cebab095831e25b3178d30a824b0aee1/);
  assert.match(ads, /target="_blank"/);
  assert.match(ads, /rel="sponsored nofollow noopener noreferrer"/);
  assert.match(ads, /onClick={recordSmartlinkOutboundClick}/);
  assert.doesNotMatch(ads, /window\.open\(ADSTERRA_HOME_SMARTLINK/);
  assert.doesNotMatch(ads, /location\.href\s*=\s*ADSTERRA_HOME_SMARTLINK/);
});

test("Outbound analytics require prior user consent", () => {
  assert.match(ads, /latente-cookie-preferences-v1/);
  assert.match(ads, /consent !== "all" && consent !== "analytics"/);
  assert.match(ads, /latente_smartlink_outbound_click/);
  assert.match(ads, /ad_placement_id: "32349276"/);
});

test("Smartlink keeps responsive dimensions and reduced-motion support", () => {
  assert.match(css, /\.latente-smartlink__cta/);
  assert.match(css, /@media \(max-width: 800px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
