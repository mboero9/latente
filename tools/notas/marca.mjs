#!/usr/bin/env node
// node tools/notas/marca.mjs [carpeta]  → latente-news-claro.png, latente-news-oscuro.png y latente-news-barra.png (fondo transparente)
import { createServer } from "node:http";
import { createReadStream, existsSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const AQUI = dirname(fileURLToPath(import.meta.url)), destino = resolve(process.argv[2] || "."), ORIGINAL = join(AQUI, "../../frontend/public/latente-logo-3d.png");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".woff": "font/woff", ".png": "image/png" };
const base = process.env.PLAYWRIGHT_BROWSERS_PATH || "/opt/pw-browsers";
const chrome = [process.env.CHROME_BIN, ...(existsSync(base) ? readdirSync(base).sort().reverse().flatMap((d) => [join(base, d, "chrome-headless-shell-linux64/chrome-headless-shell"), join(base, d, "chrome-linux64/chrome")]) : []), "/usr/bin/google-chrome", "/usr/bin/chromium"].find((c) => c && existsSync(c));
const servidor = createServer((q, r) => { const ruta = decodeURIComponent(new URL(q.url, "http://x").pathname), f = ruta === "/logo-original.png" ? ORIGINAL : normalize(join(AQUI, ruta)); if ((f !== ORIGINAL && !f.startsWith(AQUI + "/")) || !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TIPOS[extname(f)] || "application/octet-stream" }); createReadStream(f).pipe(r); });
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const nav = await chromium.launch({ executablePath: chrome, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-proxy-server"] });
try {
  const pag = await nav.newPage();
  pag.on("pageerror", (e) => console.error("error:", e.message));

  await pag.goto(`http://127.0.0.1:${servidor.address().port}/marca.html`);
  await pag.waitForFunction(() => window.LISTO === true, null, { timeout: 15000 });
  for (const pieza of ["claro", "oscuro", "barra"]) {
    const { png, ...medidas } = await pag.evaluate((p) => (p === "barra" ? window.dibujarBarra() : window.dibujar(p)), pieza);
    writeFileSync(join(destino, `latente-news-${pieza}.png`), Buffer.from(png, "base64")); console.log(pieza, JSON.stringify(medidas));
  }
} finally { await nav.close(); servidor.close(); }
