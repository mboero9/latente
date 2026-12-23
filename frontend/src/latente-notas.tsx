import { useEffect, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { Language } from "./i18n";
import { NewsFilters } from "./latente-news";
import "./latente-notas.css";

// Notas propias de Latente. El contenido vive en content/notas y se publica como páginas
// estáticas; esta zona lee el resumen JSON del idioma elegido en el sitio.
type Nota = { titulo: string; bajada: string; deporte: string; nombre_deporte: string; url: string; imagen: string; alt: string; foto?: { src: string; srcset: string; alt: string; credito: string }; publicado: string; autor: string };

const NEWS_PATH: Record<Language, string> = { es: "/noticias/", en: "/en/news/", pt: "/pt/noticias/" };
const TEXTS: Record<Language, { title: string; region: string; latest: string; all: string; edition: string; by: string; more: string; less: string; bySport: string; every: string; loading: string; error: string; retry: string; locale: string }> = {
  es: { title: "Noticias", region: "Argentina, España y Sudamérica", latest: "Notas de Latente", all: "Ver todas", edition: "Edición", by: "Por", more: "Más notas", less: "Mostrar menos", bySport: "Por deporte", every: "Todos", loading: "Cargando notas…", error: "Las notas no están disponibles en este momento.", retry: "Reintentar", locale: "es-AR" },
  en: { title: "News", region: "United States, Canada and UK", latest: "Latente stories", all: "See all", edition: "Edition", by: "By", more: "More stories", less: "Show less", bySport: "By sport", every: "All", loading: "Loading stories…", error: "Stories are not available right now.", retry: "Try again", locale: "en-US" },
  pt: { title: "Notícias", region: "Brasil e Portugal", latest: "Notícias do Latente", all: "Ver todas", edition: "Edição", by: "Por", more: "Mais notícias", less: "Mostrar menos", bySport: "Por esporte", every: "Todos", loading: "Carregando notícias…", error: "As notícias não estão disponíveis no momento.", retry: "Tentar de novo", locale: "pt-BR" },
};
const ALIASES: Record<string, string> = { tennis: "tenis", soccer: "futbol", football: "futbol" };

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

/** Foto real con su crédito; si no carga, la ilustración propia de la nota. */
function NotaImagen({ note }: { note: Nota }) {
  const [failed, setFailed] = useState(false);
  const photo = failed ? undefined : note.foto;
  return <span class="latente-nota-imagen">
    {photo ? <img key="foto" src={photo.src} srcset={photo.srcset || undefined} sizes="(max-width:600px) 100vw, 380px" width="960" height="540" loading="lazy" decoding="async" alt={photo.alt} onError={() => setFailed(true)} />
      : <img key="ilustracion" src={note.imagen} width="1280" height="720" loading="lazy" decoding="async" alt={note.alt} />}
    {photo && <small>{photo.credito}</small>}
  </span>;
}

export function LatenteNotas({ sport, fallback }: { sport?: string; fallback?: ComponentChildren }) {
  const language = useSiteLanguage(), t = TEXTS[language];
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
  const date = (value: string) => new Date(value).toLocaleDateString(t.locale, { timeZone: "America/Argentina/Buenos_Aires", day: "numeric", month: "short", year: "numeric" });
  const latest = inScope[0];
  return <section class="latente-news latente-notas panel latente-news--vertical" aria-label={t.latest}>
    <header class="latente-news-header" data-no-translate>
      <div class="latente-news-brand"><span class="latente-logo latente-news-logo"><img src="/images/brand/latente-logo-420.webp" width="111" height="37" loading="lazy" decoding="async" alt="Latente" /></span>
        <span class="latente-news-wordmark" role="img" aria-label={t.title}><span>{t.title.toLowerCase()}</span><b>.</b></span></div>
      <div class="latente-news-heading-row"><div><span class="latente-notas-region">{t.region}</span>
        <h2>{scope === "all" ? t.latest : latest?.nombre_deporte || t.latest}</h2></div>
        <a href={NEWS_PATH[language]}>{t.all} <span aria-hidden="true"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12 12 4M4 4h8v8"/></svg></span></a></div>
    </header>
    {categories.length > 1 && <NewsFilters categories={categories} category={category} onSelect={id => { setCategory(id); setMore(false); }}
      labels={{ heading: t.bySport, all: t.every, names: Object.fromEntries(inScope.map(note => [note.deporte, note.nombre_deporte])) }} />}
    {latest && <small class="latente-news-edition" data-no-translate>{t.edition}: {date(latest.publicado)} · {t.by} {latest.autor}</small>}
    {items.length ? <div class="latente-news-grid" data-no-translate>{(more ? items.slice(0, 9) : items.slice(0, 3)).map(note =>
      <a key={note.url} class="latente-news-card latente-nota" href={note.url}>
        <NotaImagen note={note} />
        <div class="latente-news-copy">
          <small>{note.nombre_deporte} · {date(note.publicado)}</small>
          <h3>{note.titulo}</h3>
          <p class="latente-news-summary">{note.bajada}</p>
          <span class="latente-nota-firma">{t.by} {note.autor}</span>
        </div>
      </a>)}</div>
      : <div class="latente-news-no-data" data-no-translate role="status"><div><strong>{error ? t.error : t.loading}</strong></div>
        {error && <button type="button" onClick={() => setAttempt(value => value + 1)}>{t.retry}</button>}</div>}
    {items.length > 3 && <footer class="latente-news-footer" data-no-translate>
      <button type="button" aria-expanded={more} onClick={() => setMore(value => !value)}>{more ? t.less : t.more}</button></footer>}
  </section>;
}
