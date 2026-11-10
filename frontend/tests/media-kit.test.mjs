import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";

const read = path => readFile(new URL(path, import.meta.url), "utf8");
const source = await read("../public/media-kit.js");
const DAY = 86400000;
const NOW = Date.parse("2026-11-09T15:00:00Z");

function fakeElement(tag) {
  return {tag, className: "", textContent: "", hidden: false, children: [],
    appendChild(child) { this.children.push(child); return child; },
    replaceChildren(...nodes) { this.children = nodes; }};
}

function load({lang = "es", data} = {}) {
  const root = fakeElement("div");
  root.hidden = true;
  const fallback = fakeElement("p");
  const document = {
    documentElement: {getAttribute: () => lang},
    createElement: fakeElement,
    querySelector: selector => selector === "[data-media-kit]" ? root
      : selector === "[data-media-kit-fallback]" ? fallback : null,
  };
  const window = data === undefined ? {} : {fetch: async () => ({ok: true, json: async () => data})};
  vm.runInNewContext(source, {window, document, Intl, Date, Object, String, isFinite});
  return {api: window.LatenteMediaKit, root, fallback};
}

const valid = (extra = {}) => ({updated: "2026-11-01", period_days: 30,
  metrics: {monthly_users: 4200, monthly_pageviews: null, argentina_share: 61.5, unpaid_share: 48, instagram_followers: 1530, whatsapp_followers: null}, ...extra});

test("only real, dated and recent figures are published, in a fixed order", () => {
  const {api} = load();
  const kit = api.metrics(valid(), NOW);
  assert.deepEqual(Array.from(kit.items, item => item.id), ["monthly_users", "argentina_share", "unpaid_share", "instagram_followers"]);
  assert.equal(kit.items.find(item => item.id === "argentina_share").percent, true);
  assert.equal(kit.items.find(item => item.id === "instagram_followers").source, "Instagram");
  assert.equal(kit.period, 30);
});

test("undated, future, stale or impossible dates publish nothing", () => {
  const {api} = load();
  assert.equal(api.metrics(valid({updated: null}), NOW), null);
  assert.equal(api.metrics(valid({updated: "2026-02-30"}), NOW), null);
  assert.equal(api.metrics(valid({updated: "09/11/2026"}), NOW), null);
  assert.equal(api.metrics(valid({updated: "2026-11-20"}), NOW), null);
  assert.equal(api.metrics(valid({updated: "2026-08-01"}), NOW), null);
  assert.ok(api.metrics(valid({updated: "2026-08-12"}), NOW));
  assert.equal(api.metrics(valid({period_days: 0}), NOW), null);
  assert.equal(api.metrics(null, NOW), null);
});

test("invalid values are dropped instead of being shown", () => {
  const {api} = load();
  const kit = api.metrics(valid({metrics: {monthly_users: "4200", monthly_pageviews: -3, argentina_share: 140,
    unpaid_share: Number.NaN, instagram_followers: 10.5, whatsapp_followers: 0}}), NOW);
  assert.deepEqual(Array.from(kit.items, item => [item.id, item.value]), [["whatsapp_followers", 0]]);
  assert.equal(api.metrics(valid({metrics: {monthly_users: null}}), NOW), null);
});

test("the published data file holds only known figures, each empty or valid", async () => {
  const data = JSON.parse(await read("../public/audiencia.json"));
  const known = ["monthly_users", "monthly_pageviews", "argentina_share", "unpaid_share", "instagram_followers", "whatsapp_followers"];
  assert.deepEqual(Object.keys(data.metrics).sort(), [...known].sort());
  const {api} = load();
  const filled = known.filter(id => data.metrics[id] !== null);
  if (filled.length) {
    const kit = api.metrics(data, Date.parse(data.updated + "T12:00:00Z"));
    assert.ok(kit, "a filled audiencia.json needs a valid 'updated' date and period");
    assert.deepEqual(Array.from(kit.items, item => item.id).sort(), filled.sort(), "every filled figure must be valid");
  } else {
    assert.equal(api.metrics(data, NOW), null);
  }
});

test("the page renders localized figures and hides the mail fallback", async () => {
  const today = new Date(Date.now() - DAY).toISOString().slice(0, 10);
  const {root, fallback} = load({lang: "es", data: valid({updated: today})});
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(root.hidden, false);
  assert.equal(fallback.hidden, true);
  const [list, note] = root.children;
  const stats = Array.from(list.children, box => Array.from(box.children, cell => cell.textContent));
  assert.deepEqual(stats[0], ["Usuarios", new Intl.NumberFormat("es-AR").format(4200), "Google Analytics 4"]);
  assert.equal(stats[1][1], new Intl.NumberFormat("es-AR", {style: "percent", maximumFractionDigits: 1}).format(0.615));
  assert.match(note.textContent, /^Actualizado el .+\. Datos de los últimos 30 días\.$/);
});

test("without figures the page keeps its fallback", async () => {
  const {root, fallback} = load({lang: "en", data: {updated: null, period_days: 30, metrics: {}}});
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(root.hidden, true);
  assert.equal(fallback.hidden, false);
});

test("advertising pages offer the mail contact and the audience block in every language", async () => {
  for (const path of ["../public/publicidad.html", "../public/en/publicidad.html", "../public/pt/publicidad.html"]) {
    const html = await read(path);
    assert.ok(html.includes('<script src="/media-kit.js" defer></script>'), path);
    assert.ok(html.includes("<div data-media-kit hidden></div>"), path);
    assert.ok(html.includes("data-media-kit-fallback"), path);
    assert.ok(html.includes('href="mailto:contacto@latente.cfd?subject='), path);
    assert.ok(html.includes('href="https://www.instagram.com/latente.cfd/"'), path);
    assert.ok(!html.includes("github.com/mboero9/latente/issues"), path);
  }
});

test("the home structured data links the site to its official social profiles", async () => {
  const html = await read("../index.html");
  const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1];
  const graph = JSON.parse(json)["@graph"];
  const organization = graph.find(node => node["@type"] === "Organization");
  const website = graph.find(node => node["@type"] === "WebSite");
  assert.ok(organization.sameAs.includes("https://www.instagram.com/latente.cfd/"));
  assert.equal(website.publisher["@id"], organization["@id"]);
  assert.equal(website.url, "https://latente.cfd/");
});
