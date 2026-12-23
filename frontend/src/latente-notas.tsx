import { useEffect, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { Language } from "./i18n";
import { NewsFilters } from "./latente-news";
import "./latente-notas.css";

// Notas propias de Latente. El contenido vive en content/notas y se publica como páginas
// estáticas; esta zona lee el resumen JSON del idioma elegido en el sitio y lo muestra
// como la portada de un diario: título, firma y foto, con la nota principal a lo ancho.
const VISIBLES = 7;
type Nota = { titulo: string; bajada: string; deporte: string; nombre_deporte: string; url: string; imagen: string; alt: string; foto?: { src: string; srcset: string; alt: string; credito: string; retrato?: boolean }; publicado: string; autor: string };

const NEWS_PATH: Record<Language, string> = { es: "/noticias/", en: "/en/news/", pt: "/pt/noticias/" };
const TEXTS: Record<Language, { latest: string; all: string; by: string; more: string; less: string; bySport: string; every: string; loading: string; error: string; retry: string; locale: string }> = {
  es: { latest: "Notas de Latente", all: "Ver todas", by: "Por", more: "Más notas", less: "Mostrar menos", bySport: "Por deporte", every: "Todos", loading: "Cargando notas…", error: "Las notas no están disponibles en este momento.", retry: "Reintentar", locale: "es-AR" },
  en: { latest: "Latente stories", all: "See all", by: "By", more: "More stories", less: "Show less", bySport: "By sport", every: "All", loading: "Loading stories…", error: "Stories are not available right now.", retry: "Try again", locale: "en-US" },
  pt: { latest: "Notícias do Latente", all: "Ver todas", by: "Por", more: "Mais notícias", less: "Mostrar menos", bySport: "Por esporte", every: "Todos", loading: "Carregando notícias…", error: "As notícias não estão disponíveis no momento.", retry: "Tentar de novo", locale: "pt-BR" },
};
const ALIASES: Record<string, string> = { tennis: "tenis", soccer: "futbol", football: "futbol", ufc: "mma" };

const toLanguage = (value: string | null): Language => value?.startsWith("en") ? "en" : value?.startsWith("pt") ? "pt" : "es";
/** Sigue el selector de idioma del encabezado, que actualiza <html lang>. */
function useSiteLanguage(): Language {
  const [language, setLanguage] = useState<Language>(() => {
    try { return toLanguage(localStorage.getItem("latente-language")); } catch { return "es"; }
  });
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setLanguage(toLanguage(root.lang)));
    observer.observe(root, { attributes: true, attributeFilter: ["lang"] });
    return () => observer.disconnect();
  }, []);
  return language;
}

type Clima = { ciudad: string; temperatura: number; unidad: string; condicion: string; icono: string };
/** Clima de la ciudad que corresponde a la zona horaria del navegador (/api/clima). Sin dato, no se muestra. */
function useClima(language: Language): Clima | null {
  const [clima, setClima] = useState<Clima | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const zona = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    void fetch(`/api/clima?idioma=${language}&zona=${encodeURIComponent(zona)}`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error("Sin clima"); return response.json(); })
      .then((body: { data: Clima }) => setClima(body.data))
      .catch(() => { if (!controller.signal.aborted) setClima(null); });
    return () => controller.abort();
  }, [language]);
  return clima;
}

/** «latente. news» con el punto celeste y la cursiva del logo. */
function Autor({ name }: { name: string }) {
  const parts = /^(\w+)(\.) (\w+)$/.exec(name);
  return <b>{parts ? <>{parts[1]}<em>.</em> <i>{parts[3]}</i></> : name}</b>;
}

/** Foto real con su crédito; si no carga, la ilustración propia de la nota. */
function NotaImagen({ note, main }: { note: Nota; main: boolean }) {
  const [failed, setFailed] = useState(false);
  const photo = failed ? undefined : note.foto;
  return <span class="latente-nota-imagen">
    {photo ? <img key="foto" class={photo.retrato ? "retrato" : undefined} src={photo.src} srcset={photo.srcset || undefined} sizes={main ? "(max-width:600px) 100vw, 440px" : "(max-width:600px) 50vw, 215px"} width="960" height="540" loading="lazy" decoding="async" alt={photo.alt} onError={() => setFailed(true)} />
      : <img key="ilustracion" src={note.imagen} width="1280" height="720" loading="lazy" decoding="async" alt={note.alt} />}
    {photo && <small>{photo.credito}</small>}
  </span>;
}

