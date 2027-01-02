// Modelo de las notas propias de Latente: idiomas, deportes, lectura y validación.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
export const CONTENIDO = join(RAIZ, "content/notas");
export const IMAGENES = join(RAIZ, "public/images/notas");
export const ORIGEN = "https://latente.ar";
export const AUTOR = "latente. news";
export const POR_PAGINA = 24;
export const MARCA = "Latente News";

export const IDIOMAS = {
  es: {
    base: "/noticias/", pagina: "pagina", html: "es", og: "es_AR", zona: "America/Argentina/Buenos_Aires", formato: "es-AR",
    paises: { AR: "Argentina", ES: "España", UY: "Uruguay", CL: "Chile", PY: "Paraguay", BO: "Bolivia", PE: "Perú", CO: "Colombia", EC: "Ecuador", VE: "Venezuela" },
    t: {
      noticias: "Noticias", clima: "Clima",
      descripcion: "Notas propias de Latente sobre el deporte argentino, español y sudamericano: fútbol, Fórmula 1, rugby, básquet, tenis y más, con gráficos propios.",
      todas: "Todas", filtrar: "Filtrar por deporte", por: "Por",
      mas: "Más notas", volver: "Todas las notas", seguir: "Seguilo en Latente", portada: "Ilustración: Latente", foto: "Foto", video: "Video", verVideo: "Ver en YouTube", dominio: "dominio público", grafico: "Gráfico: Latente",
      anteriores: "Notas anteriores", siguientes: "Notas más nuevas", hoja: "Página", vacio: "Todavía no hay notas de este deporte.", hora: "hora argentina",
      partidos: "Partidos", ligas: "Ligas", ver: "Dónde ver", historico: "Histórico", saltar: "Saltar al contenido", publicidad: "Anuncios", tema: "Cambiar entre modo claro y oscuro", idioma: "Idioma", copiar: "Copiar enlace", copiado: "Enlace copiado", whatsapp: "Compartir por WhatsApp",
      sobre: "Sobre Latente", metodologia: "Fuentes y metodología", privacidad: "Privacidad", pie: "Todos los derechos reservados. Sitio deportivo independiente.", causas: "Causas que apoyamos", causaVinculos: "La infancia no espera. Por el derecho de los chicos a ser escuchados.", causaHnh: "Contra el bullying y la discriminación. Un espacio para hablar sin miedo.", inicio: "Partidos y resultados",
    },
    legales: ["/sobre-latente.html", "/metodologia.html", "/privacidad.html"],
  },
  en: {
    base: "/en/news/", pagina: "page", html: "en", og: "en_US", zona: "America/New_York", formato: "en-US",
    paises: { US: "United States", CA: "Canada", GB: "United Kingdom" },
    t: {
      noticias: "News", clima: "Weather",
      descripcion: "Original Latente stories on US, Canadian and British sport: NFL, NBA, NHL, football, rugby and more, with original charts.",
      todas: "All", filtrar: "Filter by sport", por: "By",
      mas: "More stories", volver: "All stories", seguir: "Follow it on Latente", portada: "Illustration: Latente", foto: "Photo", video: "Video", verVideo: "Watch on YouTube", dominio: "public domain", grafico: "Chart: Latente",
      anteriores: "Older stories", siguientes: "Newer stories", hoja: "Page", vacio: "No stories on this sport yet.", hora: "ET",
      partidos: "Matches", ligas: "Leagues", ver: "Where to watch", historico: "History", saltar: "Skip to content", publicidad: "Advertisements", tema: "Switch between light and dark mode", idioma: "Language", copiar: "Copy link", copiado: "Link copied", whatsapp: "Share on WhatsApp",
      sobre: "About Latente", metodologia: "Sources and methodology", privacidad: "Privacy", pie: "All rights reserved. Independent sports website.", causas: "Causes we support", causaVinculos: "Childhood can't wait. For children's right to be heard.", causaHnh: "Against bullying and discrimination. A place to speak without fear.", inicio: "Matches and results",
    },
    legales: ["/en/sobre-latente.html", "/en/metodologia.html", "/en/privacidad.html"],
  },
  pt: {
    base: "/pt/noticias/", pagina: "pagina", html: "pt-BR", og: "pt_BR", zona: "America/Sao_Paulo", formato: "pt-BR",
    paises: { BR: "Brasil", PT: "Portugal" },
    t: {
      noticias: "Notícias", clima: "Clima",
      descripcion: "Textos próprios do Latente sobre o esporte do Brasil e de Portugal: futebol, tênis, Fórmula 1, vôlei e mais, com gráficos próprios.",
      todas: "Todas", filtrar: "Filtrar por esporte", por: "Por",
      mas: "Mais notícias", volver: "Todas as notícias", seguir: "Acompanhe no Latente", portada: "Ilustração: Latente", foto: "Foto", video: "Vídeo", verVideo: "Ver no YouTube", dominio: "domínio público", grafico: "Gráfico: Latente",
      anteriores: "Notícias anteriores", siguientes: "Notícias mais novas", hoja: "Página", vacio: "Ainda não há notícias deste esporte.", hora: "horário de Brasília",
      partidos: "Jogos", ligas: "Ligas", ver: "Onde assistir", historico: "Histórico", saltar: "Ir para o conteúdo", publicidad: "Anúncios", tema: "Alternar entre modo claro e escuro", idioma: "Idioma", copiar: "Copiar link", copiado: "Link copiado", whatsapp: "Compartilhar no WhatsApp",
      sobre: "Sobre o Latente", metodologia: "Fontes e metodologia", privacidad: "Privacidade", pie: "Todos os direitos reservados. Site esportivo independente.", causas: "Causas que apoiamos", causaVinculos: "A infância não espera. Pelo direito das crianças de serem ouvidas.", causaHnh: "Contra o bullying e a discriminação. Um espaço para falar sem medo.", inicio: "Jogos e resultados",
    },
    legales: ["/pt/sobre-latente.html", "/pt/metodologia.html", "/pt/privacidad.html"],
  },
};

