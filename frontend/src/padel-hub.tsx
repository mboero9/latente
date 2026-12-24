import { useState } from "preact/hooks";
import raw from "../content/padel/datos.json";
import type { Language } from "./i18n";
import { SportCountryFlag } from "./sport-country-flag";
import { SportNavLogo } from "./sport-nav-logo";
import { useSiteLanguage } from "./site-language";
import { apellido, diasHasta, enIdioma, estado, mundiales, PUNTOS, siguiente, temporada, titulos, ultimoConFinal,
  type Categoria, type DatosPadel, type Genero, type Torneo } from "./padel-model";
import "./padel.css";

// Los datos viven en content/padel/datos.json: los actualiza la tarea diaria de Latente y los valida
// scripts/padel/datos.mjs. No se leen páginas de la FIP ni de Premier Padel en forma automática.
const DATOS = raw as unknown as DatosPadel;
type Vista = "torneos" | "ranking" | "campeones" | "mundial";
const VISTAS: Vista[] = ["torneos", "ranking", "campeones", "mundial"];
const LOCALE: Record<Language, string> = { es: "es-AR", en: "en-US", pt: "pt-BR" };

const TEXTOS = {
  es: {
    seccion: "LATENTE · DEPORTES", titulo: "Pádel", bajada: "Los torneos más importantes del mundo y el ranking con los mejores.",
    vistas: { torneos: "Torneos", ranking: "Ranking", campeones: "Campeones", mundial: "Mundial" }, menu: "Secciones de pádel",
    proximo: "Próximo torneo", enJuego: "Se juega ahora", faltan: (n: number) => n === 1 ? "Empieza mañana" : `Faltan ${n} días`, hastaEl: (f: string) => `Hasta el ${f}`,
    ultimos: "Últimos campeones", numeroUno: "N.º 1 del mundo", puntos: "puntos", hombres: "Masculino", mujeres: "Femenino", rama: "Elegir rama",
    temporada: "Temporada", todas: "Todos", categorias: { major: "Majors", p1: "P1", p2: "P2", finals: "Finals", mundial: "Internacionales" } as Record<Categoria, string>,
    una: { major: "Major", p1: "P1", p2: "P2", finals: "Finals", mundial: "Internacional" } as Record<Categoria, string>, filtrar: "Filtrar por categoría",
    terminado: "Terminado", aConfirmar: "Resultado a confirmar", torneos: (n: number) => `${n} ${n === 1 ? "torneo" : "torneos"}`,
    reparto: "Puntos para el campeón", calendario: (f: string) => `Calendario revisado el ${f}. Puede haber cambios.`, oficial: "Calendario oficial de la FIP",
    ranking: "Ranking mundial FIP", al: (f: string) => `Al ${f}. Se actualiza todas las semanas.`, pais: "País", todosPaises: "Todos los países", rankingOficial: "Ranking oficial de la FIP",
    subio: (n: number) => `Subió ${n}`, bajo: (n: number) => `Bajó ${n}`, titulos: (y: number) => `Títulos de ${y} por pareja`, finales: (y: number) => `Todas las finales de ${y}`,
    majors: (n: number) => `${n} ${n === 1 ? "Major" : "Majors"}`, a: "Le ganaron a", mundialTitulo: "Mundial de selecciones", mundialBajada: "Títulos por país desde 1992.", edicion: "Edición",
    sinFinal: "No se jugó la final", ultimaFinal: "Finales del Mundial 2026, en Doha", fuentes: "Fuentes", sinDatos: "Todavía no hay finales jugadas en esta temporada.",
  },
  en: {
    seccion: "LATENTE · SPORTS", titulo: "Padel", bajada: "The world's biggest tournaments and the ranking of the best players.",
    vistas: { torneos: "Tournaments", ranking: "Ranking", campeones: "Champions", mundial: "World Cup" }, menu: "Padel sections",
    proximo: "Next tournament", enJuego: "Playing now", faltan: (n: number) => n === 1 ? "Starts tomorrow" : `${n} days to go`, hastaEl: (f: string) => `Until ${f}`,
    ultimos: "Latest champions", numeroUno: "World No. 1", puntos: "points", hombres: "Men", mujeres: "Women", rama: "Choose draw",
    temporada: "Season", todas: "All", categorias: { major: "Majors", p1: "P1", p2: "P2", finals: "Finals", mundial: "International" } as Record<Categoria, string>,
    una: { major: "Major", p1: "P1", p2: "P2", finals: "Finals", mundial: "International" } as Record<Categoria, string>, filtrar: "Filter by category",
    terminado: "Finished", aConfirmar: "Result to be confirmed", torneos: (n: number) => `${n} ${n === 1 ? "tournament" : "tournaments"}`,
    reparto: "Points for the champion", calendario: (f: string) => `Calendar checked on ${f}. Dates may change.`, oficial: "Official FIP calendar",
    ranking: "FIP world ranking", al: (f: string) => `As of ${f}. Updated every week.`, pais: "Country", todosPaises: "All countries", rankingOficial: "Official FIP ranking",
    subio: (n: number) => `Up ${n}`, bajo: (n: number) => `Down ${n}`, titulos: (y: number) => `${y} titles by pair`, finales: (y: number) => `Every ${y} final`,
    majors: (n: number) => `${n} ${n === 1 ? "Major" : "Majors"}`, a: "Beat", mundialTitulo: "National teams World Cup", mundialBajada: "Titles by country since 1992.", edicion: "Edition",
    sinFinal: "Final not played", ultimaFinal: "2026 World Cup finals, in Doha", fuentes: "Sources", sinDatos: "No finals have been played this season yet.",
  },
  pt: {
    seccion: "LATENTE · ESPORTES", titulo: "Padel", bajada: "Os torneios mais importantes do mundo e o ranking dos melhores.",
    vistas: { torneos: "Torneios", ranking: "Ranking", campeones: "Campeões", mundial: "Mundial" }, menu: "Seções de padel",
    proximo: "Próximo torneio", enJuego: "Em disputa agora", faltan: (n: number) => n === 1 ? "Começa amanhã" : `Faltam ${n} dias`, hastaEl: (f: string) => `Até ${f}`,
    ultimos: "Últimos campeões", numeroUno: "N.º 1 do mundo", puntos: "pontos", hombres: "Masculino", mujeres: "Feminino", rama: "Escolher chave",
    temporada: "Temporada", todas: "Todos", categorias: { major: "Majors", p1: "P1", p2: "P2", finals: "Finals", mundial: "Internacionais" } as Record<Categoria, string>,
    una: { major: "Major", p1: "P1", p2: "P2", finals: "Finals", mundial: "Internacional" } as Record<Categoria, string>, filtrar: "Filtrar por categoria",
    terminado: "Encerrado", aConfirmar: "Resultado a confirmar", torneos: (n: number) => `${n} ${n === 1 ? "torneio" : "torneios"}`,
    reparto: "Pontos para o campeão", calendario: (f: string) => `Calendário revisado em ${f}. Pode haver mudanças.`, oficial: "Calendário oficial da FIP",
    ranking: "Ranking mundial FIP", al: (f: string) => `Em ${f}. Atualizado toda semana.`, pais: "País", todosPaises: "Todos os países", rankingOficial: "Ranking oficial da FIP",
    subio: (n: number) => `Subiu ${n}`, bajo: (n: number) => `Caiu ${n}`, titulos: (y: number) => `Títulos de ${y} por dupla`, finales: (y: number) => `Todas as finais de ${y}`,
    majors: (n: number) => `${n} ${n === 1 ? "Major" : "Majors"}`, a: "Venceram", mundialTitulo: "Mundial de seleções", mundialBajada: "Títulos por país desde 1992.", edicion: "Edição",
    sinFinal: "A final não foi disputada", ultimaFinal: "Finais do Mundial de 2026, em Doha", fuentes: "Fontes", sinDatos: "Ainda não há finais disputadas nesta temporada.",
  },
};
type T = typeof TEXTOS.es;

