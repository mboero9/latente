#!/usr/bin/env node
// node tools/notas/instagram.mjs frontend/content/notas/es/mi-nota.json [carpeta]
// Prepara una nota para Instagram: portada vertical (1080 × 1350), una placa por gráfica (tres como máximo),
// texto.txt con el posteo y alt.json con la descripción de cada imagen.
import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { esc, grafica } from "../../frontend/scripts/notas/graficas.mjs";
import { AUTOR, nombreDeporte } from "../../frontend/scripts/notas/modelo.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = resolve(AQUI, "../.."), MAXIMO = 2200;
const nota = JSON.parse(readFileSync(resolve(process.argv[2]), "utf8")), carpeta = resolve(process.argv[3] || join("/tmp/instagram", nota.slug));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff" };
const TEXTOS = { es: ["📊 La nota completa, con gráficos y fuentes: latente.ar/noticias", "✍️ Por", "Fuentes"], en: ["📊 Full story, with charts and sources: latente.ar/en/news", "✍️ By", "Sources"], pt: ["📊 A matéria completa, com gráficos e fontes: latente.ar/pt/noticias", "✍️ Por", "Fontes"] };

/** El posteo: título, bajada, los párrafos de la nota que entren, enlace, etiquetas, firma y fuentes. */
function texto(n) {
  const [enlace, por, fuentes] = TEXTOS[n.idioma], medios = [...new Set(n.fuentes.map((f) => f.medio))];
  const etiqueta = (s) => "#" + s.normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").map((p) => p[0].toUpperCase() + p.slice(1)).join("");
  const etiquetas = [...new Set([n.competicion, nombreDeporte(n.deporte, n.idioma), "Latente"].filter(Boolean).map(etiqueta))].join(" ");
  const cierre = [enlace, etiquetas, `${por} ${AUTOR}`, `${fuentes}: ${medios.join(", ")}`].join("\n\n"), partes = [n.titulo, n.bajada];
  for (const b of n.cuerpo) { if (b.tipo !== "p") continue; if ([...partes, b.texto, cierre].join("\n\n").length > MAXIMO) break; partes.push(b.texto.replace(/\*\*/g, "")); }
  return [...partes, cierre].join("\n\n");
}

/** Lo que se ve en cada imagen, para quien usa lector de pantalla. */
function descripciones(n, graficas) {
  const filas = (g) => g.filas?.map((f) => Array.isArray(f) ? f.join(", ") : `${f.nombre} ${f.rotulo ?? f.valor}`) || g.partes?.map((p) => `${p.nombre} ${p.rotulo}`) || g.items?.map((i) => `${i.valor} ${i.texto}`) || g.hitos?.map((h) => `${h.fecha}, ${h.titulo}`) || g.equipos?.map((e) => `${e.nombre} ${e.puntos}`) || [];
  return [[n.portada.titular.join(" "), n.portada.dato, n.portada.alt].filter(Boolean).join(". "), ...graficas.map((g) => `${g.titulo}: ${filas(g).join("; ")}.`)].map((t) => t.replace(/\s+/g, " ").slice(0, 1000));
}

const placa = (g, i, total) => `<!doctype html><html lang="es"><head><meta charset="utf-8">
<link rel="stylesheet" href="/tools/notas/node_modules/@fontsource/inter/latin.css"><link rel="stylesheet" href="/tools/notas/node_modules/@fontsource/inter/400.css"><link rel="stylesheet" href="/tools/notas/node_modules/@fontsource/inter/600.css"><link rel="stylesheet" href="/tools/notas/node_modules/@fontsource/inter/800.css"><link rel="stylesheet" href="/tools/notas/node_modules/@fontsource/anton/400.css">
<link rel="stylesheet" href="/frontend/public/noticias.css"><style>
html,body{width:1080px;height:1350px;overflow:hidden;margin:0}
body{position:relative;background:linear-gradient(180deg,#d3eafb 0%,#eef8ff 45%,#f6fbff 100%)}
#logo{position:absolute;left:62px;top:58px;height:78px}
#paso{position:absolute;right:66px;top:80px;font:800 30px/1 Inter;color:#51697e}
#caja{position:absolute;left:62px;right:62px;top:176px;bottom:126px;display:flex;align-items:center}
#caja .grafica{width:100%;margin:0;padding:22px 24px 16px;box-shadow:0 18px 50px #00335522;transform-origin:50% 50%}
.g-titulo{font:400 1.75rem/1.2 Anton;letter-spacing:.01em}.g-titulo small{font:500 .95rem/1.35 Inter;margin-top:6px}
.g-desliza{overflow:visible}
#firma{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;padding:0 62px;height:84px;background:#001a32;color:#fff;font:600 28px/1 Inter}
#firma b{font-weight:800}#firma i{color:#28b4ff;font-style:normal}</style></head><body>
<img id="logo" src="/tools/notas/logo.png" alt=""><span id="paso">${i} / ${total}</span><div id="caja">${grafica(g, nota.idioma)}</div>
<div id="firma"><span>Por <b>latente<i>.</i> news</b></span><span>${esc(TEXTOS[nota.idioma][0].split(": ").at(-1))}</span></div></body></html>`;