// Mismos códigos de deporte que usa la aplicación. [icono, es, en, pt] y su dirección en cada idioma.
export const DEPORTES = {
  futbol: ["futbol", "Fútbol", "Football", "Futebol"], mls: ["futbol", "MLS", "MLS", "MLS"], rugby: ["rugby", "Rugby", "Rugby", "Rúgbi"], nba: ["basquet", "NBA", "NBA", "NBA"],
  f1: ["f1", "Fórmula 1", "Formula 1", "Fórmula 1"], tenis: ["tenis", "Tenis", "Tennis", "Tênis"], padel: ["padel", "Pádel", "Padel", "Padel"], nfl: ["nfl", "NFL", "NFL", "NFL"],
  nhl: ["nhl", "NHL · Hockey", "Ice hockey", "Hóquei no gelo"], mlb: ["beisbol", "MLB", "MLB", "MLB"], wnba: ["basquet", "WNBA", "WNBA", "WNBA"],
  basketball: ["basquet", "Básquet", "Basketball", "Basquete"], hockey: ["hockey", "Hockey césped", "Field hockey", "Hóquei sobre grama"], boxing: ["boxeo", "Boxeo", "Boxing", "Boxe"],
  mma: ["mma", "MMA · UFC", "MMA · UFC", "MMA · UFC"], poker: ["poker", "Póker", "Poker", "Pôquer"], badminton: ["badminton", "Bádminton", "Badminton", "Badminton"], motogp: ["motor", "MotoGP", "MotoGP", "MotoGP"], motor: ["motor", "Automovilismo", "Motorsport", "Automobilismo"],
  golf: ["golf", "Golf", "Golf", "Golfe"], cricket: ["cricket", "Cricket", "Cricket", "Críquete"], volleyball: ["voley", "Vóley", "Volleyball", "Vôlei"],
  handball: ["voley", "Handball", "Handball", "Handebol"], otros: ["estrella", "Más deportes", "More sports", "Mais esportes"],
};
// Orden de los accesos y de la portada: fútbol, NBA y después los deportes más seguidos en los países de cada idioma.
export const ORDEN = {
  es: ["futbol", "nba", "f1", "tenis", "rugby", "basketball", "mls", "boxing", "mma", "padel", "volleyball", "hockey", "motogp", "motor", "nfl", "golf", "mlb", "nhl", "handball", "wnba", "cricket", "poker", "badminton", "otros"],
  en: ["futbol", "nba", "nfl", "mlb", "nhl", "tenis", "golf", "f1", "cricket", "rugby", "mls", "boxing", "mma", "wnba", "basketball", "motor", "motogp", "volleyball", "hockey", "padel", "badminton", "poker", "handball", "otros"],
  pt: ["futbol", "nba", "volleyball", "f1", "tenis", "mma", "basketball", "nfl", "handball", "motogp", "motor", "boxing", "padel", "golf", "rugby", "mls", "hockey", "badminton", "nhl", "mlb", "wnba", "cricket", "poker", "otros"],
};
/** Día más nuevo primero; las principales editoriales se ordenan por hora, y después se conserva el orden habitual por deporte. */
export function ordenPortada(notas, idioma) {
  const { zona } = IDIOMAS[idioma], dia = new Intl.DateTimeFormat("en-CA", { timeZone: zona });
  const clave = new Map(notas.map((n) => [n, [dia.format(new Date(n.publicado)), Number(n.principal === true), ORDEN[idioma].indexOf(n.deporte), Date.parse(n.publicado)]]));
  return [...notas].sort((x, y) => { const a = clave.get(x), b = clave.get(y); return b[0].localeCompare(a[0]) || b[1] - a[1] || (a[1] && b[1] ? b[3] - a[3] : 0) || a[2] - b[2] || b[3] - a[3]; });
}
const POSICION = { es: 1, en: 2, pt: 3 };
export const nombreDeporte = (d, l) => DEPORTES[d][POSICION[l]];
export const rutaDeporte = (d, l) => nombreDeporte(d, l).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const urlNota = (n) => IDIOMAS[n.idioma].base + n.slug + "/";
export const imagenNota = (n) => `/images/notas/${n.idioma}/${n.slug}.jpg` + (Number.isSafeInteger(n.portada?.version) ? `?v=${n.portada.version}` : "");

