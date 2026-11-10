import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {cafecitoUrl} from "../src/support-config.ts";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("the Cafecito button only links to a valid owner profile", () => {
  assert.equal(cafecitoUrl({cafecito_user: "latente"}), "https://cafecito.app/latente");
  assert.equal(cafecitoUrl({cafecito_user: " https://cafecito.app/latente_cfd/ "}), "https://cafecito.app/latente_cfd");
  for (const user of [null, "", "a", "../admin", "latente?x=1", "https://evil.example/latente", "..", 42]) {
    assert.equal(cafecitoUrl({cafecito_user: user}), null, String(user));
  }
  assert.equal(cafecitoUrl(null), null);
});

test("the published config is valid JSON and the footer renders the button", async () => {
  const config = JSON.parse(await read("../public/monetizacion.json"));
  assert.ok("cafecito_user" in config);
  assert.ok(config.cafecito_user === null || cafecitoUrl(config), "cafecito_user must be null or a valid username");
  const main = await read("../src/main.tsx");
  assert.ok(main.includes("<SupportLatente language={language}/>"));
});

import vm from "node:vm";
const recoSource = await read("../public/recomendados.js");
function recommendations() {
  const window = {};
  vm.runInNewContext(recoSource, {window, document: {}, URL, Object, Array});
  return window.LatenteRecomendados;
}

test("recommendations only publish complete Mercado Libre links", () => {
  const {items} = recommendations();
  const list = items({items: [
    {title: "Camiseta Argentina 2026", category: "Camisetas", note: "Versión hincha.", url: "https://mercadolibre.com/sec/1AbCdEf"},
    {title: "Paleta de pádel", url: "https://articulo.mercadolibre.com.ar/MLA-123-paleta"},
    {title: "Pelota", url: "https://meli.la/abc"},
    {title: "Falso", url: "https://mercadolibre.com.ar.evil.example/x"},
    {title: "Inseguro", url: "http://mercadolibre.com/sec/x"},
    {title: "Con usuario", url: "https://user:pass@mercadolibre.com/sec/x"},
    {title: "Otro sitio", url: "https://example.com/mercadolibre.com"},
    {title: "x", url: "https://mercadolibre.com/sec/x"},
    {url: "https://mercadolibre.com/sec/x"},
    null,
  ]});
  assert.deepEqual(Array.from(list, item => item.title), ["Camiseta Argentina 2026", "Paleta de pádel", "Pelota"]);
  assert.equal(list[0].category, "Camisetas");
  assert.equal(list[1].category, null);
  assert.deepEqual(Array.from(items(null)), []);
});

test("the recommendations page discloses affiliate links and stays out of search results", async () => {
  const data = JSON.parse(await read("../public/recomendados.json"));
  assert.ok(Array.isArray(data.items));
  assert.equal(recommendations().items(data).length, data.items.length, "every product in recomendados.json must be valid");
  const html = await read("../public/recomendados.html");
  assert.ok(html.includes('<meta name="robots" content="noindex,follow"/>'));
  assert.ok(html.includes("Enlaces de afiliado"));
  assert.ok(html.includes('<script src="/recomendados.js" defer></script>'));
  assert.ok(recoSource.includes('"sponsored noopener noreferrer"'));
  assert.ok(!(await read("../public/sitemap.xml")).includes("recomendados"));
});

import {existsSync} from "node:fs";
test("the services page is indexable, linked and shows real example cards", async () => {
  const html = await read("../public/servicios.html");
  assert.ok(html.includes('<meta name="robots" content="index,follow,max-image-preview:large"/>'));
  assert.ok(html.includes('href="mailto:contacto@latente.cfd?subject='));
  for (const image of html.matchAll(/src="(\/servicios\/[^"]+\.jpg)"/g)) {
    assert.ok(existsSync(new URL("../public" + image[1], import.meta.url)), image[1]);
  }
  assert.ok((await read("../public/sitemap.xml")).includes("<loc>https://latente.cfd/servicios.html</loc>"));
  assert.ok((await read("../public/publicidad.html")).includes('href="/servicios.html"'));
  assert.ok((await read("../src/main.tsx")).includes('<a href="/servicios.html">Servicios para ligas</a>'));
});