export function LatenteNotas({ sport, fallback }: { sport?: string; fallback?: ComponentChildren }) {
  const language = useSiteLanguage(), t = TEXTS[language], clima = useClima(language);
  const [notes, setNotes] = useState<{ language: Language; items: Nota[] } | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [category, setCategory] = useState("all");
  const [more, setMore] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setError(false); setCategory("all"); setMore(false);
    void fetch(`/notas/${language}.json`, { signal: controller.signal, cache: "no-cache" })
      .then(response => { if (!response.ok) throw new Error("Sin notas"); return response.json(); })
      .then((body: { notas?: Nota[] }) => {
        if (!Array.isArray(body.notas)) throw new Error("Formato incorrecto");
        setNotes({ language, items: body.notas });
      }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [language, attempt]);

  const ready = notes?.language === language ? notes.items : null;
  const scope = sport ? ALIASES[sport] || sport : "all";
  const inScope = (ready || []).filter(note => scope === "all" || note.deporte === scope);
  // En la página de un deporte sin notas propias se conserva la zona anterior de ese deporte.
  if (sport && fallback && (error || (ready && !inScope.length))) return <>{fallback}</>;

  const categories = scope === "all" ? [...new Set(inScope.map(note => note.deporte))] : [];
  const items = category === "all" ? inScope : inScope.filter(note => note.deporte === category);
  const today = new Date().toLocaleDateString(t.locale, { day: "numeric", month: "long", year: "numeric" });
  const shown = items.slice(0, more ? 24 : VISIBLES);
  return <section class="latente-news latente-notas panel latente-news--vertical" aria-label={t.latest}>
    <header class="latente-news-header latente-notas-cabezal" data-no-translate>
      <h2><a href={NEWS_PATH[language]}>{["claro", "oscuro"].map(theme => <img key={theme} class={`logo-${theme}`} src={`/images/brand/latente-news-cursiva-${theme}-1120.webp`} srcset={`/images/brand/latente-news-cursiva-${theme}-560.webp 560w, /images/brand/latente-news-cursiva-${theme}-1120.webp 1120w`} sizes="(max-width:600px) 90vw, 400px" width="1120" height="205" alt="Latente News" loading="lazy" />)}</a></h2>
      <div class="latente-news-heading-row latente-notas-edicion"><time>{today}</time>
        {clima && <span class="latente-notas-clima" title={`${clima.condicion} · MET Norway`}>{clima.ciudad}<img src={`/images/clima/${clima.icono}.svg`} width="24" height="24" alt={clima.condicion} /><strong>{clima.temperatura} {clima.unidad}</strong></span>}</div>
    </header>
    {categories.length > 1 && <NewsFilters categories={categories} category={category} onSelect={id => { setCategory(id); setMore(false); }}
      labels={{ heading: t.bySport, all: t.every, names: Object.fromEntries(inScope.map(note => [note.deporte, note.nombre_deporte])) }} />}
    {items.length ? <div class="latente-notas-diario" data-no-translate>{shown.map((note, index) =>
      // La primera va a lo ancho; si después queda una sola en la última fila, también.
      <a key={note.url} class={`latente-nota${index === 0 ? " es-principal" : index === shown.length - 1 && shown.length % 2 === 0 ? " es-ancha" : ""}`} href={note.url}>
        <h3>{note.titulo}</h3>
        {index === 0 && <p>{note.bajada}</p>}
        <span class="latente-nota-firma">{t.by} <Autor name={note.autor} /> · {note.nombre_deporte}</span>
        <NotaImagen note={note} main={index === 0} />
      </a>)}</div>
      : <div class="latente-news-no-data" data-no-translate role="status"><div><strong>{error ? t.error : t.loading}</strong></div>
        {error && <button type="button" onClick={() => setAttempt(value => value + 1)}>{t.retry}</button>}</div>}
    {items.length > 0 && <footer class="latente-news-footer" data-no-translate>
      {items.length > VISIBLES && <button type="button" aria-expanded={more} onClick={() => setMore(value => !value)}>{more ? t.less : t.more}</button>}
      <a href={NEWS_PATH[language]}>{t.all}</a></footer>}
  </section>;
}