const utc = (d: string) => new Date(d + "T12:00:00Z");
const fecha = (d: string, l: Language, anio = true) => utc(d).toLocaleDateString(LOCALE[l], { day: "numeric", month: "long", ...(anio ? { year: "numeric" } : {}), timeZone: "UTC" });
const rango = (t: Torneo, l: Language) => new Intl.DateTimeFormat(LOCALE[l], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).formatRange(utc(t.inicio), utc(t.fin));
const mesCorto = (d: string, l: Language) => utc(d).toLocaleDateString(LOCALE[l], { month: "short", timeZone: "UTC" }).replace(".", "");
const numero = (n: number, l: Language) => new Intl.NumberFormat(LOCALE[l]).format(n);
const nombrePais = (codigo: string, l: Language) => { try { return new Intl.DisplayNames([LOCALE[l]], { type: "region" }).of(codigo) || codigo; } catch { return codigo; } };
const pareja = (p: string[]) => p.map(apellido).join(" / ");

const lugar = (t: Torneo, l: Language) => [enIdioma(t.ciudad, l), nombrePais(t.pais, l)].filter((x, i, todo) => x && todo.indexOf(x) === i).join(", ");

function Bandera({ codigo }: { codigo: string }) {
  const [falla, setFalla] = useState(false);
  return falla ? null : <img class="padel-bandera" src={`https://flagcdn.com/32x24/${codigo.toLowerCase()}.png`} width="19" height="14" alt="" loading="lazy" onError={() => setFalla(true)} />;
}
function Fuentes({ t, lista, oficial, texto }: { t: T; lista: { medio: string; url: string }[]; oficial?: string; texto?: string }) {
  return <p class="padel-fuentes">{t.fuentes}: {oficial && <><a href={oficial} target="_blank" rel="noopener noreferrer">{texto}</a>, </>}
    {lista.map((f, i) => <>{i > 0 && ", "}<a href={f.url} key={f.url} target="_blank" rel="noopener noreferrer">{f.medio}</a></>)}.</p>;
}
function Ramas({ t, genero, elegir }: { t: T; genero: Genero; elegir: (g: Genero) => void }) {
  return <div class="padel-ramas" role="group" aria-label={t.rama}>{(["hombres", "mujeres"] as const).map(g =>
    <button type="button" key={g} aria-pressed={genero === g} onClick={() => elegir(g)}>{t[g]}</button>)}</div>;
}
/** Cancha de pádel vista desde arriba: líneas de saque, red y paredes de vidrio. */
function Cancha() {
  return <svg class="padel-cancha" viewBox="0 0 400 200" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <rect class="padel-vidrio" x="6" y="6" width="388" height="188" rx="3" /><path class="padel-lineas" d="M61 6v188M339 6v188M61 100h278" />
    <path class="padel-red" d="M200 0v200" /></svg>;
}

