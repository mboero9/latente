import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const read = path => readFileSync(resolve(root, path), "utf8");

test("all URLs submitted to the sitemap are actual static pages", () => {
  const sitemap = read("public/sitemap.xml");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x => x[1]);
  assert.ok(urls.length >= 12, "site should have substantial, accessible editorial pages");
  for (const value of urls) {
    const url = new URL(value);
    assert.equal(url.origin, "https://latente.ar");
    const path = url.pathname === "/" ? "index.html" :
      url.pathname.endsWith("/") ? "public" + url.pathname + "index.html" :
      "public" + url.pathname;
    assert.ok(existsSync(resolve(root, path)), "sitemap points to a missing file: " + value);
  }
});

test("home has verified publisher metadata and honest no-JS navigation", () => {
  const html = read("index.html");
  assert.match(html, /google-adsense-account/);
  assert.match(html, /ca-pub-9760821039036895/);
  assert.match(html, /<noscript>[\s\S]*?gu[ií]as[\s\S]*?<\/noscript>/i);
  const robots = read("public/robots.txt");
  assert.match(robots, /Sitemap: https:\/\/latente\.ar\/sitemap\.xml/);
  assert.doesNotMatch(robots, /^Disallow: \/$/m);
  assert.match(read("public/ads.txt"), /^google\.com, pub-9760821039036895, DIRECT,/);
});

test("external audit checks that missing HTML routes return real HTTP 404", () => {
  const audit = readFileSync(resolve(root, "../scripts/check_adsense_public.py"), "utf8");
  assert.match(audit, /__adsense-audit-nonexistent-page-2026\.html/);
  assert.match(audit, /\b404\b/);
  assert.match(read("src/main.tsx"), /const link = \(path: string\)/);
});

test("promedios article has sourced methodology and reproducible worked examples", () => {
  const html = read("public/analisis/promedios-descenso.html");
  for (const token of ["Ejemplo hipotético", "47 ÷ 33", "49 ÷ 35",
                       "50 ÷ 34", "1,4706", "47 ÷ 34", "Asociación del Fútbol Argentino"]) {
    assert.ok(html.includes(token), token);
  }
  assert.ok(Math.abs(47/33 - 1.4242) < .0001);
  assert.ok(Math.abs(49/35 - 1.4) < .0001);
  assert.ok(Math.abs(50/34 - 1.4706) < .0001);
  assert.ok(Math.abs(47/34 - 1.3824) < .0001);
});


test("homepage SEO does not advertise retired gambling products", () => {
  const home = read("index.html");
  const app = read("src/main.tsx");
  const about = read("public/sobre-latente.html");
  const retired = /cuotas deportivas|apuestas online|betsson|bet365|betano|bookmakers|sportsbook/i;
  assert.doesNotMatch(home, retired);
  // Sponsor component names are not SEO metadata. Inspect the actual title
  // and description block so legitimate placements cannot cause a false fail.
  const metadata = app.match(/const title = [\s\S]*?document\.title = title;/)?.[0];
  assert.ok(metadata, "app title and description metadata must be present");
  assert.doesNotMatch(metadata, retired);
  assert.doesNotMatch(about, /cuotas o restricciones/i);
});