// Fotos reales. El crédito se ve solo cuando la licencia lo exige (CC BY y CC BY-SA) o cuando la cedió otra persona.
// Las de Wikimedia Commons, Pexels y Unsplash se muestran desde su servidor, sin copiarlas; las
// que aporta Martín se guardan en public/images/notas/fotos. Sin autor y licencia, la nota no se publica.
// Ninguna se repite entre notas: lo controla leerNotas().
const CC = /^CC (BY|BY-SA) (\d\.\d)(?: ([a-z]{2,3}))?$/;
/** Licencias que no obligan a mostrar un crédito. CC BY y CC BY-SA son libres, pero lo exigen, y las notas van sin créditos
 * salvo que Martín acepte mostrarlo en una (`conCredito: true`). */
export const licenciaSinCredito = (l) => l === "CC0" || l === "Public domain";
export const urlLicencia = (l) => {
  if (l === "CC0") return "https://creativecommons.org/publicdomain/zero/1.0/";
  const m = CC.exec(l || "");
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/${m[3] ? m[3] + "/" : ""}` : "";
};
// Bancos con licencia gratuita propia: uso comercial permitido y crédito opcional, que Latente pone igual.
const BANCOS = {
  pexels: { nombre: "Pexels", licencia: "https://www.pexels.com/license/", pagina: /^https:\/\/www\.pexels\.com\/photo\/(?:[a-z0-9-]*-)?(\d+)\/$/ },
  unsplash: { nombre: "Unsplash", licencia: "https://unsplash.com/license", pagina: /^https:\/\/unsplash\.com\/photos\/[\w-]*[\w-]{11}$/ },
};
const bancoDe = (f) => Object.keys(BANCOS).find((b) => f[b]);
/** Identifica la foto original, para que no aparezca en dos notas. */
export const claveFoto = (f) => f.pexels ? "pexels " + (BANCOS.pexels.pagina.exec(f.pexels)?.[1] || f.pexels) : f.unsplash ? "unsplash " + f.unsplash : (f.commons || f.archivo || "").replace(/_/g, " ");
const enUrl = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
/** Datos para mostrar la foto de una nota, o null si lleva solo la ilustración. */
export function fotoNota(n) {
  const f = n.foto;
  if (!f) return null;
  const t = IDIOMAS[n.idioma].t;
  // Las propias van solo con su epígrafe; las cedidas, con el autor. La licencia se nombra cuando es libre, porque lo exige.
  const propia = f.licencia === "permiso" && f.autor === AUTOR;
  const licencia = f.licencia === "Public domain" ? t.dominio : f.licencia === "permiso" ? "" : f.licencia;
  const comun = { retrato: f.alto > f.ancho, alt: f.alt, epigrafe: f.epigrafe, autor: f.autor, licencia, urlLicencia: urlLicencia(f.licencia), propia, credito: propia || (f.licencia !== "permiso" && !CC.test(f.licencia)) ? "" : `${t.foto}: ${[f.autor, licencia].filter(Boolean).join(" / ")}` };
  if (f.archivo) return { ...comun, src: `/images/notas/fotos/${f.archivo}`, srcset: "", ancho: f.ancho, alto: f.alto, pagina: f.enlace || "", sitio: "" };
  const b = bancoDe(f);
  if (b) {
    const alto = (w) => Math.round((w * f.alto) / f.ancho), id = claveFoto(f).split(" ")[1];
    const mini = b === "pexels" ? (w) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`
      : (w) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=75&w=${w}&h=${alto(w)}`;
    return { ...comun, licencia: BANCOS[b].nombre, urlLicencia: BANCOS[b].licencia, src: mini(960), srcset: [500, 960, 1280].map((w) => `${mini(w)} ${w}w`).join(", "), ancho: 1280, alto: alto(1280), pagina: b === "pexels" ? f.pexels : f.enlace, sitio: "" };
  }
  const nombre = f.commons.replace(/ /g, "_"), h = createHash("md5").update(nombre).digest("hex");
  const mini = (w) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${enUrl(nombre)}/${w}px-${enUrl(nombre)}`;
  const anchos = [500, 960, 1280].filter((w) => w < f.ancho), mayor = anchos.at(-1);
  return { ...comun, src: mini(960), srcset: anchos.map((w) => `${mini(w)} ${w}w`).join(", "), ancho: mayor, alto: Math.round((mayor * f.alto) / f.ancho), pagina: `https://commons.wikimedia.org/wiki/File:${enUrl(nombre)}`, sitio: "Wikimedia Commons" };
}

