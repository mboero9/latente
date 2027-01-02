// Gráficas propias de las notas, dibujadas con HTML y SVG. Sin estilos en línea: la CSP alternativa no los permite.
import { IDIOMAS } from "./modelo.mjs";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const colorOk = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : null);
const muestra = (c) => `<svg class="g-muestra" width="12" height="12" aria-hidden="true"><rect width="12" height="12" rx="3" fill="${colorOk(c) || "currentColor"}"/></svg>`;
const claro = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] > .36; };

const DIBUJAR = {
  placa: (g) => `<img src="/images/notas/fotos/${esc(g.archivo)}" alt="${esc(g.alt)}" width="1280" loading="lazy" decoding="async"/>`,
  marcador: (g) => {
    const cols = g.parciales || [];
    return `<table class="g-marcador"><thead${cols.length ? "" : ' class="oculto"'}><tr><th scope="col"><span class="oculto">${esc(g.titulo)}</span></th>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}<th scope="col">${esc(g.total || "T")}</th></tr></thead><tbody>${g.equipos.map((q) => `<tr${q.gano ? ' class="gano"' : ""}><th scope="row">${muestra(q.color)}${esc(q.nombre)}</th>${cols.map((_, i) => `<td>${esc(q.parciales?.[i] ?? "")}</td>`).join("")}<td class="g-total">${esc(q.puntos)}</td></tr>`).join("")}</tbody></table>`;
  },
  barras: (g) => {
    const max = Math.max(...g.filas.map((f) => f.valor)) || 1;
    return `<ul class="g-barras${g.filas.some((f) => f.destacado) ? " con-destacado" : ""}">${g.filas.map((f) => `<li${f.destacado ? ' class="destacado"' : ""}><span class="g-nombre">${esc(f.nombre)}</span><span class="g-pista"><svg width="100%" height="18" aria-hidden="true" focusable="false"><rect class="${colorOk(f.color) ? "" : "g-relleno"}" x="-4" width="${(f.valor / max * 100).toFixed(2)}%" height="18" rx="4"${colorOk(f.color) ? ` fill="${f.color}"` : ""}/></svg></span><span class="g-valor">${esc(f.rotulo ?? f.valor)}</span></li>`).join("")}</ul>`;
  },
  tabla: (g) => `<div class="g-desliza" tabindex="0" role="region" aria-label="${esc(g.titulo)}"><table class="g-tabla"><thead><tr>${g.columnas.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${g.filas.map((f, i) => `<tr${g.destacadas?.includes(i) ? ' class="destacado"' : ""}>${f.map((c, j) => (j === (g.encabezado ?? 0) ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join("")}</tr>`).join("")}</tbody></table></div>`,
  cronologia: (g) => `<ol class="g-cronologia">${g.hitos.map((h) => `<li${h.destacado ? ' class="destacado"' : ""}><span class="g-fecha">${esc(h.fecha)}</span><strong>${esc(h.titulo)}</strong>${h.texto ? `<span>${esc(h.texto)}</span>` : ""}</li>`).join("")}</ol>`,
  cifras: (g) => `<dl class="g-cifras">${g.items.map((i) => `<div><dt>${esc(i.texto)}</dt><dd>${esc(i.valor)}</dd></div>`).join("")}</dl>`,
  proporcion: (g) => {
    const total = g.partes.reduce((a, p) => a + p.valor, 0); let x = 0;
    const colores = ["#0879b8", "#8fb4cc", "#c5d6e2"];
    return `<svg class="g-proporcion" width="100%" height="30" role="img" aria-label="${esc(g.partes.map((p) => `${p.nombre}: ${p.rotulo}`).join(", "))}">${g.partes.map((p, i) => {
      const w = p.valor / total * 100, c = colorOk(p.color) || colores[i % 3], pedazo = `<svg x="${x.toFixed(2)}%" width="${Math.max(0, w - (i < g.partes.length - 1 ? .5 : 0)).toFixed(2)}%" height="30"><rect width="100%" height="30" rx="5" fill="${c}"/>${w > 14 ? `<text x="10" y="20" fill="${claro(c) ? "#0b1a2b" : "#ffffff"}">${Math.round(w)}%</text>` : ""}</svg>`;
      x += w; return pedazo;
    }).join("")}</svg><ul class="g-leyenda">${g.partes.map((p, i) => `<li>${muestra(colorOk(p.color) || colores[i % 3])}<span>${esc(p.nombre)}</span><strong>${esc(p.rotulo)}</strong></li>`).join("")}</ul>`;
  },
};

export function grafica(g, idioma) {
  // El origen de los datos queda en el archivo de la nota; en la página solo va la fecha de corte, si la tiene.
  const t = IDIOMAS[idioma].t, corte = /,\s*((?:al|hasta|até|as of|through) .+)$/.exec(g.datos)?.[1];
  return `<figure class="grafica grafica-${esc(g.clase)}"><figcaption class="g-titulo">${esc(g.titulo)}${g.bajada ? `<small>${esc(g.bajada)}</small>` : ""}</figcaption>${DIBUJAR[g.clase](g)}<p class="g-pie">${esc(t.grafico)}${corte ? `, ${esc(corte)}` : ""}</p></figure>`;
}