function Portada({ t, l, hoy }: { t: T; l: Language; hoy: string }) {
  const s = siguiente(DATOS.torneos, hoy), u = ultimoConFinal(DATOS.torneos, hoy), jugando = s && estado(s, hoy) === "en-juego";
  const primeros = (g: Genero) => DATOS.ranking[g].filter(j => j.puesto === 1);
  return <div class="padel-portada">
    {s && <article class="padel-siguiente"><Cancha />
      <div><span class="padel-aviso">{jugando ? t.enJuego : t.proximo}</span><h2>{enIdioma(s.nombre, l)}</h2>
        <p>{rango(s, l)}<br />{lugar(s, l)}</p>
        <strong>{jugando ? t.hastaEl(fecha(s.fin, l, false)) : t.faltan(diasHasta(s.inicio, hoy))}</strong></div></article>}
    <dl class="padel-datos">
      {(["hombres", "mujeres"] as const).map(g => <div key={g}><dt>{t.numeroUno} · {t[g]}</dt>
        <dd><strong>{primeros(g).map(j => apellido(j.nombre)).join(" / ")}</strong><span>{numero(primeros(g)[0].puntos, l)} {t.puntos}</span></dd></div>)}
      {u && <div class="padel-dato-ancho"><dt>{t.ultimos} · {enIdioma(u.nombre, l)}</dt>
        <dd><strong>{pareja(u.final!.hombres.campeones)}</strong><strong>{pareja(u.final!.mujeres.campeones)}</strong></dd></div>}
    </dl>
  </div>;
}