export const GRAFICAS = {
  placa: (g) => typeof g.archivo === "string" && /^[a-z0-9-]+\.jpg$/.test(g.archivo) && typeof g.alt === "string" && g.alt.length >= 20,
  marcador: (g) => g.equipos?.length === 2 && g.equipos.every((e) => e.nombre && e.puntos != null && e.color),
  barras: (g) => g.filas?.length >= 2 && g.filas.every((f) => f.nombre && Number.isFinite(f.valor) && f.valor >= 0),
  tabla: (g) => g.columnas?.length >= 2 && g.filas?.length >= 2 && g.filas.every((f) => f.length === g.columnas.length),
  cronologia: (g) => g.hitos?.length >= 2 && g.hitos.every((h) => h.fecha && h.titulo),
  cifras: (g) => g.items?.length >= 2 && g.items.every((i) => i.valor && i.texto),
  proporcion: (g) => g.partes?.length >= 2 && g.partes.every((p) => p.nombre && p.valor > 0 && p.rotulo),
};

/** YouTube del titular de derechos o MP4 local aportado con autorización documentada. */
export const videoOk = (v) => v.titulo?.length >= 10 && v.titulo.length <= 160 && v.canal?.length >= 2 && (v.archivo
  ? !v.youtube && /^[a-z0-9]+(?:-[a-z0-9]+)+\.mp4$/.test(v.archivo) && v.permiso?.length >= 10 && /^https:\/\//.test(v.origen || "")
  : /^[\w-]{11}$/.test(v.youtube || ""));

const palabras = (s) => (String(s).match(/[\p{L}\p{N}]+/gu) || []).length;
const dominio = (u) => { const p = new URL(u).hostname.replace(/^www\./, "").split("."); return p.slice(/^(com|co|org|net)$/.test(p.at(-2)) && p.length > 2 ? -3 : -2).join("."); };

