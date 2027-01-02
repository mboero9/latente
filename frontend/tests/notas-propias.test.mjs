import test from "node:test";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEPORTES, IDIOMAS, IMAGENES, ORDEN, POR_PAGINA, claveFoto, fotoNota, leerNotas, ordenPortada, rutaDeporte, urlNota, validar } from "../scripts/notas/modelo.mjs";
import { logoDeporte } from "../scripts/notas/logos.mjs";
import { anuncio, diario, filas, paginaNota, paginasListado, resumen } from "../scripts/notas/paginas.mjs";
import { ICONOS } from "../scripts/notas/iconos.mjs";
import { esc, grafica } from "../scripts/notas/graficas.mjs";

const { notas, errores } = leerNotas();
const base = notas.find((n) => n.idioma === "es");
const con = (cambios) => validar({ ...structuredClone(base), ...cambios }, { imagenes: false });

test("todas las notas publicadas cumplen las reglas editoriales", () => {
  assert.deepEqual(errores, []);
  for (const l of Object.keys(IDIOMAS)) assert.ok(notas.some((n) => n.idioma === l), l);
});

test("cada idioma admite solo sus países", () => {
  assert.deepEqual(con({}), []);
  assert.match(con({ paises: ["US"] }).join(), /paises/);
  assert.match(con({ paises: ["BR"] }).join(), /paises/);
  assert.deepEqual(Object.keys(IDIOMAS.en.paises), ["US", "CA", "GB"]);
  assert.deepEqual(Object.keys(IDIOMAS.pt.paises), ["BR", "PT"]);
});

test("se rechazan notas sin firma, sin dos medios, sin gráfica o con citas largas", () => {
  assert.match(con({ autor: "Redacción" }).join(), /autor/);
  assert.match(con({ fuentes: [base.fuentes[0], { ...base.fuentes[0], titulo: "Otra" }] }).join(), /dos medios/);
  assert.match(con({ cuerpo: base.cuerpo.filter((b) => b.tipo !== "grafica") }).join(), /gráfica/);
  const cita = "“" + Array(20).fill("palabra").join(" ") + "”";
  assert.match(con({ cuerpo: [...base.cuerpo, { tipo: "p", texto: cita }] }).join(), /cita demasiado larga/);
  assert.match(con({ cuerpo: [...base.cuerpo, { tipo: "p", texto: "<b>hola</b>" }] }).join(), /HTML/);
  assert.match(con({ publicado: "2099-01-01T10:00:00-03:00" }).join(), /futura/);
});

