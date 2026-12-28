import { MARCA, ORIGEN, urlNota } from "./modelo.mjs";
import { esc } from "./graficas.mjs";

const inicio = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">';
const fin = "</urlset>";
const ventana = 48 * 3600;

// Una fila XML por artículo. El mismo contenido sirve para el sitio estático y para
// retirar notas al vencer en Railway, sin tener que ejecutar Node en producción.
export function sitemapNoticias(notas, ahora = Date.now()) {
  const hoy = Math.floor(ahora / 1000);
  const filas = [];
  const vistas = new Set();
  for (const n of notas) {
    const desde = Date.parse(n.publicado) / 1000;
    const hasta = desde + ventana;
    const url = ORIGEN + urlNota(n);
    if (!Number.isFinite(desde) || hasta <= hoy || vistas.has(url)) continue;
    vistas.add(url);
    const titulo = esc(n.titulo.replace(/\s+/gu, " ").trim());
    const xml = '  <url><loc>' + esc(url) + '</loc><news:news>' +
      '<news:publication><news:name>' + esc(MARCA) + '</news:name><news:language>' +
      esc(n.idioma) + '</news:language></news:publication>' +
      '<news:publication_date>' + esc(n.publicado) + '</news:publication_date>' +
      '<news:title>' + titulo + '</news:title></news:news></url>';
    filas.push({ desde, hasta, xml });
  }
  filas.sort((a, b) => b.desde - a.desde);
  const activas = filas.filter(f => f.desde <= hoy).slice(0, 1000);
  return {
    xml: [inicio, ...activas.map(f => f.xml), fin, ""].join("\n"),
    // Las líneas sin tabuladores son la cabecera y el cierre, siempre presentes.
    agenda: [inicio, ...filas.map(f => [f.desde, f.hasta, f.xml].join("\t")), fin, ""].join("\n"),
  };
}
