#!/usr/bin/env node
// Se ejecuta después de `vite build`. Escribe en dist las páginas de noticias, los resúmenes JSON y el sitemap.
//   node scripts/notas/construir.mjs --revisar   valida las notas sin escribir nada
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DEPORTES, IDIOMAS, ORIGEN, RAIZ, leerNotas, urlNota } from "./modelo.mjs";
import { paginaNota, paginasListado, paginasTemas, resumen } from "./paginas.mjs";
import { sitemapNoticias } from "./news-sitemap.mjs";
import { validarCupo } from "./cupo.mjs";

const { notas, errores } = leerNotas();
if (errores.length) { console.error("Notas con errores:\n- " + errores.join("\n- ")); process.exit(1); }
validarCupo(notas, RAIZ);
if (process.argv.includes("--revisar")) { console.log(`${notas.length} notas válidas.`); process.exit(0); }

const DIST = join(RAIZ, "dist"), mapa = [];
const escribir = (ruta, contenido) => { const a = join(DIST, ruta.endsWith("/") ? ruta + "index.html" : ruta); mkdirSync(dirname(a), { recursive: true }); writeFileSync(a, contenido); };
for (const idioma of Object.keys(IDIOMAS)) {
  const usados = Object.keys(DEPORTES).filter((d) => notas.some((n) => n.idioma === idioma && n.deporte === d));
  for (const p of [undefined, ...usados].flatMap((d) => paginasListado(idioma, notas, d))) { escribir(p.ruta, p.html); if (p.indexar) mapa.push([p.ruta, p.fecha]); }
  escribir(`/notas/${idioma}.json`, JSON.stringify(resumen(idioma, notas)));
}
for (const n of notas) { escribir(urlNota(n), paginaNota(n, notas)); mapa.push([urlNota(n), n.actualizado || n.publicado]); }
for (const p of paginasTemas(notas)) escribir(p.ruta, p.html);
const noticias = sitemapNoticias(notas);
escribir("/news-sitemap.xml", noticias.xml);
if (process.env.NEWS_SCHEDULE) writeFileSync(process.env.NEWS_SCHEDULE, noticias.agenda);
const sitemap = join(DIST, "sitemap.xml"), xml = readFileSync(sitemap, "utf8");
writeFileSync(sitemap, xml.replace("</urlset>", mapa.map(([r, f]) => `  <url><loc>${ORIGEN + r}</loc><lastmod>${f}</lastmod></url>\n`).join("") + "</urlset>"));
console.log(`Noticias: ${notas.length} notas y ${mapa.length} páginas en el sitemap.`);