function FilaTorneo({ torneo: x, t, l, hoy }: { torneo: Torneo; t: T; l: Language; hoy: string }) {
  const e = estado(x, hoy), mismoMes = x.inicio.slice(0, 7) === x.fin.slice(0, 7), dia = (d: string) => Number(d.slice(8));
  return <li class={`padel-torneo es-${e}`}>
    <time dateTime={x.inicio}><b>{dia(x.inicio)}–{dia(x.fin)}</b><span>{mesCorto(x.inicio, l)}{!mismoMes && `–${mesCorto(x.fin, l)}`}</span></time>
    <div class="padel-torneo-datos"><h4>{enIdioma(x.nombre, l)}</h4>
      <p><Bandera codigo={x.pais} />{lugar(x, l)}</p>
      {x.sede && e !== "terminado" && <p>{x.sede}</p>}
      {e === "en-juego" && <p class="padel-vivo">{t.enJuego}</p>}
      {x.final && <dl>{(["hombres", "mujeres"] as const).map(g => <div key={g}><dt>{t[g]}</dt><dd>{pareja(x.final![g].campeones)}</dd></div>)}</dl>}
      {x.selecciones && <dl>{(["hombres", "mujeres"] as const).map(g => <div key={g}><dt>{t[g]}</dt><dd>{nombrePais(x.selecciones![g].campeon, l)}</dd></div>)}</dl>}
      {e === "terminado" && !x.final && !x.selecciones && !x.sin_resultado && <p class="padel-pendiente">{t.aConfirmar}</p>}</div>
    <span class={`padel-categoria es-${x.categoria}`}>{t.una[x.categoria]}</span>
  </li>;
}
function Torneos({ t, l, hoy }: { t: T; l: Language; hoy: string }) {
  const anios = [...new Set(DATOS.torneos.map(temporada))].sort((a, b) => b - a), s = siguiente(DATOS.torneos, hoy);
  const [anio, setAnio] = useState(s ? temporada(s) : anios[0]), [categoria, setCategoria] = useState<Categoria | "todas">("todas");
  const deAnio = DATOS.torneos.filter(x => temporada(x) === anio), categorias = (["major", "p1", "p2", "finals", "mundial"] as const).filter(c => deAnio.some(x => x.categoria === c));
  const visibles = deAnio.filter(x => categoria === "todas" || x.categoria === categoria);
  const meses = [...new Set(visibles.map(x => x.inicio.slice(0, 7)))];
  return <>
    <div class="padel-filtros">
      <div class="padel-ramas" role="group" aria-label={t.temporada}>{anios.map(a => <button type="button" key={a} aria-pressed={anio === a}
        onClick={() => { setAnio(a); if (categoria !== "todas" && !DATOS.torneos.some(x => temporada(x) === a && x.categoria === categoria)) setCategoria("todas"); }}>{a}</button>)}</div>
      <div class="padel-chips" role="group" aria-label={t.filtrar}>{(["todas", ...categorias] as const).map(c =>
        <button type="button" key={c} aria-pressed={categoria === c} onClick={() => setCategoria(c)}>{c === "todas" ? t.todas : t.categorias[c]} <small>{c === "todas" ? deAnio.length : deAnio.filter(x => x.categoria === c).length}</small></button>)}</div>
    </div>
    <p class="padel-nota" role="status">{t.torneos(visibles.length)}. {t.calendario(fecha(DATOS.calendario.revisado, l))}</p>
    {meses.map(m => <section class="padel-mes" key={m}><h3>{utc(m + "-01").toLocaleDateString(LOCALE[l], { month: "long", timeZone: "UTC" })}</h3>
      <ul>{visibles.filter(x => x.inicio.startsWith(m)).map(x => <FilaTorneo key={x.id} torneo={x} t={t} l={l} hoy={hoy} />)}</ul></section>)}
    <dl class="padel-puntos"><div><dt>{t.reparto}</dt></div>{(["major", "finals", "p1", "p2"] as const).map(c => <div key={c}><dt><span class={`padel-categoria es-${c}`}>{t.una[c]}</span></dt><dd>{numero(PUNTOS[c]!, l)}</dd></div>)}</dl>
    <Fuentes t={t} lista={DATOS.calendario.fuentes} oficial={DATOS.calendario.oficial} texto={t.oficial} />
  </>;
}