export function validar(n, { archivo = "", imagenes = true, ahora = Date.now() } = {}) {
  const e = [], idioma = IDIOMAS[n.idioma];
  const pedir = (ok, m) => { if (!ok) e.push(m); };
  if (!idioma) return ["idioma tiene que ser es, en o pt"];
  pedir(/^[a-z0-9]+(?:-[a-z0-9]+){2,}$/.test(n.slug || "") && n.slug.length <= 90, "slug: minúsculas sin tildes, tres palabras o más separadas por guiones");
  if (archivo) pedir(archivo === `${n.idioma}/${n.slug}.json`, `el archivo tiene que llamarse ${n.idioma}/${n.slug}.json`);
  pedir(DEPORTES[n.deporte], `deporte desconocido: ${n.deporte}`);
  pedir(Array.isArray(n.paises) && n.paises.length && n.paises.every((p) => idioma.paises[p]), `paises: en ${n.idioma} solo ${Object.keys(idioma.paises).join(", ")}`);
  pedir(n.autor === AUTOR, `autor tiene que ser "${AUTOR}"`);
  pedir(n.titulo?.length >= 20 && n.titulo.length <= 100, "titulo: entre 20 y 100 caracteres");
  pedir(n.bajada?.length >= 50 && n.bajada.length <= 230, "bajada: entre 50 y 230 caracteres");
  pedir(n.principal === undefined || typeof n.principal === "boolean", "principal: debe ser un booleano");
  const fecha = Date.parse(n.publicado);
  pedir(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(n.publicado || "") && fecha <= ahora + 15 * 60e3, "publicado: fecha ISO con huso horario y que no sea futura");
  const parrafos = (n.cuerpo || []).filter((b) => b.tipo === "p"), graficas = (n.cuerpo || []).filter((b) => b.tipo === "grafica");
  const total = palabras(parrafos.map((p) => p.texto).join(" "));
  pedir(parrafos.length >= 3 && total >= 130 && total <= 800, `cuerpo: tres párrafos o más y entre 130 y 800 palabras (tiene ${total})`);
  pedir((n.cuerpo || []).every((b) => ["p", "h2", "grafica", "video"].includes(b.tipo)), "cuerpo: solo bloques p, h2, grafica y video");
  const videos = (n.cuerpo || []).filter((b) => b.tipo === "video");
  pedir(videos.length <= 2 && videos.every(videoOk), "video: hasta dos por nota; identificador de YouTube o archivo MP4 autorizado, título y canal");
  if (imagenes) for (const v of videos.filter((b) => b.archivo && videoOk(b))) pedir(existsSync(join(RAIZ, "public/videos/notas", v.archivo)), `video: falta public/videos/notas/${v.archivo}`);
  pedir(graficas.length >= 1, "cuerpo: falta al menos una gráfica propia");
  for (const g of graficas) pedir(GRAFICAS[g.clase]?.(g) && g.titulo && g.datos, `gráfica incompleta o desconocida: ${g.clase} (${g.titulo || "sin título"})`);
  const textos = JSON.stringify([n.titulo, n.bajada, n.cuerpo]);
  pedir(!/<[a-z/!]/i.test(textos), "no se admite HTML en los textos");
  for (const [, cita] of textos.matchAll(/[“«]([^”»]+)[”»]/g)) pedir(palabras(cita) < 15, `cita demasiado larga (máximo 14 palabras): ${cita.slice(0, 50)}…`);
  const f = n.fuentes || [];
  try {
    pedir(f.length >= 2 && f.every((x) => x.medio && x.titulo && new URL(x.url).protocol === "https:") && new Set(f.map((x) => dominio(x.url))).size >= 2, "fuentes: dos medios distintos o más, con medio, titulo y url https");
  } catch { e.push("fuentes: hay una url inválida"); }
  if (imagenes) for (const g of graficas.filter((b) => b.clase === "placa" && GRAFICAS.placa(b))) {
    const ruta = join(IMAGENES, "fotos", g.archivo);
    pedir(existsSync(ruta) && String(medidasJpeg(readFileSync(ruta))) === "1280,720", "placa: falta el JPEG de 1280×720 en fotos/" + g.archivo);
  }
  const p = n.portada || {};
  pedir(p.escena && p.kicker && p.alt?.length >= 20 && Array.isArray(p.titular) && p.titular.length >= 1 && p.titular.length <= 3 && p.titular.every((l) => l.length <= 24), "portada: escena, kicker, alt y titular de una a tres líneas de hasta 24 caracteres");
  if (p.epigrafe !== undefined) pedir(typeof p.epigrafe === "string" && p.epigrafe.length >= 20 && p.epigrafe.length <= 220 && !/[<>]/.test(p.epigrafe), "portada: epígrafe válido de 20 a 220 caracteres");
  if (n.foto) {
    const q = n.foto;
    pedir([q.commons, q.pexels, q.unsplash, q.archivo].filter(Boolean).length === 1, "foto: lleva una sola de estas: commons (nombre del archivo en Wikimedia Commons), pexels (dirección de la página), unsplash (photo-…) o archivo (foto propia)");
    pedir(q.autor?.length >= 2 && !/[<>]/.test(q.autor), "foto: falta el autor");
    pedir(q.alt?.length >= 20 && q.epigrafe?.length >= 20 && q.epigrafe.length <= 200, "foto: alt y epigrafe, de 20 caracteres o más");
    pedir(q.ancho >= 1000 && q.alto > 0 && q.ancho / q.alto >= 0.66 && q.ancho / q.alto <= 3.2, "foto: de 1000 píxeles de ancho o más, ni muy angosta ni muy alargada, con ancho y alto del original");
    pedir(!/^(foto de archivo|file photo|foto de arquivo)/i.test(q.epigrafe || ""), "foto: nada de imágenes genéricas de archivo; si no hay una real del protagonista, el equipo o el torneo, la nota va sin foto");
    if (q.commons) {
      pedir(/\.jpe?g$/i.test(q.commons) && q.commons.length <= 200 && !/^File:|[/?#]/.test(q.commons), "foto: commons es el nombre del archivo .jpg, sin «File:»");
      pedir(licenciaSinCredito(q.licencia) || (q.conCredito === true && CC.test(q.licencia || "")), "foto: licencia CC0 o Public domain, como figura en Commons; CC BY y CC BY-SA obligan a mostrar el crédito y van solo si Martín lo aceptó para esa nota, con conCredito: true");
    } else if (bancoDe(q)) {
      pedir(!q.licencia, "foto: las de Pexels y Unsplash no llevan licencia, la pone el sitio");
      if (q.pexels) pedir(BANCOS.pexels.pagina.test(q.pexels), "foto: pexels es la dirección completa de la página de la foto, terminada en número y barra");
      else pedir(/^photo-\d+-[0-9a-f]{12}$/.test(q.unsplash) && BANCOS.unsplash.pagina.test(q.enlace || ""), "foto: unsplash es el nombre de la imagen (photo-…) y enlace, la dirección de su página en unsplash.com/photos");
    } else if (q.archivo) {
      pedir(/^[a-z0-9-]+\.jpg$/.test(q.archivo), "foto: archivo en minúsculas, sin tildes ni espacios y terminado en .jpg");
      pedir(q.licencia === "permiso" ? q.permiso?.length >= 10 : licenciaSinCredito(q.licencia) && /^https:/.test(q.enlace || ""), "foto: licencia CC0 o Public domain con el enlace al original, o licencia \"permiso\" con quién lo dio y cuándo en permiso");
      const ruta = join(IMAGENES, "fotos", q.archivo);
      if (imagenes) pedir(existsSync(ruta) && String(medidasJpeg(readFileSync(ruta))) === String([q.ancho, q.alto]), `foto: falta public/images/notas/fotos/${q.archivo} o sus medidas no coinciden`);
    }
  }
  for (const x of n.enlaces || []) pedir(x.texto && /^\/(?!\/)/.test(x.url || ""), "enlaces: solo direcciones internas de latente.ar que empiecen con /");
  if (imagenes) {
    const ruta = join(IMAGENES, n.idioma, n.slug + ".jpg");
    pedir(existsSync(ruta), `falta la portada: node tools/notas/portada.mjs frontend/content/notas/${n.idioma}/${n.slug}.json`);
    if (existsSync(ruta)) { const [w, h] = medidasJpeg(readFileSync(ruta)); pedir(w === 1280 && h === 720, "la portada tiene que medir 1280×720"); }
  }
  return e;
}

export function medidasJpeg(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return [0, 0];
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return [0, 0];
}

export function leerNotas({ carpeta = CONTENIDO, imagenes = true, ahora } = {}) {
  const notas = [], errores = [], vistos = new Set(), fotos = new Map();
  for (const l of Object.keys(IDIOMAS)) {
    const dir = join(carpeta, l);
    if (!existsSync(dir)) continue;
    for (const a of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
      let n;
      try { n = JSON.parse(readFileSync(join(dir, a), "utf8")); } catch (x) { errores.push(`${l}/${a}: JSON inválido (${x.message})`); continue; }
      for (const x of validar(n, { archivo: `${l}/${a}`, imagenes, ahora })) errores.push(`${l}/${a}: ${x}`);
      if (n.portada && vistos.has(n.idioma + n.titulo)) errores.push(`${l}/${a}: título repetido`);
      vistos.add(n.idioma + n.titulo); notas.push(n);
      if (n.foto) fotos.set(claveFoto(n.foto), [...(fotos.get(claveFoto(n.foto)) || []), n]);
    }
  }
  for (const [foto, usos] of fotos) {
    const [primera, ...otras] = usos.sort((a, b) => Date.parse(a.publicado) - Date.parse(b.publicado));
    for (const n of otras) errores.push(`${n.idioma}/${n.slug}.json: foto repetida, ya está en ${primera.idioma}/${primera.slug}.json (${foto})`);
  }
  notas.sort((a, b) => Date.parse(b.publicado) - Date.parse(a.publicado) || a.slug.localeCompare(b.slug));
  return { notas, errores };
}
