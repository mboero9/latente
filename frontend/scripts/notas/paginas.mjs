import { agruparTemas, rotulo, temasNota } from "./temas.mjs";
import { AUTOR, DEPORTES, IDIOMAS, MARCA, ORDEN, ORIGEN, POR_PAGINA, RAIZ, fotoNota, imagenNota, nombreDeporte, ordenPortada, rutaDeporte, urlNota } from "./modelo.mjs";
import { ICONOS } from "./iconos.mjs";
import { logoDeporte } from "./logos.mjs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { esc, grafica } from "./graficas.mjs";

// La versión cambia con el contenido, para que nadie vea páginas nuevas con estilos viejos guardados.
const conVersion = (a) => `/${a}?v=${createHash("md5").update(readFileSync(join(RAIZ, "public", a))).digest("hex").slice(0, 8)}`;
const ESTILOS = conVersion("noticias.css"), CODIGO = conVersion("noticias.js");
const ANUNCIOS = JSON.parse(readFileSync(join(RAIZ, "content/anuncios.json"), "utf8"));
/** Espacio de Google AdSense. Sin un número de bloque válido en content/anuncios.json no deja nada en la página. */
export const anuncio = (lugar, t, { cliente, espacios } = ANUNCIOS) => /^\d{8,12}$/.test(espacios[lugar] || "") && /^ca-pub-\d{16}$/.test(cliente)
  ? `<aside class="anuncio anuncio-${lugar}" aria-label="${esc(t.publicidad)}"><span>${esc(t.publicidad)}</span><ins class="adsbygoogle" data-ad-client="${cliente}" data-ad-slot="${espacios[lugar]}"></ins></aside>` : "";
export const icono = (n) => `<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n]}</svg>`;
const texto = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
export const fecha = (n, larga = true) => {
  const c = IDIOMAS[n.idioma], d = new Date(n.publicado);
  const dia = new Intl.DateTimeFormat(c.formato, { day: "numeric", month: larga ? "long" : "short", year: "numeric", timeZone: c.zona }).format(d);
  if (!larga) return dia;
  const hora = new Intl.DateTimeFormat(c.formato, { hour: "2-digit", minute: "2-digit", hourCycle: n.idioma === "en" ? "h12" : "h23", timeZone: c.zona }).format(d);
  return `${dia}, ${hora} (${c.t.hora})`;
};
/** «latente. news» con el punto celeste y la cursiva del logo. */
const autor = `<strong class="autor">${AUTOR.replace(/^(\w+)(\.) (\w+)$/, "$1<b>$2</b> <i>$3</i>")}</strong>`;
const paises = (n) => n.paises.map((p) => IDIOMAS[n.idioma].paises[p]).join(" · ");