test("la página de una nota lleva la firma de latente. news y no nombra las fuentes, que quedan en el archivo", () => {
  for (const n of notas) {
    const html = paginaNota(n, notas);
    assert.ok(html.includes('Por <strong class="autor">latente<b>.</b> <i>news</i></strong>') || html.includes('By <strong class="autor">latente<b>.</b> <i>news</i></strong>'));
    assert.doesNotMatch(html, /Boero/);
    assert.ok(html.includes(`<link rel="canonical" href="https://latente.ar${urlNota(n)}"/>`));
    for (const f of n.fuentes) assert.ok(!html.includes(f.url.replace(/&/g, "&amp;")), f.url);
    assert.doesNotMatch(html, /class="fuentes"|"citation"/);
    // Solo se usan la ilustración propia, la marca y fotos de Wikimedia Commons; nunca imágenes de otros medios.
    for (const [, src] of html.matchAll(/<img src="([^"]+)"/g)) assert.match(src, /^(?:\/images\/(?:notas|brand)\/|https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/|https:\/\/images\.pexels\.com\/photos\/\d+\/|https:\/\/images\.unsplash\.com\/photo-)/);
    const version = Number.isSafeInteger(n.portada?.version) ? `?v=${n.portada.version}` : "";
    assert.ok(html.includes(`content="https://latente.ar/images/notas/${n.idioma}/${n.slug}.jpg${version}"`), "al compartir se usa la portada propia");
    assert.doesNotMatch(html, / style="/);
    assert.equal(html.match(/<h1>/g).length, 1);
  }
});

test("los listados filtran por deporte y se dividen en páginas sin perder notas", () => {
  const muchas = Array.from({ length: POR_PAGINA + 5 }, (_, i) => ({ ...base, slug: `${base.slug}-${i}` }));
  const [uno, dos, ...resto] = paginasListado("es", muchas);
  assert.equal(resto.length, 0);
  assert.equal(uno.ruta, "/noticias/"); assert.equal(dos.ruta, "/noticias/pagina/2/");
  assert.equal((uno.html + dos.html).match(/<article class="tarjeta/g).length, muchas.length);
  for (const pagina of [uno, dos]) {
    assert.doesNotMatch(pagina.html, /<nav class="hojas"/, "sin navegación ni indicador de páginas al pie");
    assert.doesNotMatch(pagina.html, /<a[^>]+rel="(?:prev|next)"/);
    assert.match(pagina.html, /class="pie-interior"/, "se conserva el pie editorial");
  }
  const f1 = paginasListado("es", notas, "f1")[0];
  assert.equal(f1.ruta, "/noticias/formula-1/");
  assert.equal(f1.html.match(/<article class="tarjeta/g).length, notas.filter((n) => n.idioma === "es" && n.deporte === "f1").length);
});

test("Latente News se arma como la portada de un diario, sin notas sueltas ni repetidas", () => {
  for (let n = 0; n <= 60; n++) {
    const r = filas(n);
    assert.equal(r.reduce((a, b) => a + b, 0), n);
    assert.ok(r.every((k) => k >= 1 && k <= 4) && (n === 1 || !r.includes(1)), `${n}: ${r}`);
  }
  const muchas = Array.from({ length: 11 }, (_, i) => ({ ...base, slug: `${base.slug}-${i}` })), html = diario(muchas);
  assert.equal(html.match(/<article class="tarjeta principal">/g).length, 1);
  assert.equal(new Set([...html.matchAll(/<article class="tarjeta[^>]*><a href="([^"]+)"/g)].map((m) => m[1])).size, 11);
  for (const l of Object.keys(IDIOMAS)) assert.match(paginasListado(l, notas)[0].html, /<h1 class="oculto">Latente News<\/h1>/);
});

test("los deportes van en orden: fútbol, NBA y después los más seguidos", () => {
  for (const l of Object.keys(IDIOMAS)) {
    assert.deepEqual([...ORDEN[l]].sort(), Object.keys(DEPORTES).sort(), l);
    assert.deepEqual(ORDEN[l].slice(0, 2), ["futbol", "nba"], l);
    assert.deepEqual(resumen(l, notas).orden, ORDEN[l]);
    const barra = paginasListado(l, notas)[0].html.split('<nav class="filtros"')[1].split("</nav>")[0], rutas = [...barra.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(rutas.slice(1), ORDEN[l].filter((d) => notas.some((n) => n.idioma === l && n.deporte === d)).map((d) => `${IDIOMAS[l].base}${rutaDeporte(d, l)}/`), l);
  }
  // Para notas no destacadas, dentro de un mismo día manda el deporte y después la hora.
  const n = (slug, deporte, publicado) => ({ ...base, slug, deporte, publicado, principal: false });
  const lista = [n("golf-hoy", "golf", "2026-12-25T09:00:00-03:00"), n("nba-hoy", "nba", "2026-12-25T08:00:00-03:00"), n("futbol-hoy-1", "futbol", "2026-12-25T06:00:00-03:00"), n("futbol-hoy-2", "futbol", "2026-12-25T07:00:00-03:00"), n("futbol-ayer", "futbol", "2026-12-24T23:30:00-03:00")];
  assert.deepEqual(ordenPortada(lista, "es").map((x) => x.slug), ["futbol-hoy-2", "futbol-hoy-1", "nba-hoy", "golf-hoy", "futbol-ayer"]);
});

test("el resumen para la aplicación no mezcla idiomas ni enlaza a otros sitios", () => {
  for (const l of Object.keys(IDIOMAS)) for (const n of resumen(l, notas).notas) {
    assert.ok(n.url.startsWith(IDIOMAS[l].base)); assert.ok(n.imagen.startsWith(`/images/notas/${l}/`)); assert.equal(n.autor, "latente. news");
  }
  // Con muchas notas nuevas de un deporte, los demás conservan las suyas.
  const muchas = [...Array.from({ length: 80 }, (_, i) => ({ ...base, deporte: "futbol", slug: `${base.slug}-${i}` })), { ...base, deporte: "golf" }];
  assert.equal(resumen("es", muchas).notas.length, 61);
  for (const l of Object.keys(IDIOMAS)) assert.equal(new Set(resumen(l, notas).notas.map((n) => n.deporte)).size, new Set(notas.filter((n) => n.idioma === l).map((n) => n.deporte)).size, l);
});

test("los datos de una gráfica se escapan y cada deporte tiene ícono y dirección únicos", () => {
  const html = grafica({ clase: "barras", titulo: "<script>", datos: "x", filas: [{ nombre: "<img>", valor: 1, color: "red;}" }, { nombre: "b", valor: 2 }] }, "es");
  assert.doesNotMatch(html, /<script>|<img>|red;/);
  for (const l of Object.keys(IDIOMAS)) assert.equal(new Set(Object.keys(DEPORTES).map((d) => rutaDeporte(d, l))).size, Object.keys(DEPORTES).length);
  for (const [icono] of Object.values(DEPORTES)) assert.ok(ICONOS[icono], icono);
});

test("sin carpeta de notas el listado queda vacío y fuera de buscadores", () => {
  const vacia = leerNotas({ carpeta: mkdtempSync("/tmp/notas-") });
  assert.deepEqual(vacia.notas, []);
  const [p] = paginasListado("pt", []);
  assert.equal(p.indexar, false); assert.match(p.html, /noindex/);
});

test("la aplicación usa el idioma del sitio y conserva la zona anterior solo como respaldo por deporte", () => {
  const zona = readFileSync(new URL("../src/latente-notas.tsx", import.meta.url), "utf8");
  assert.match(zona, /`\/notas\/\$\{language\}\.json`/);
  assert.match(zona, /if \(sport && fallback/);
  assert.doesNotMatch(zona, /source_url|target="_blank"/);
  assert.ok(existsSync(IMAGENES));
});

test("las fotos van sin crédito a la vista, salvo las que Martín aceptó con el autor; todas tienen epígrafe e ilustración de respaldo", () => {
  const conFoto = notas.filter((n) => n.foto);
  assert.ok(conFoto.length > 0);
  for (const n of conFoto) {
    const f = fotoNota(n), html = paginaNota(n, notas), figura = html.match(/<figure class="portada">[\s\S]*?<\/figure>/)[0];
    // CC BY y CC BY-SA obligan a nombrar al autor, la licencia y la página: van solo con conCredito.
    if (f.credito === "") assert.ok(figura.includes(`${esc(n.foto.epigrafe)}</span>`) && !/(?:Foto|Photo):|permiso|href=/.test(figura), n.slug);
    else if (n.foto.licencia === "permiso") assert.ok(!f.propia, n.slug);
    else assert.ok(n.foto.conCredito === true && [esc(n.foto.autor), f.licencia, `href="${f.pagina}"`, `href="${f.urlLicencia}"`].every((x) => figura.includes(x)), n.slug);
    const version = Number.isSafeInteger(n.portada?.version) ? `?v=${n.portada.version}` : "";
    assert.ok(figura.includes(`data-respaldo="/images/notas/${n.idioma}/${n.slug}.jpg${version}"`), n.slug);
    if (n.foto.archivo) assert.ok(figura.includes(`src="/images/notas/fotos/${n.foto.archivo}"`), n.slug);
  }
  for (const l of Object.keys(IDIOMAS)) {
    assert.ok(paginasListado(l, notas).every((p) => !p.html.includes('class="credito"')), "las tarjetas van sin crédito");
    assert.ok(resumen(l, notas).notas.every((x) => !x.foto || !("credito" in x.foto)));
  }
});

test("se rechaza una foto sin autor, sin licencia libre o que no viene de Commons, Pexels, Unsplash ni de Martín", () => {
  const foto = { commons: "Estadio de prueba.jpg", ancho: 4000, alto: 3000, autor: "Ana Pérez", licencia: "CC0", alt: "Un estadio de fútbol vacío", epigrafe: "El estadio, en mayo de 2024." };
  const probar = (cambios) => con({ foto: { ...foto, ...cambios } }).join();
  assert.equal(probar({}), "");
  assert.match(probar({ autor: "" }), /autor/);
  for (const licencia of ["", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-NC 4.0", "CC BY-ND 4.0", "© Getty Images", "permiso"]) assert.match(probar({ licencia }), /licencia/);
  assert.equal(probar({ licencia: "CC BY-SA 4.0", conCredito: true }), "");
  assert.match(probar({ licencia: "CC BY-NC 4.0", conCredito: true }), /licencia/);
  assert.match(probar({ commons: "https://otromedio.com/foto.jpg" }), /commons/);
  assert.match(probar({ commons: undefined }), /commons/);
  assert.match(probar({ alto: 8000 }), /angosta/);
  const propia = { commons: undefined, archivo: "foto-de-prueba.jpg" };
  assert.match(probar(propia), /enlace al original/);
  assert.equal(probar({ ...propia, enlace: "https://commons.wikimedia.org/wiki/File:X.jpg" }), "");
  assert.match(probar({ ...propia, licencia: "permiso" }), /permiso/);
  assert.equal(probar({ ...propia, licencia: "permiso", permiso: "Prensa del club, por correo, 23/12/2026" }), "");
  assert.equal(fotoNota({ ...base, foto: { ...foto, ...propia, licencia: "permiso" } }).credito, "Foto: Ana Pérez");
  assert.equal(fotoNota({ ...base, foto: { ...foto, ...propia, licencia: "permiso", autor: "latente. news" } }).credito, "");
  assert.equal(fotoNota({ ...base, foto: { ...foto, commons: "La Bombonera 2.jpg" } }).src, "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/La_Bombonera_2.jpg/960px-La_Bombonera_2.jpg");
});

test("las fotos de Pexels y Unsplash se muestran desde su servidor y sin crédito a la vista, que su licencia no exige", () => {
  const comun = { ancho: 3000, alto: 2000, autor: "Ana Pérez", alt: "Un estadio de fútbol vacío", epigrafe: "El estadio, en mayo de 2024." };
  const pexels = { ...comun, pexels: "https://www.pexels.com/photo/estadio-vacio-18918176/" };
  const unsplash = { ...comun, unsplash: "photo-1596209949480-ddb7d40878f3", enlace: "https://unsplash.com/photos/people-in-a-stadium-lS-EK2vCbiI" };
  const probar = (foto, cambios = {}) => con({ foto: { ...foto, ...cambios } }).join();
  for (const foto of [pexels, unsplash]) {
    assert.equal(probar(foto), "");
    assert.match(probar(foto, { autor: "" }), /autor/);
    assert.match(probar(foto, { licencia: "CC0" }), /licencia/);
    assert.match(probar(foto, { commons: "Otra foto.jpg" }), /una sola/);
    const f = fotoNota({ ...base, foto }), figura = paginaNota({ ...base, foto }, notas).match(/<figure class="portada">[\s\S]*?<\/figure>/)[0];
    assert.ok(f.credito === "" && figura.includes("data-respaldo=") && figura.includes("El estadio, en mayo de 2024.</span>") && !/Ana Pérez|href=/.test(figura));
    assert.ok(f.pagina && f.urlLicencia && f.autor === "Ana Pérez", "el autor queda en el archivo y en los datos para buscadores");
  }
  assert.match(fotoNota({ ...base, foto: pexels }).src, /^https:\/\/images\.pexels\.com\/photos\/18918176\/pexels-photo-18918176\.jpeg\?/);
  assert.match(fotoNota({ ...base, foto: unsplash }).src, /^https:\/\/images\.unsplash\.com\/photo-1596209949480-ddb7d40878f3\?.*w=960&h=640$/);
  assert.match(probar(pexels, { pexels: "https://otrositio.com/photo/18918176/" }), /pexels/);
  assert.match(probar(unsplash, { enlace: "https://otrositio.com/foto" }), /unsplash/);
});

test("ninguna foto se repite entre notas, tampoco entre idiomas", () => {
  const claves = notas.filter((n) => n.foto).map((n) => claveFoto(n.foto));
  assert.equal(new Set(claves).size, claves.length);
  const carpeta = mkdtempSync(join(tmpdir(), "notas-")), foto = { pexels: "https://www.pexels.com/photo/estadio-vacio-18918176/", ancho: 3000, alto: 2000, autor: "Ana Pérez", alt: "Un estadio de fútbol vacío", epigrafe: "El estadio, en mayo de 2024." };
  mkdirSync(join(carpeta, "es"));
  const guardar = (slug, publicado, pexels) => writeFileSync(join(carpeta, "es", slug + ".json"), JSON.stringify({ ...base, slug, titulo: `${base.titulo.replace(/[“”«»]/g, "").slice(0, 60)} ${slug.at(-1)}`, publicado, foto: { ...foto, pexels } }));
  guardar("nota-de-prueba-a", "2026-12-24T10:00:00-03:00", foto.pexels);
  guardar("nota-de-prueba-b", "2026-12-23T10:00:00-03:00", "https://www.pexels.com/photo/18918176/");
  const { errores } = leerNotas({ carpeta, imagenes: false });
  assert.equal(errores.length, 1);
  assert.match(errores[0], /^es\/nota-de-prueba-a\.json: foto repetida, ya está en es\/nota-de-prueba-b\.json/);
});

test("el video va insertado desde YouTube, sin reproducción automática y con el enlace a YouTube a la vista", () => {
  const bloque = { tipo: "video", youtube: "R8FOn4j7ntE", titulo: "Resumen del partido, por el canal de la liga.", canal: "NBA" }, probar = (cambios) => con({ cuerpo: [...base.cuerpo, { ...bloque, ...cambios }] }).join();
  assert.equal(probar({}), "");
  for (const mal of [{ youtube: "https://youtu.be/R8FOn4j7ntE" }, { youtube: "" }, { titulo: "Gol" }, { canal: "" }]) assert.match(probar(mal), /video:/);
  assert.match(con({ cuerpo: [...base.cuerpo, bloque, bloque, bloque] }).join(), /hasta dos/);
  const html = paginaNota({ ...base, cuerpo: [...base.cuerpo.filter((b) => b.tipo !== "video"), { ...bloque, titulo: 'Resumen "oficial" <b>' }] }, notas), figura = html.match(/<figure class="video">[\s\S]*?<\/figure>/)[0];
  assert.ok(figura.includes('src="https://www.youtube-nocookie.com/embed/R8FOn4j7ntE?rel=0&amp;playsinline=1"') && figura.includes('loading="lazy"'));
  assert.ok(figura.includes('href="https://www.youtube.com/watch?v=R8FOn4j7ntE"'));
  assert.doesNotMatch(figura, /autoplay|<b>|title="Resumen "/);
});

test("las actividades del menú tienen filtro propio, ícono y al menos una nota en español", () => {
  for (const d of ["futbol", "nba", "mls", "f1", "nfl", "mlb", "nhl", "hockey", "rugby", "poker", "mma", "boxing", "wnba", "basketball", "tenis", "motogp", "golf", "badminton", "cricket"]) {
    assert.ok(DEPORTES[d] && ICONOS[DEPORTES[d][0]], `falta ${d}`);
    assert.ok(notas.some((n) => n.idioma === "es" && n.deporte === d), `sin notas en español: ${d}`);
  }
});

test("el logo de Latente News está en los dos temas y en los dos tamaños", () => {
  for (const tema of ["claro", "oscuro"]) for (const w of [560, 1120]) assert.ok(existsSync(new URL(`../public/images/brand/latente-news-cursiva-${tema}-${w}.webp`, import.meta.url)));
});

test("la barra de arriba lleva el logo de la portada y al lado «news», que vuelve a la sección", () => {
  assert.ok(existsSync(new URL("../public/images/brand/latente-news-barra.webp", import.meta.url)));
  for (const l of Object.keys(IDIOMAS)) {
    const paginas = [paginasListado(l, notas)[0].html, paginaNota(notas.find((n) => n.idioma === l), notas)];
    for (const html of paginas) assert.ok(html.includes(`<a class="marca-news" href="${IDIOMAS[l].base}" aria-label="Latente News"><img src="/images/brand/latente-news-barra.webp"`), l);
    assert.ok(!paginas[0].includes("latente-news-cursiva"), "el cartel grande no va en la página");
  }
});

test("la cabecera lleva solo la fecha y el clima, sin países", () => {
  for (const l of Object.keys(IDIOMAS)) {
    const cabeza = paginasListado(l, notas)[0].html.match(/<header class="cabezal">[\s\S]*?<\/header>/)[0];
    assert.match(cabeza, /<p class="edicion"><time data-formato="[a-zA-Z-]+">[^<]*2\d{3}<\/time><span class="clima" data-idioma="(?:es|en|pt)" hidden><\/span><\/p>/);
    for (const pais of Object.values(IDIOMAS[l].paises)) assert.ok(!cabeza.includes(pais), pais);
  }
  assert.match(paginasListado("es", notas)[0].html, /MET Norway/);
  assert.match(paginasListado("es", notas)[0].html, /Latente\. Todos los derechos reservados\./);
  assert.match(paginasListado("es", notas)[0].html, /href="https:\/\/vinculosinvisibles\.ar\/"[^>]*><span class="causa-logo"><img src="\/images\/brand\/vinculos-invisibles\.svg"[^>]*><\/span><span class="causa-texto">La infancia no espera\./);
  assert.match(paginasListado("es", notas)[0].html, /href="https:\/\/heardnothurt\.org\/"[^>]*><span class="causa-logo causa-hnh"><img src="\/images\/brand\/heardnothurt\.png"[^>]*><\/span><span class="causa-texto">Contra el bullying y la discriminación\./);
});

test("los accesos a los deportes usan los logos del menú de la aplicación", () => {
  const menu = readFileSync(new URL("../src/sport-nav-logo.tsx", import.meta.url), "utf8"), html = paginasListado("es", notas)[0].html;
  for (const d of Object.keys(DEPORTES)) {
    const { src, emoji } = logoDeporte(d);
    assert.ok(emoji, d);
    if (src.startsWith("https://commons")) assert.ok(menu.includes(`"${decodeURIComponent(src.split("FilePath/")[1])}"`), d);
    else if (src && src !== "/sports/wbc.png") assert.ok(menu.includes(src), d);
    if (src.startsWith("/sports/")) assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
    if (src && notas.some((n) => n.idioma === "es" && n.deporte === d)) assert.ok(html.includes(`<img src="${src}"`), d);
  }
});

test("el encabezado queda fijo y los dos anuncios de Google aparecen solo con un número de bloque real", () => {
  const css = readFileSync(new URL("../public/noticias.css", import.meta.url), "utf8");
  assert.match(css, /\.cabecera\{position:sticky;top:0/);
  const config = JSON.parse(readFileSync(new URL("../content/anuncios.json", import.meta.url), "utf8")), t = IDIOMAS.es.t;
  assert.match(readFileSync(new URL("../public/ads.txt", import.meta.url), "utf8"), new RegExp(config.cliente.replace("ca-", "")), "la misma cuenta que ads.txt");
  for (const [lugar, id] of Object.entries(config.espacios)) assert.match(id, /^(\d{8,12})?$/, lugar);
  for (const id of ["", "XXXXXXXXXX", "123", '1234567890"']) assert.equal(anuncio("arriba", t, { ...config, espacios: { arriba: id } }), "");
  const con = { ...config, espacios: { arriba: "1234567890", medio: "9876543210" } }, sin = { ...config, espacios: { arriba: "", medio: "" } };
  for (const [html, limpio] of [[paginasListado("es", notas, undefined, con)[0].html, paginasListado("es", notas, undefined, sin)[0].html], ...notas.map((n) => [paginaNota(n, notas, con), paginaNota(n, notas, sin)])]) {
    assert.equal(html.match(/<ins class="adsbygoogle"/g).length, 2);
    assert.ok(html.indexOf('data-ad-slot="1234567890"') < html.indexOf('<header class="cabecera">'), "el primero va arriba del encabezado");
    assert.doesNotMatch(limpio, /class="anuncio/);
  }
  assert.doesNotMatch(paginasListado("pt", [], undefined, con)[0].html, /class="anuncio/, "una página vacía no lleva anuncios");
});

test("el MP4 local exige permiso, origen y nombre seguro; se reproduce sin autoplay", () => {
  const v = { tipo: "video", archivo: "gol-en-contra.mp4", titulo: "La jugada del gol en contra", canal: "Canal de origen", origen: "https://www.youtube.com/shorts/Vbx9xWUbHZo", permiso: "Autorización expresa documentada." };
  const cuerpo = base.cuerpo.filter(b => b.tipo !== "video");
  const probar = cambios => con({ cuerpo: [...cuerpo, { ...v, ...cambios }] }).join();
  assert.equal(probar({}), "");
  for (const mal of [{ permiso: "" }, { origen: "http://example.com" }, { archivo: "../video.mp4" }, { youtube: "Vbx9xWUbHZo" }]) assert.match(probar(mal), /video:/);
  const html = paginaNota({ ...base, cuerpo: [...cuerpo, v] }, notas);
  assert.match(html, /<video controls playsinline preload="metadata"/);
  assert.ok(html.includes('src="/videos/notas/gol-en-contra.mp4"'));
  assert.ok(html.includes("Canal de origen"));
  assert.doesNotMatch(html.match(/<figure class="video video-local">[\s\S]*?<\/figure>/)[0], /autoplay/);
});

test("una principal editorial abre su edición sin alterar el resto ni desplazar un día nuevo", () => {
  const n = (slug, deporte, publicado, principal = false) => ({ ...base, slug, deporte, publicado, principal });
  const lista = [
    n("futbol-hoy-2", "futbol", "2026-12-26T20:00:00-03:00"),
    n("futbol-hoy-1", "futbol", "2026-12-26T18:00:00-03:00"),
    n("nba-destacada-hoy", "nba", "2026-12-26T22:00:00-03:00", true),
    n("mma-hoy-1", "mma", "2026-12-26T21:00:00-03:00"),
  ];
  const esperadas = ["nba-destacada-hoy", "futbol-hoy-2", "futbol-hoy-1", "mma-hoy-1"];
  assert.deepEqual(ordenPortada(lista, "es").map((x) => x.slug), esperadas);
  assert.equal(resumen("es", lista).notas[0].url, "/noticias/nba-destacada-hoy/");
  assert.match(paginasListado("es", lista)[0].html, /<article class="tarjeta principal"><a href="\/noticias\/nba-destacada-hoy\//);
  assert.equal(ordenPortada([...lista, n("futbol-dia-nuevo", "futbol", "2026-12-27T08:00:00-03:00")], "es")[0].slug, "futbol-dia-nuevo");
  assert.match(con({ principal: "sí" }).join(), /principal/);
});

test("la principal más reciente del día abre la portada aunque sea MLS", () => {
  const n = (slug, deporte, publicado, principal = false) => ({ ...base, slug, deporte, publicado, principal });
  const lista = [
    n("futbol-destacada", "futbol", "2026-12-29T19:20:00-03:00", true),
    n("nba-destacada", "nba", "2026-12-29T18:00:00-03:00", true),
    n("mls-destacada", "mls", "2026-12-29T23:15:00-03:00", true),
    n("futbol-normal", "futbol", "2026-12-29T23:30:00-03:00"),
    n("nba-normal", "nba", "2026-12-29T23:40:00-03:00"),
    n("anterior-destacada", "golf", "2026-12-28T23:59:00-03:00", true),
  ];
  assert.deepEqual(ordenPortada(lista, "es").map((x) => x.slug), [
    "mls-destacada", "futbol-destacada", "nba-destacada", "futbol-normal", "nba-normal", "anterior-destacada",
  ]);
  assert.equal(resumen("es", lista).notas[0].url, "/noticias/mls-destacada/");
  assert.match(paginasListado("es", lista)[0].html, /<article class="tarjeta principal"><a href="\/noticias\/mls-destacada\//);
});

test("el pie editorial usa las marcas oficiales, Instagram y enlaces reales de secciones", () => {
  for (const l of Object.keys(IDIOMAS)) {
    const c = IDIOMAS[l];
    const paginas = [paginasListado(l, notas)[0].html, ...notas.filter((n) => n.idioma === l).slice(0, 2).map((n) => paginaNota(n, notas))];
    for (const html of paginas) {
      const pie = html.match(/<footer class="pie">[\s\S]*?<\/footer>/)?.[0];
      assert.ok(pie, l);
      assert.match(pie, /latente-logo-420\.webp/);
      assert.match(pie, /latente-news-barra\.webp/);
      assert.ok(pie.includes('href="https://www.instagram.com/_latente.ar/"'));
      assert.ok(pie.includes('href="' + c.base + '"'));
      for (const d of ORDEN[l].filter((d) => notas.some((n) => n.idioma === l && n.deporte === d))) {
        assert.ok(pie.includes('href="' + c.base + rutaDeporte(d, l) + '/"'), d);
      }
      assert.ok(pie.includes('href="https://vinculosinvisibles.ar/"'));
      assert.ok(pie.includes('href="https://heardnothurt.org/"'));
      assert.ok(c.legales.every((url) => pie.includes('href="' + url + '"')));
      assert.ok(!html.includes('>' + c.t.volver + '</a>'), "sin botón Todas las notas");
      assert.doesNotMatch(html.split('<header class="cabecera">')[0], /<ins class="adsbygoogle"/, "Google desactivado arriba");
    }
  }
});
test("el Adsterra horizontal reemplaza Google en el encabezado sin modificar el cuadrado", () => {
  const config = JSON.parse(readFileSync(new URL("../content/anuncios.json", import.meta.url), "utf8"));
  assert.equal(config.espacios.arriba, "");
  assert.equal(config.adsterraArriba, true);
  for (const html of [paginasListado("es", notas)[0].html, ...notas.slice(0, 3).map((n) => paginaNota(n, notas))]) {
    const antes = html.split('<header class="cabecera">')[0];
    assert.match(antes, /class="aviso-horizontal" hidden/);
    assert.doesNotMatch(antes, /<ins class="adsbygoogle"/);
  }
  assert.match(paginasListado("es", notas)[0].html, /class="aviso-cuadrado" hidden/);
  assert.doesNotMatch(paginasListado("pt", [])[0].html, /class="aviso-horizontal"/);
  const js = readFileSync(new URL("../public/noticias.js", import.meta.url), "utf8");
  assert.match(js, /matchMedia\("\(min-width: 752px\)"\)/);
  assert.match(js, /matchMedia\("\(min-width: 320px\)"\)/);
  assert.match(js, /var formato = escritorio \? "728x90" : "320x50"/);
  assert.match(js, /\/ads\/adsterra-" \+ formato \+ "\.html/);
  assert.match(js, /\/ads\/adsterra-300x250\.html/);
  assert.match(js, /latente-adsterra-header-banner/);
  const banner = readFileSync(new URL("../public/ads/adsterra-728x90.html", import.meta.url), "utf8");
  assert.match(banner, /'height' : 90/);
  assert.match(banner, /'width' : 728/);
  assert.match(banner, /data-cfasync="false" src="https:\/\/czernik\.org\/22\/[a-f0-9]+"/);
  assert.match(banner, /latente-adsterra-header-banner/);
  const css = readFileSync(new URL("../public/noticias.css", import.meta.url), "utf8");
  assert.match(css, /\.aviso-horizontal\[data-formato="728x90"\]:not\(\[hidden\]\)\{display:none\}/);
  assert.match(css, /\.aviso-horizontal:not\(\[hidden\]\)\{padding-inline:0\}/);
  const movil = readFileSync(new URL("../public/ads/adsterra-320x50.html", import.meta.url), "utf8");
  assert.match(movil, /\x27height\x27 : 50/);
  assert.match(movil, /\x27width\x27 : 320/);
  assert.match(movil, /data-cfasync="false" src="https:\/\/czernik\.org\/22\/33ca3d18a03c73018b5986d4667f35ed"/);
});

test("la publicidad superior solicita un solo tamaño nativo según el ancho y oculta los fallos", () => {
  const js = readFileSync(new URL("../public/noticias.js", import.meta.url), "utf8");
  const simular = (ancho, origin = "https://latente.ar") => {
    const frames = [], mensajes = new Set(), timers = new Map();
    let id = 0, eliminado = false;
    const aviso = {
      hidden: true, atributos: {},
      getAttribute: () => "Anuncios",
      setAttribute(k, v) { this.atributos[k] = v; },
      appendChild(f) { frames.push(f); },
      remove() { eliminado = true; },
    };
    const window = {
      location: { origin },
      matchMedia: (q) => ({ matches: ancho >= Number(q.match(/\d+/)[0]) }),
      setTimeout: (fn) => { timers.set(++id, fn); return id; },
      clearTimeout: (n) => timers.delete(n),
      addEventListener: (t, fn) => { if (t === "message") mensajes.add(fn); },
      removeEventListener: (t, fn) => mensajes.delete(fn),
    };
    const document = {
      querySelector: (s) => s === ".aviso-horizontal" ? aviso : null,
      querySelectorAll: () => [],
      addEventListener() {},
      createElement: () => ({ contentWindow: {}, setAttribute() {} }),
    };
    runInNewContext(js, { window, document });
    return { frames, aviso, mensajes, timers, eliminado: () => eliminado };
  };
  for (const [ancho, formato, w, h] of [[320, "320x50", "320", "50"], [390, "320x50", "320", "50"], [751, "320x50", "320", "50"], [752, "728x90", "728", "90"], [1366, "728x90", "728", "90"]]) {
    const s = simular(ancho);
    assert.equal(s.frames.length, 1);
    const [iframe] = s.frames;
    assert.equal(iframe.width, w);
    assert.equal(iframe.height, h);
    assert.equal(s.aviso.atributos["data-formato"], formato);
    assert.ok(iframe.src.endsWith("/ads/adsterra-" + formato + ".html"));
    assert.ok(s.aviso.hidden);
    const [mostrar] = s.mensajes;
    const evento = { origin: "https://nginx-production-c1c2.up.railway.app", source: iframe.contentWindow, data: { source: "latente-adsterra-header-banner", status: "markup-present" } };
    mostrar({ ...evento, origin: "https://example.com" });
    assert.ok(s.aviso.hidden);
    mostrar(evento);
    assert.equal(s.aviso.hidden, false);
    assert.equal(s.mensajes.size, 0);
  }
  assert.equal(simular(319).frames.length, 0);
  assert.equal(simular(390, "https://example.com").frames.length, 0);
  const sinAnuncio = simular(390);
  [...sinAnuncio.timers.values()][0]();
  assert.ok(sinAnuncio.eliminado());
  assert.equal(sinAnuncio.mensajes.size, 0);
});

test("la nota de Rulli muestra el fotograma de la atajada y el reproductor oficial sin atribuir la imagen a Latente", () => {
  const n = notas.find((n) => n.slug === "geronimo-rulli-tres-atajadas-manchester-city-everton");
  assert.ok(n);
  const html = paginaNota(n, notas);
  assert.match(html, /Fotograma del video aportado por el lector/);
  assert.match(html, /youtube-nocookie\.com\/embed\/XwLpmMKF5Xo/);
  assert.match(html, /www\.youtube\.com\/watch\?v=XwLpmMKF5Xo/);
  assert.doesNotMatch(html.match(/<figure class="portada">[\s\S]*?<\/figure>/)[0], /Ilustración: Latente/);
  assert.equal(n.principal, true);
  const anteriores = notas.filter((x) => x.idioma === "es" && x.slug !== n.slug).slice(0, 2).map((x) => ({ ...x, principal: false, publicado: "2026-12-29T00:00:00-03:00" }));
  const portada = paginasListado("es", [n, ...anteriores])[0].html;
  assert.match(portada, /<article class="tarjeta principal"><a href="\/noticias\/geronimo-rulli-tres-atajadas-manchester-city-everton\//);
});