function Ranking({ t, l, genero, elegir }: { t: T; l: Language; genero: Genero; elegir: (g: Genero) => void }) {
  const [pais, setPais] = useState("todos"), lista = DATOS.ranking[genero], max = lista[0].puntos;
  const paises = [...new Set(lista.map(j => j.pais))].sort((a, b) => nombrePais(a, l).localeCompare(nombrePais(b, l)));
  const activo = paises.includes(pais) ? pais : "todos";
  return <>
    <div class="padel-cabezal"><h2>{t.ranking}</h2><p class="padel-nota">{t.al(fecha(DATOS.ranking.fecha, l))}</p></div>
    <div class="padel-filtros"><Ramas t={t} genero={genero} elegir={elegir} />
      <label class="padel-pais">{t.pais}<select value={activo} onChange={e => setPais(e.currentTarget.value)}><option value="todos">{t.todosPaises}</option>
        {paises.map(p => <option value={p} key={p}>{nombrePais(p, l)}</option>)}</select></label></div>
    <ol class="padel-ranking">{lista.filter(j => activo === "todos" || j.pais === activo).map(j => { const cambio = j.anterior ? j.anterior - j.puesto : 0;
      return <li key={j.nombre} class={j.puesto <= 3 ? "es-podio" : undefined}><b>{j.puesto}</b>
        <div><strong>{j.nombre}</strong><SportCountryFlag code={j.pais} /></div>
        <span class="padel-ranking-puntos"><strong>{numero(j.puntos, l)}</strong><small>{cambio ? <em class={cambio > 0 ? "sube" : "baja"}>{cambio > 0 ? "▲" : "▼"} <span class="sr-only">{cambio > 0 ? t.subio(cambio) : t.bajo(-cambio)}</span><span aria-hidden="true">{Math.abs(cambio)}</span></em> : t.puntos}</small></span>
        <i aria-hidden="true" style={`--parte:${(j.puntos / max * 100).toFixed(1)}%`} /></li>; })}</ol>
    <Fuentes t={t} lista={DATOS.ranking.fuentes} oficial={DATOS.ranking.oficial} texto={t.rankingOficial} />
  </>;
}

function Campeones({ t, l, genero, elegir }: { t: T; l: Language; genero: Genero; elegir: (g: Genero) => void }) {
  const anios = [...new Set(DATOS.torneos.filter(x => x.final).map(temporada))].sort((a, b) => b - a), [anio, setAnio] = useState(anios[0]);
  const filas = titulos(DATOS.torneos, anio, genero), max = filas[0]?.total || 1, finales = DATOS.torneos.filter(x => x.final && temporada(x) === anio).reverse();
  return <>
    <div class="padel-filtros"><Ramas t={t} genero={genero} elegir={elegir} />
      {anios.length > 1 && <div class="padel-ramas" role="group" aria-label={t.temporada}>{anios.map(a => <button type="button" key={a} aria-pressed={anio === a} onClick={() => setAnio(a)}>{a}</button>)}</div>}</div>
    {!filas.length ? <p class="padel-nota">{t.sinDatos}</p> : <>
      <h2>{t.titulos(anio)}</h2>
      <ul class="padel-barras">{filas.map(f => <li key={f.pareja.join()}><span>{pareja(f.pareja)}</span><small>{f.majors > 0 && t.majors(f.majors)}</small><b>{f.total}</b><i aria-hidden="true" style={`--parte:${f.total / max * 100}%`} /></li>)}</ul>
      <h2>{t.finales(anio)}</h2>
      <ul class="padel-finales">{finales.map(x => { const f = x.final![genero]; return <li key={x.id}>
        <span class={`padel-categoria es-${x.categoria}`}>{t.una[x.categoria]}</span><small>{enIdioma(x.nombre, l)} · {fecha(x.fin, l, false)}</small>
        <p><strong>{pareja(f.campeones)}</strong><b>{f.marcador}</b></p><p class="padel-rival">{t.a} {pareja(f.rivales)}</p></li>; })}</ul></>}
    <Fuentes t={t} lista={DATOS.resultados.fuentes} />
  </>;
}