const pieTextos = {
  es: { seguir: "Seguinos", secciones: "Secciones", deportes: "Deportes", institucional: "Institucional" },
  en: { seguir: "Follow us", secciones: "Sections", deportes: "Sports", institucional: "About us" },
  pt: { seguir: "Siga-nos", secciones: "Seções", deportes: "Esportes", institucional: "Institucional" },
};
const deportesPie = (idioma, notas) => ORDEN[idioma].filter((d) => notas.some((n) => n.idioma === idioma && n.deporte === d));
function marco({ idioma, ruta, titulo, descripcion, imagen, alt, tipo = "website", alternativas, datos, cuerpo, clase = "", robots = "index,follow,max-image-preview:large", extra = "", anuncios, deportes = [] }) {
  const c = IDIOMAS[idioma], t = c.t, url = ORIGEN + ruta, img = ORIGEN + (imagen || "/latente-logo-3d.png");
  return `<!doctype html>
<html lang="${c.html}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="theme-color" content="#eef8ff"/>
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}"/>
<meta name="robots" content="${robots}"/>
<link rel="canonical" href="${url}"/>
${alternativas ? Object.entries(alternativas).map(([l, r]) => `<link rel="alternate" hreflang="${IDIOMAS[l].html}" href="${ORIGEN + r}"/>`).join("\n") + "\n" : ""}<link rel="icon" href="/latente-mark.png?v=3"/>
<meta property="og:site_name" content="Latente"/>
<meta property="og:type" content="${tipo}"/>
<meta property="og:locale" content="${c.og}"/>
<meta property="og:title" content="${esc(titulo.replace(/ \| Latente(?: News)?$/, ""))}"/>
<meta property="og:description" content="${esc(descripcion)}"/>
<meta property="og:url" content="${url}"/>
<meta property="og:image" content="${img}"/>
<meta property="og:image:alt" content="${esc(alt || "Latente")}"/>
${imagen ? '<meta property="og:image:width" content="1280"/>\n<meta property="og:image:height" content="720"/>\n' : ""}<meta name="twitter:card" content="${imagen ? "summary_large_image" : "summary"}"/>
${extra}<script type="application/ld+json">${json(datos)}</script>
<script src="/theme.js"></script>
<link rel="stylesheet" href="${ESTILOS}"/>
<script src="/consent.js"></script>
<link rel="stylesheet" href="/consent.css"/>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-WGKG57N8FD"></script>
<script src="/google-tag.js"></script>
<meta name="google-adsense-account" content="ca-pub-9760821039036895"/>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9760821039036895" crossorigin="anonymous"></script>
<script src="/share-tools.js" defer></script>
<script src="${CODIGO}" defer></script>
</head>
<body class="${clase}">
<a class="saltar" href="#contenido">${esc(t.saltar)}</a>
${(anuncios || ANUNCIOS).adsterraArriba && !(anuncios || ANUNCIOS).espacios.arriba ? `<aside class="aviso-horizontal" hidden aria-label="${esc(t.publicidad)}"><span>${esc(t.publicidad)}</span></aside>` : anuncio("arriba", t, anuncios)}<header class="cabecera"><div class="cabecera-interior">
<div class="marcas"><a class="marca" href="/" aria-label="Latente"><img src="/images/brand/latente-logo-420.webp" width="150" height="50" alt="Latente"/></a><a class="marca-news" href="${c.base}" aria-label="${MARCA}"><img src="/images/brand/latente-news-barra.webp" width="57" height="50" alt="News"/></a></div>
<nav class="menu" aria-label="Latente"><a href="/">${esc(t.partidos)}</a><a href="/#/leagues">${esc(t.ligas)}</a><a href="/#/tv">${esc(t.ver)}</a><a href="/#/world-scorers">${esc(t.historico)}</a><a href="${c.base}" class="activa"${ruta === c.base ? ' aria-current="page"' : ""}>${esc(t.noticias)}</a></nav>
<div class="acciones"><select class="idioma" aria-label="${esc(t.idioma)}">${Object.entries(IDIOMAS).map(([l, x]) => `<option value="${l}" data-ruta="${x.base}"${l === idioma ? " selected" : ""}>${l.toUpperCase()}</option>`).join("")}</select><button type="button" class="tema" aria-label="${esc(t.tema)}"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/></svg></button></div>
</div></header>
<main id="contenido" tabindex="-1">
${cuerpo}
</main>
<footer class="pie">
<div class="pie-interior">
<div class="pie-redes">
<a class="pie-marca" href="${c.base}" aria-label="${MARCA}"><img src="/images/brand/latente-logo-420.webp" width="150" height="50" alt="Latente" loading="lazy"/><img src="/images/brand/latente-news-barra.webp" width="57" height="50" alt="News" loading="lazy"/></a>
<h2>${esc(pieTextos[idioma].seguir)}</h2>
<a class="pie-social" href="https://www.instagram.com/_latente.ar/" target="_blank" rel="noopener noreferrer" aria-label="Instagram @_latente.ar"><span class="pie-social-icono"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></span><span>@_latente.ar</span></a>
</div>
<div class="pie-enlaces"><h2>${esc(pieTextos[idioma].secciones)}</h2><nav aria-label="${esc(pieTextos[idioma].secciones)}"><a href="${c.base}">${MARCA}</a><a href="/">${esc(t.inicio)}</a><a href="/#/leagues">${esc(t.ligas)}</a><a href="/#/tv">${esc(t.ver)}</a><a href="/#/world-scorers">${esc(t.historico)}</a></nav></div>
${deportes.length ? `<div class="pie-enlaces pie-deportes"><h2>${esc(pieTextos[idioma].deportes)}</h2><nav aria-label="${esc(pieTextos[idioma].deportes)}">${deportes.map((d) => `<a href="${c.base}${rutaDeporte(d, idioma)}/">${esc(nombreDeporte(d, idioma))}</a>`).join("")}</nav></div>` : ""}
</div>
<div class="pie-institucional"><nav aria-label="${esc(pieTextos[idioma].institucional)}">${[t.sobre, t.metodologia, t.privacidad].map((x, i) => `<a href="${c.legales[i]}">${esc(x)}</a>`).join("")}</nav></div>
<section class="pie-causas"><h2>${esc(t.causas)}</h2><div class="causas" role="group" aria-label="${esc(t.causas)}">
<a href="https://vinculosinvisibles.ar/" target="_blank" rel="noopener noreferrer"><span class="causa-logo"><img src="/images/brand/vinculos-invisibles.svg" width="102" height="36" alt="Vínculos Invisibles" loading="lazy" decoding="async"/></span><span class="causa-texto">${esc(t.causaVinculos)}</span></a>
<a href="https://heardnothurt.org/" target="_blank" rel="noopener noreferrer"><span class="causa-logo causa-hnh"><img src="/images/brand/heardnothurt.png" width="100" height="21" alt="Heard Not Hurt" loading="lazy" decoding="async"/></span><span class="causa-texto">${esc(t.causaHnh)}</span></a>
</div></section>
<div class="pie-legal"><p>© ${new Date().getUTCFullYear()} Latente. ${esc(t.pie)}</p><p class="credito-clima">${esc(t.clima)}: <a href="https://api.met.no/" rel="noopener noreferrer">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener noreferrer">CC BY 4.0</a></p></div></footer>
</body></html>
`;
}

