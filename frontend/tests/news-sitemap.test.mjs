import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sitemapNoticias } from "../scripts/notas/news-sitemap.mjs";
import { IDIOMAS, RAIZ } from "../scripts/notas/modelo.mjs";
import { paginaNota } from "../scripts/notas/paginas.mjs";

const publicado = "2026-12-28T10:38:00-03:00";
const ahora = Date.parse(publicado);
const dosDias = 48 * 3600 * 1000;
const nota = { idioma: "es", publicado, slug: "mercado-de-pases", titulo: 'A & B <gol> "hoy"\tcon\nacentos á' };
const otra = (ms, idioma) => ({...nota, idioma, publicado: new Date(ahora+ms).toISOString()});

test("Sólo notas dentro de las 48 horas, según publicación original y en su idioma", () => {
  const { xml } = sitemapNoticias([nota, nota, otra(-dosDias+1000,"pt"), otra(-dosDias,"en"), otra(1000,"es"),
    {...otra(-dosDias-5000,"es"), actualizado: publicado, slug:"anterior"}], ahora);
  assert.equal(xml.match(/<news:news>/g).length,2);
  assert.ok(xml.includes("<loc>https://latente.ar/pt/noticias/mercado-de-pases/</loc>"));
  assert.ok(xml.includes("<news:language>pt</news:language>"));
  assert.ok(xml.includes("<news:publication_date>"+publicado+"</news:publication_date>"));
  assert.ok(xml.includes("<news:title>A &amp; B &lt;gol&gt; &quot;hoy&quot; con acentos á</news:title>"));
  assert.ok(!xml.includes("anterior") && !xml.includes("/en/news/"));
  assert.ok(!sitemapNoticias([otra(1000,"en")], ahora).xml.includes("<url>"));
  assert.ok(readFileSync(join(RAIZ, "public/robots.txt"), "utf8").includes("Sitemap: https://latente.ar/news-sitemap.xml"));
});

test("Tope de 1000 artículos con prioridad a los más recientes", () => {
  const notas = Array.from({length: 1002}, (_, i) => ({...otra(-i * 1000, "en"), slug:"nota-numero-"+i}));
  const { xml } = sitemapNoticias(notas.reverse(), ahora);
  assert.equal(xml.match(/<url>/g).length,1000);
  assert.ok(xml.includes("/en/news/nota-numero-0/") && !xml.includes("nota-numero-1000/"));
});

test("La ventana de Railway coincide con la publicación estática y vence sin desplegar", {skip:process.platform==="win32"}, t => {
  const directorio = mkdtempSync(join(tmpdir(), "latente-news-"));
  t.after(() => rmSync(directorio,{force:true,recursive:true}));
  const archivo = join(directorio,"agenda.tsv"), salida = join(directorio,"news-sitemap.xml");
  const notas = [nota, otra(60000,"en"), otra(-dosDias+1000,"pt")];
  writeFileSync(archivo, sitemapNoticias(notas,ahora).agenda);
  for (const ms of [0,1000,60000,dosDias,dosDias+60000]) {
    execFileSync("sh",[join(RAIZ,"scripts/notas/news-window.sh"),archivo,salida,String((ahora+ms)/1000)],{timeout:5000});
    assert.equal(readFileSync(salida,"utf8"),sitemapNoticias(notas,ahora+ms).xml);
  }
});

test("La firma enlaza a la redacción y la hora de actualización se ve solo cuando corresponde", () => {
  const original = {...nota, titulo: "Mercado de pases en el fútbol", bajada: "Actividad del día", portada: {alt:"Ilustración"}, cuerpo: [{tipo:"p",texto:"Texto de prueba"}]};
  for (const [idioma, config] of Object.entries(IDIOMAS)) {
    const n = {...original, idioma, paises:[Object.keys(config.paises)[0]], deporte:"futbol", publicado, actualizado: "2026-12-28T11:10:00-03:00"};
    const html = paginaNota(n,[n]);
    const perfil = config.legales[0]+"#redaccion";
    assert.ok(readFileSync(join(RAIZ,"public",config.legales[0]),"utf8").includes('id="redaccion"'));
    assert.ok(html.includes('rel="author" href="'+perfil+'"'));
    const [datos] = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(datos.author.url,"https://latente.ar"+perfil);
    assert.equal(datos.datePublished,publicado);
    assert.equal(datos.dateModified,n.actualizado);
    assert.ok(html.includes('<time datetime="'+n.actualizado+'">'));
    assert.ok(!paginaNota({...n,actualizado:publicado},[n]).includes('article:modified_time'));
  }
});