function navegador() {
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || "/opt/pw-browsers", lista = [process.env.CHROME_BIN];
  if (existsSync(base)) for (const d of readdirSync(base).sort().reverse()) lista.push(join(base, d, "chrome-headless-shell-linux64/chrome-headless-shell"), join(base, d, "chrome-linux64/chrome"));
  const ok = [...lista, "/usr/bin/google-chrome", "/usr/bin/chromium"].find((c) => c && existsSync(c));
  if (!ok) throw new Error("No encontré Chromium. Definí CHROME_BIN con la ruta del navegador.");
  return ok;
}

const graficas = nota.cuerpo.filter((b) => b.tipo === "grafica").slice(0, 3), total = graficas.length + 1;
mkdirSync(carpeta, { recursive: true });
const servidor = createServer((q, r) => {
  const ruta = decodeURIComponent(new URL(q.url, "http://x").pathname), k = ruta.match(/^\/placa-(\d)$/);
  if (k) { r.writeHead(200, { "Content-Type": "text/html" }); return r.end(placa(graficas[k[1]], Number(k[1]) + 2, total)); }
  const archivo = normalize(join(RAIZ, ruta));
  if (!archivo.startsWith(RAIZ + "/") || !existsSync(archivo) || statSync(archivo).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TIPOS[extname(archivo)] || "application/octet-stream" }); createReadStream(archivo).pipe(r);
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const nav = await chromium.launch({ executablePath: navegador(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-proxy-server"] });
let fallas = 0;
try {
  const pag = await nav.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 }), sitio = `http://127.0.0.1:${servidor.address().port}`;
  pag.on("pageerror", (e) => { fallas++; console.error("error:", e.message); });
  const guardar = async (i) => { const f = join(carpeta, `${i}.jpg`); await pag.screenshot({ path: f, type: "jpeg", quality: 90 }); console.log(`${f} · ${Math.round(statSync(f).size / 1024)} KB`); };
  await pag.goto(`${sitio}/tools/notas/escena.html?formato=vertical`);
  await pag.waitForFunction(() => window.LISTO === true, null, { timeout: 60000 });
  await pag.evaluate((s) => window.dibujar(s), nota.portada); await guardar(1);
  for (let i = 0; i < graficas.length; i++) {
    await pag.goto(`${sitio}/placa-${i}`); await pag.evaluate(() => document.fonts.ready);
    // La gráfica se dibuja como en un celular y se agranda hasta ocupar la placa.
    await pag.evaluate(() => { const c = document.getElementById("caja"), g = c.firstElementChild; let mejor = 1; for (let w = 380; w <= 760; w += 20) { g.style.width = w + "px"; g.style.flex = "none"; const z = Math.min(c.clientWidth / w, c.clientHeight / g.offsetHeight); if (z > mejor && g.scrollWidth <= w + 1) { mejor = z; g.dataset.w = w; } if (c.clientHeight / g.offsetHeight >= c.clientWidth / w) break; } const w = Number(g.dataset.w || 760); g.style.width = w + "px"; const z = Math.min(c.clientWidth / w, c.clientHeight / g.offsetHeight); c.style.justifyContent = "center"; g.style.zoom = z; });
    await guardar(i + 2);
  }
} finally { await nav.close(); servidor.close(); }
writeFileSync(join(carpeta, "alt.json"), JSON.stringify(descripciones(nota, graficas), null, 2)); writeFileSync(join(carpeta, "texto.txt"), texto(nota)); console.log(`${join(carpeta, "texto.txt")} · ${texto(nota).length} caracteres`);
process.exit(fallas ? 1 : 0);