// Si el servidor de la foto no responde, noticias.js muestra la ilustración propia que va en data-respaldo.
const imagen = (n, foto, { medidas, carga }) => foto
  ? `<img${foto.retrato ? ' class="retrato"' : ""} src="${esc(foto.src)}"${foto.srcset ? ` srcset="${esc(foto.srcset)}" sizes="${medidas}"` : ""} width="${foto.ancho}" height="${foto.alto}" alt="${esc(foto.alt)}" data-respaldo="${imagenNota(n)}" data-alt="${esc(n.portada.alt)}"${carga}/>`
  : `<img src="${imagenNota(n)}" width="1280" height="720" alt="${esc(n.portada.alt)}"${carga}/>`;
const enlace = (url, t) => (url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>` : esc(t));

/** Reproductor local autorizado o YouTube oficial, sin reproducción automática. */
const video = (v, t, n) => v.archivo ? `<figure class="video video-local"><video controls playsinline preload="metadata" width="480" height="560" poster="${esc(imagenNota(n))}" aria-label="${esc(v.titulo)}"><source src="/videos/notas/${esc(v.archivo)}" type="video/mp4"/></video><figcaption>${esc(v.titulo)} · ${enlace(v.origen, v.canal)}</figcaption></figure>` : `<figure class="video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(v.youtube)}?rel=0&amp;playsinline=1" title="${esc(v.titulo)}" width="800" height="450" loading="lazy" allow="encrypted-media; fullscreen; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><figcaption>${esc(v.titulo)} ${enlace(`https://www.youtube.com/watch?v=${v.youtube}`, t.verVideo)}</figcaption></figure>`;

// Pieza de portada de diario: título, firma y foto. La foto queda al pie para que se alineen las de una misma fila.
function tarjeta(n, { principal = false, resumen: conResumen = principal, nivel = 2, medidas = "(max-width:600px) 50vw, 290px" } = {}) {
  const foto = fotoNota(n);
  return `<article class="tarjeta${principal ? " principal" : ""}"><a href="${urlNota(n)}"><div><h${nivel}>${esc(n.titulo)}</h${nivel}>${conResumen ? `<p class="resumen">${esc(n.bajada)}</p>` : ""}<p class="firma">${esc(IDIOMAS[n.idioma].t.por)} ${autor}<span>${esc(nombreDeporte(n.deporte, n.idioma))}</span></p></div><span class="imagen">${imagen(n, foto, { medidas: principal ? "(max-width:760px) 100vw, 740px" : medidas, carga: `${principal ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"` })}</span></a></article>`;
}

/** Reparte n notas en filas de 4, 3, 2 y 3 columnas, sin dejar nunca una sola colgada al final. */
export function filas(n) {
  const ritmo = [4, 3, 2, 3], r = [];
  while (n > 0) { let k = Math.min(ritmo[r.length % 4], n); if (n - k === 1) k = k > 2 ? k - 1 : n; r.push(k); n -= k; }
  return r;
}
const MEDIDAS = { 1: "(max-width:600px) 100vw, 560px", 2: "(max-width:600px) 100vw, 560px", 3: "(max-width:600px) 40vw, 370px", 4: "(max-width:600px) 50vw, 270px" };

/** Portada del diario: nota principal con dos al costado y, debajo, filas de distinto ancho. */
export function diario(notas, { guia = true, medio = "", despuesDeTres = "" } = {}) {
  let resto = notas, html = "";
  if (guia && notas.length >= 3) {
    html = `<div class="fila fila-guia">${tarjeta(notas[0], { principal: true })}<div class="lateral">${notas.slice(1, 3).map((n) => tarjeta(n, { medidas: "(max-width:760px) 100vw, 350px" })).join("")}</div></div>`;
    resto = notas.slice(3);
  }
  // Con el banner cuadrado, el segundo espacio de Google pasa a la siguiente fila.
  if (html && despuesDeTres) html += despuesDeTres;
  else if (html && resto.length) { html += medio; medio = ""; }
  for (const [i, k] of filas(resto.length).entries()) {
    // Cada cuatro filas, la de tres lleva la nota del medio más ancha, con el título centrado.
    const centro = k === 3 && i % 4 === 3;
    html += `<div class="fila fila-${k}${centro ? " fila-centro" : ""}">${resto.slice(0, k).map((n, x) => tarjeta(n, { medidas: MEDIDAS[k], resumen: k <= 2 || (centro && x === 1) })).join("")}</div>`;
    resto = resto.slice(k);
    if (resto.length) { html += medio; medio = ""; }
  }
  return html;
}

export function paginaNota(n, notas, anuncios) {
  const c = IDIOMAS[n.idioma], t = c.t, ruta = urlNota(n), url = ORIGEN + ruta, dep = nombreDeporte(n.deporte, n.idioma), rDep = c.base + rutaDeporte(n.deporte, n.idioma) + "/";
  const foto = fotoNota(n);
  const temas = temasNota(n);
  const perfil = c.legales[0] + "#redaccion";
  const cambio = n.actualizado && Date.parse(n.actualizado) > Date.parse(n.publicado) ? n.actualizado : null;
  const rotuloCambio = { es: "Actualizada", en: "Updated", pt: "Atualizada" }[n.idioma];
  const otras = notas.filter((x) => x.idioma === n.idioma && x.slug !== n.slug);
  const mas = [...otras.filter((x) => x.deporte === n.deporte).slice(0, 2), ...otras].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
  const datos = [{ "@context": "https://schema.org", "@type": "NewsArticle", headline: n.titulo, keywords: temas.map((x) => x.nombre), description: n.bajada, inLanguage: c.html, datePublished: n.publicado, dateModified: cambio || n.publicado, articleSection: dep, mainEntityOfPage: url, url, image: [...(foto ? [{ "@type": "ImageObject", url: foto.src.startsWith("/") ? ORIGEN + foto.src : foto.src, caption: foto.epigrafe, creditText: foto.credito || foto.autor, creator: { "@type": foto.propia ? "Organization" : "Person", name: foto.autor }, ...(foto.urlLicencia && { license: foto.urlLicencia }), ...(foto.pagina && { acquireLicensePage: foto.pagina }) }] : []), ORIGEN + imagenNota(n)], author: { "@type": "Organization", "@id": ORIGEN + "/#latente-news", name: AUTOR, url: ORIGEN + perfil, sameAs: "https://www.instagram.com/_latente.ar/" }, publisher: { "@type": "Organization", "@id": ORIGEN + "/#latente", name: "Latente", url: ORIGEN + "/", logo: { "@type": "ImageObject", url: ORIGEN + "/latente-logo-3d.png" } }, isAccessibleForFree: true },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [[MARCA, c.base], [dep, rDep], [n.titulo, ruta]].map(([name, r], i) => ({ "@type": "ListItem", position: i + 1, name, item: ORIGEN + r })) }];
  // El segundo anuncio va después de un párrafo, con texto antes y después.
  const corte = n.cuerpo.findIndex((b, i) => i >= 2 && b.tipo === "p" && i < n.cuerpo.length - 1);
  const cuerpo = `<article class="nota">
<nav class="migas" aria-label="${esc(t.noticias)}"><a href="${c.base}">${MARCA}</a><span aria-hidden="true">›</span><a href="${rDep}">${esc(dep)}</a></nav>
<header><p class="rubro">${icono(DEPORTES[n.deporte][0])}${esc(n.competicion || dep)}<span>${esc(paises(n))}</span></p><h1>${esc(n.titulo)}</h1><p class="bajada">${esc(n.bajada)}</p><p class="firma">${esc(t.por)} <a rel="author" href="${perfil}">${autor}</a> · <time datetime="${n.publicado}">${esc(fecha(n))}</time>${cambio ? ` · ${rotuloCambio} <time datetime="${esc(cambio)}">${esc(fecha({ ...n, publicado: cambio }))}</time>` : ""}</p></header>
<figure class="portada">${imagen(n, foto, { medidas: "(max-width:840px) 100vw, 800px", carga: ' fetchpriority="high"' })}<figcaption>${foto ? `<span class="credito">${esc(foto.epigrafe)}${foto.credito ? ` ${esc(t.foto)}: ${enlace(foto.pagina, foto.autor)}${foto.sitio ? ` / ${foto.sitio}` : ""}${foto.licencia ? `, ${enlace(foto.urlLicencia, foto.licencia)}` : ""}.` : ""}</span><span class="sin-foto">${esc(t.portada)}</span>` : esc(t.portada)}</figcaption></figure>
<div class="cuerpo">
${n.cuerpo.map((b, i) => (b.tipo === "p" ? `<p>${texto(b.texto)}</p>` : b.tipo === "h2" ? `<h2>${esc(b.texto)}</h2>` : b.tipo === "video" ? video(b, t, n) : grafica(b, n.idioma)) + (i === corte ? anuncio("medio", t, anuncios) : "")).join("\n")}
</div>
${n.idioma === "es" && n.preguntaInstagram ? `<aside class="seguir"><strong>${esc(n.preguntaInstagram)}</strong><a href="https://www.instagram.com/_latente.ar/" target="_blank" rel="noopener noreferrer">Respondé en Instagram · @_latente.ar</a></aside>` : ""}
${n.enlaces?.length ? `<aside class="seguir"><strong>${esc(t.seguir)}</strong>${n.enlaces.map((x) => `<a href="${esc(x.url)}">${esc(x.texto)}</a>`).join("")}</aside>` : ""}
<nav class="temas" aria-label="${rotulo[n.idioma]}"><h2>${rotulo[n.idioma]}</h2><div>${temas.map((x) => `<a rel="tag" href="${x.url}">${esc(x.nombre)}</a>`).join("")}</div></nav>
<div class="compartir" data-ruta="${ruta}" data-titulo="${esc(n.titulo)}" data-listo="${esc(t.copiado)}" hidden><button type="button" data-metodo="whatsapp">${esc(t.whatsapp)}</button><button type="button" data-metodo="copy">${esc(t.copiar)}</button><span role="status"></span></div>
</article>
${mas.length ? `<section class="mas"><h2>${esc(t.mas)}</h2><div class="fila fila-3">${mas.map((x) => tarjeta(x, { nivel: 3, medidas: MEDIDAS[3] })).join("")}</div></section>` : ""}`;
  return marco({ idioma: n.idioma, ruta, titulo: `${n.titulo} | Latente`, descripcion: n.bajada, imagen: imagenNota(n), alt: n.portada.alt, tipo: "article", datos, cuerpo, clase: "pagina-nota", anuncios, deportes: deportesPie(n.idioma, notas), extra: `<meta property="article:published_time" content="${n.publicado}"/>\n${cambio ? `<meta property="article:modified_time" content="${esc(cambio)}"/>\n` : ""}<meta name="author" content="${esc(AUTOR)}"/>\n` });
}

const logo = (d) => { const { src, forma, emoji } = logoDeporte(d); return `<span class="logo${src ? "" : " sin-logo"}${forma ? " " + forma : ""}" aria-hidden="true">${src ? `<img src="${esc(src)}" width="38" height="28" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"/>` : ""}<span>${emoji}</span></span>`; };

/** Listado de un idioma, completo o de un deporte, dividido en páginas. Devuelve [ruta, html, última fecha]. */
export function paginasListado(idioma, notas, deporte, anuncios) {
  const etiqueta = { es: "Publicidad", en: "Advertisement", pt: "Publicidade" }[idioma];
  const cuadrado = `<aside class="aviso-cuadrado" hidden aria-label="${etiqueta}"><span>${etiqueta}</span></aside>`;
  const c = IDIOMAS[idioma], t = c.t, todas = notas.filter((n) => n.idioma === idioma), propias = deporte ? todas.filter((n) => n.deporte === deporte) : ordenPortada(todas, idioma);
  const usados = ORDEN[idioma].filter((d) => todas.some((n) => n.deporte === d));
  const base = c.base + (deporte ? rutaDeporte(deporte, idioma) + "/" : ""), hojas = Math.max(1, Math.ceil(propias.length / POR_PAGINA)), dir = (i) => (i === 1 ? base : `${base}${c.pagina}/${i}/`);
  const nombre = deporte ? `${t.noticias}: ${nombreDeporte(deporte, idioma)}` : t.noticias;
  return Array.from({ length: hojas }, (_, k) => {
    const i = k + 1, lote = propias.slice(k * POR_PAGINA, i * POR_PAGINA), ruta = dir(i);
    const filtros = `<nav class="filtros" aria-label="${esc(t.filtrar)}"><a href="${c.base}"${deporte ? "" : ' aria-current="true"'}><span class="logo todos">${icono("todos")}</span>${esc(t.todas)}</a>${usados.map((d) => `<a href="${c.base}${rutaDeporte(d, idioma)}/"${d === deporte ? ' aria-current="true"' : ""}>${logo(d)}${esc(nombreDeporte(d, idioma))}</a>`).join("")}</nav>`;
    // La fecha sale de la nota más nueva; noticias.js la pone al día y completa el clima.
    const dia = new Intl.DateTimeFormat(c.formato, { day: "numeric", month: "long", year: "numeric", timeZone: c.zona }).format(new Date(todas[0]?.publicado || Date.now()));
    const cuerpo = `<header class="cabezal">${deporte ? "" : `<h1 class="oculto">${MARCA}</h1>`}<p class="edicion"><time data-formato="${c.formato}">${esc(dia)}</time><span class="clima" data-idioma="${idioma}" hidden></span></p></header>
${usados.length ? filtros : ""}${deporte ? `\n<h1 class="titulo-deporte">${esc(nombreDeporte(deporte, idioma))}</h1>` : ""}
${lote.length ? `<div class="diario">${diario(lote, { guia: i === 1, despuesDeTres: !deporte && i === 1 ? cuadrado : "", medio: anuncio("medio", t, anuncios) })}</div>` : `<p class="vacio">${esc(t.vacio)}</p>`}
${hojas > 1 ? `<nav class="hojas" aria-label="${esc(t.hoja)}">${i > 1 ? `<a class="boton" rel="prev" href="${dir(i - 1)}">${esc(t.siguientes)}</a>` : "<span></span>"}<span>${esc(t.hoja)} ${i} / ${hojas}</span>${i < hojas ? `<a class="boton" rel="next" href="${dir(i + 1)}">${esc(t.anteriores)}</a>` : "<span></span>"}</nav>` : ""}`;
    const datos = { "@context": "https://schema.org", "@type": "CollectionPage", name: nombre, url: ORIGEN + ruta, inLanguage: c.html, description: t.descripcion, isPartOf: { "@type": "WebSite", name: "Latente", url: ORIGEN + "/" }, mainEntity: { "@type": "ItemList", itemListElement: lote.map((n, j) => ({ "@type": "ListItem", position: j + 1, url: ORIGEN + urlNota(n) })) } };
    const html = marco({ idioma, ruta, titulo: `${nombre}${i > 1 ? ` · ${t.hoja} ${i}` : ""} | ${MARCA}`, descripcion: t.descripcion, imagen: lote[0] && imagenNota(lote[0]), alt: lote[0]?.portada.alt, alternativas: !deporte && i === 1 ? Object.fromEntries(Object.entries(IDIOMAS).map(([l, x]) => [l, x.base])) : null, datos, cuerpo, clase: "pagina-listado", deportes: usados, anuncios: lote.length ? anuncios : { espacios: {} }, robots: lote.length ? undefined : "noindex,follow" });
    return { ruta, html, fecha: lote.map((n) => n.publicado).sort((a, b) => Date.parse(b) - Date.parse(a))[0], indexar: lote.length > 0 };
  });
}

const resumenFoto = (n) => { const f = fotoNota(n); return f ? { foto: { src: f.src, srcset: f.srcset, alt: f.alt, ...(f.retrato ? { retrato: true } : {}) } } : {}; };

// Las 60 más nuevas y, además, las últimas seis de cada deporte: así ninguno se queda sin notas en su página.
const vigentes = (notas) => { const van = {}; return notas.filter((n, i) => { van[n.deporte] = (van[n.deporte] || 0) + 1; return i < 60 || van[n.deporte] <= 6; }); };

/** Lo que consume la zona de noticias de la aplicación: las notas en el orden de la portada y el de los accesos por deporte. */
export const resumen = (idioma, notas) => ({ idioma, orden: ORDEN[idioma], notas: ordenPortada(vigentes(notas.filter((n) => n.idioma === idioma)), idioma).map((n) => ({ titulo: n.titulo, bajada: n.bajada, deporte: n.deporte, nombre_deporte: nombreDeporte(n.deporte, idioma), paises: n.paises, url: urlNota(n), imagen: imagenNota(n), alt: n.portada.alt, ...resumenFoto(n), publicado: n.publicado, autor: AUTOR })) });

/** Permanent topic links work with JS disabled, across all pages of the archive. */
export function* paginasTemas(notas) {
  for (const { nombre, url: ruta, notas: grupo } of agruparTemas(notas)) {
    const { idioma } = grupo[0], c = IDIOMAS[idioma];
    const cuerpo = `<nav class="migas"><a href="${c.base}">${MARCA}</a></nav><h1 class="titulo-deporte">${esc(nombre)}</h1><div class="diario">${diario(grupo, { guia:false })}</div>`;
    const html = marco({ idioma, ruta, titulo: nombre + " | " + MARCA, descripcion: grupo[0].bajada,
      imagen: imagenNota(grupo[0]), alt: grupo[0].portada.alt, clase:"pagina-listado", cuerpo, deportes: deportesPie(idioma, notas),
      robots:"noindex,follow", datos: { "@context":"https://schema.org", "@type":"CollectionPage", name:nombre, url:ORIGEN+ruta } });
    yield { ruta, html };
  }
}
