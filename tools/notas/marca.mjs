#!/usr/bin/env node
// node tools/notas/marca.mjs [carpeta]  → latente-news-claro.png y latente-news-oscuro.png (fondo transparente)
import { createServer } from "node:http";
import { createReadStream, existsSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const AQUI = dirname(fileURLToPath(import.meta.url)), destino = resolve(process.argv[2] || "."), [ANCHO, ALTO] = [1680, 330];
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".woff": "font/woff" };
const base = process.env.PLAYWRIGHT_BROWSERS_PATH || "/opt/pw-browsers";
const chrome = [process.env.CHROME_BIN, ...(existsSync(base) ? readdirSync(base).sort().reverse().flatMap((d) => [join(base, d, "chrome-headless-shell-linux64/chrome-headless-shell"), join(base, d, "chrome-linux64/chrome")]) : []), "/usr/bin/google-chrome", "/usr/bin/chromium"].find((c) => c && existsSync(c));
const servidor = createServer((q, r) => { const f = normalize(join(AQUI, decodeURIComponent(new URL(q.url, "http://x").pathname))); if (!f.startsWith(AQUI + "/") || !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TIPOS[extname(f)] || "application/octet-stream" }); createReadStream(f).pipe(r); });
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const nav = await chromium.launch({ executablePath: chrome, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-proxy-server"] });
try {
  const pag = await nav.newPage({ viewport: { width: ANCHO, height: ALTO } });
  pag.on("pageerror", (e) => console.error("error:", e.message));

  await pag.goto(`http://127.0.0.1:${servidor.address().port}/marca.html`);
  await pag.waitForFunction(() => window.LISTO === true, null, { timeout: 15000 });
  for (const tema of ["claro", "oscuro"]) {
    const r = await pag.evaluate(([t, a, b]) => window.dibujar(t, a, b), [tema, ANCHO, ALTO]);
    const png = await pag.evaluate(() => document.querySelector("canvas").toDataURL("image/png").split(",")[1]);
    writeFileSync(join(destino, `latente-news-${tema}.png`), Buffer.from(png, "base64")); console.log(tema, JSON.stringify(r));
  }
} finally { await nav.close(); servidor.close(); }