function Mundial({ t, l, genero, elegir }: { t: T; l: Language; genero: Genero; elegir: (g: Genero) => void }) {
  const filas = mundiales(DATOS, genero), max = filas[0].total, ultimo = DATOS.torneos.filter(x => x.selecciones).at(-1);
  return <>
    <div class="padel-cabezal"><h2>{t.mundialTitulo}</h2><p class="padel-nota">{t.mundialBajada}</p></div>
    <div class="padel-filtros"><Ramas t={t} genero={genero} elegir={elegir} /></div>
    <ul class="padel-barras">{filas.map(f => <li key={f.pais}><span><SportCountryFlag code={f.pais} /></span><small /><b>{f.total}</b><i aria-hidden="true" style={`--parte:${f.total / max * 100}%`} /></li>)}</ul>
    {ultimo && <><h2>{t.ultimaFinal}</h2><ul class="padel-finales">{(["hombres", "mujeres"] as const).map(g => { const s = ultimo.selecciones![g]; return <li key={g}><small>{t[g]}</small>
      <p><strong>{nombrePais(s.campeon, l)}</strong><b>{s.marcador}</b></p><p class="padel-rival">{t.a} {nombrePais(s.rival, l)}</p></li>; })}</ul></>}
    <div class="table-scroll panel padel-tabla" role="region" tabIndex={0} aria-label={t.mundialTitulo}><table><thead><tr><th scope="col">{t.edicion}</th><th scope="col">{t.hombres}</th><th scope="col">{t.mujeres}</th></tr></thead>
      <tbody>{DATOS.mundial.ediciones.map(e => <tr key={e.anio}><th scope="row">{e.anio}</th>{(["hombres", "mujeres"] as const).map(g => <td key={g}>{e[g] ? <SportCountryFlag code={e[g]!} /> : t.sinFinal}</td>)}</tr>)}</tbody></table></div>
    <Fuentes t={t} lista={DATOS.mundial.fuentes} />
  </>;
}

export function PadelPage({ section }: { section?: string }) {
  const l = useSiteLanguage(), t = TEXTOS[l] as T;
  const [vista, setVista] = useState<Vista>(VISTAS.includes(section as Vista) ? section as Vista : "torneos"), [genero, setGenero] = useState<Genero>("hombres");
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  const comun = { t, l, genero, elegir: setGenero };
  return <section class="sport-landing padel" data-no-translate aria-labelledby="padel-titulo">
    <div class="view-heading"><div><span class="eyebrow">{t.seccion}</span>
      <h1 class="sport-title-with-brand" id="padel-titulo"><SportNavLogo slug="padel" fallback="🎾" /> {t.titulo}</h1><p>{t.bajada}</p></div></div>
    <Portada t={t} l={l} hoy={hoy} />
    <nav class="padel-vistas" aria-label={t.menu}>{VISTAS.map(v => <button type="button" key={v} aria-pressed={vista === v} onClick={() => setVista(v)}>{t.vistas[v]}</button>)}</nav>
    <div class="padel-contenido">
      {vista === "torneos" ? <Torneos t={t} l={l} hoy={hoy} /> : vista === "ranking" ? <Ranking {...comun} /> : vista === "campeones" ? <Campeones {...comun} /> : <Mundial {...comun} />}
    </div>
  </section>;
}
