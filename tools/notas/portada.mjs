#!/usr/bin/env node
// node tools/notas/portada.mjs frontend/content/notas/es/mi-nota.json [...]   → frontend/public/images/notas/es/mi-nota.jpg
// node tools/notas/portada.mjs --faltan                                       → solo las notas que todavía no tienen portada
// node tools/notas/portada.mjs --prueba especificacion.json salida.jpg        → prueba una portada suelta
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, readdirSync, createReadStream, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = resolve(AQUI, "../..");
const NOTAS = join(RAIZ, "frontend/content/notas"), SALIDA = join(RAIZ, "frontend/public/images/notas");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff" };

function navegador() {
  const candidatos = [process.env.CHROME_BIN];
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || "/opt/pw-browsers";
  if (existsSync(base)) for (const d of readdirSync(base).sort().reverse()) candidatos.push(join(base, d, "chrome-headless-shell-linux64/chrome-headless-shell"), join(base, d, "chrome-linux64/chrome"));
  candidatos.push("/usr/bin/google-chrome", "/usr/bin/chromium");
  const ok = candidatos.find((c) => c && existsSync(c));
  if (!ok) throw new Error("No encontré Chromium. Definí CHROME_BIN con la ruta del navegador.");
  return ok;
}
function trabajos(args) {
  if (args[0] === "--prueba") return [{ spec: JSON.parse(readFileSync(args[1], "utf8")), salida: resolve(args[2]) }];
  const deNota = (ruta) => { const n = JSON.parse(readFileSync(ruta, "utf8")); return { spec: n.portada, salida: join(SALIDA, n.idioma, n.slug + ".jpg") }; };
  if (args[0] === "--faltan" || args[0] === "--todas") return ["es", "en", "pt"].flatMap((l) => existsSync(join(NOTAS, l)) ? readdirSync(join(NOTAS, l)).filter((f) => f.endsWith(".json")).map((f) => deNota(join(NOTAS, l, f))) : []).filter((t) => args[0] === "--todas" || !existsSync(t.salida));
  return args.map((a) => deNota(resolve(a)));
}

const lista = trabajos(process.argv.slice(2));
if (!lista.length) { console.log("No hay portadas para dibujar."); process.exit(0); }
const servidor = createServer((q, r) => {
  const ruta = decodeURIComponent(new URL(q.url, "http://x").pathname), archivo = normalize(join(RAIZ, ruta));
  if (!archivo.startsWith(RAIZ + "/") || !existsSync(archivo) || statSync(archivo).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TIPOS[extname(archivo)] || "application/octet-stream" }); createReadStream(archivo).pipe(r);
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const nav = await chromium.launch({ executablePath: navegador(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-proxy-server"] });
let fallas = 0;
try {
  const pag = await nav.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  pag.on("pageerror", (e) => { fallas++; console.error("error en la escena:", e.message); });
  await pag.goto(`http://127.0.0.1:${servidor.address().port}/tools/notas/escena.html`);
  await pag.waitForFunction(() => window.LISTO === true, null, { timeout: 60000 });
  for (const { spec, salida } of lista) {
    const t = Date.now(); await pag.evaluate((s) => window.dibujar(s), spec);
    mkdirSync(dirname(salida), { recursive: true });
    await pag.screenshot({ path: salida, type: "jpeg", quality: 84 });
    console.log(`${salida.replace(RAIZ + "/", "")} · ${Math.round(statSync(salida).size / 1024)} KB · ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
} finally { await nav.close(); servidor.close(); }
process.exit(fallas ? 1 : 0);
