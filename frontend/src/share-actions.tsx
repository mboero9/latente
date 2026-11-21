import { useEffect, useState } from "preact/hooks";
import { uiLocale } from "./ui-locale";
import type { Language } from "./i18n";
import "./share-actions.css";
import { MobileNBADaily } from "./mobile-nba-daily";
import { MobileUFCDaily } from "./ufc-daily";
import { SudamericanaFinalMobile } from "./sudamericana-final-mobile";

declare global {
  interface Window {
    LatenteShare?: {
      urlFor(path: string, method: string, kind?: string): string;
      share(options: {url: string; title: string; kind: string; method: string; text?: string}): Promise<string>;
    };
  }
}

const copy = {
  es: {label: "Compartir", link: "Copiar enlace", copied: "Enlace copiado", error: "No pudimos compartir. Copiá la dirección del navegador.", agenda: "Agenda de hoy", analysis: "Cómo interpretar una tabla de posiciones", detail: "Horarios de Argentina y una agenda lista para compartir", open: "Abrir agenda", native: "Más opciones"},
  en: {label: "Share", link: "Copy link", copied: "Link copied", error: "Sharing failed. Copy the address from your browser.", agenda: "Today's fixtures", analysis: "How to read a standings table (Spanish)", detail: "Argentina times and a schedule ready to share", open: "Open schedule", native: "More options"},
  pt: {label: "Compartilhar", link: "Copiar link", copied: "Link copiado", error: "Não foi possível compartilhar. Copie o endereço do navegador.", agenda: "Jogos de hoje", analysis: "Como ler uma classificação (em espanhol)", detail: "Horários da Argentina e uma agenda pronta para compartilhar", open: "Abrir agenda", native: "Mais opções"},
};

function currentLanguage(): Language {
  const locale = uiLocale();
  return locale.startsWith("en") ? "en" : locale.startsWith("pt") ? "pt" : "es";
}

export function ShareActions({title, path, kind = "pagina", language = currentLanguage(), showWhatsApp = true}: {
  title: string; path: string; kind?: string; language?: Language; showWhatsApp?: boolean;
}) {
  const [status, setStatus] = useState("");
  useEffect(() => setStatus(""), [path, language]);
  const t = copy[language];
  const send = async (method: "copy" | "whatsapp" | "native") => {
    setStatus("");
    try {
      if (!window.LatenteShare) throw new Error("Sharing unavailable");
      await window.LatenteShare.share({title, url: path, method, kind});
      if (method === "copy") setStatus(t.copied);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setStatus(t.error);
    }
  };
  return <div class="share-actions" role="group" aria-label={t.label} data-no-translate>
    {showWhatsApp && <a class="share-whatsapp" href={window.LatenteShare?.urlFor(path, "whatsapp", kind)
      ? `https://wa.me/?text=${encodeURIComponent(`${title}\n${window.LatenteShare.urlFor(path, "whatsapp", kind)}`)}`
      : `https://wa.me/?text=${encodeURIComponent(`${title}\nhttps://latente.ar${path}`)}`}
      target="_blank" rel="noopener noreferrer nofollow"
      onClick={e => {e.preventDefault(); void send("whatsapp");}}>WhatsApp ↗</a>}
    <button type="button" onClick={() => void send("copy")}>{t.link}</button>
    {typeof navigator.share === "function" &&
      <button type="button" onClick={() => void send("native")}>{t.native}</button>}
    <span class="share-feedback" role="status" aria-live="polite">{status}</span>
  </div>;
}

function AgendaDiscovery({language}: {language: Language}) {
  const t = copy[language];
  const path = `/partidos-hoy/${language === "es" ? "" : `?lang=${language}`}`;
  return <section class="organic-discovery" aria-label={t.agenda} data-no-translate>
    <div>
      <a class="organic-agenda-title" href={path}>{t.agenda} ↗</a>
      <p>{t.detail}</p>
      <p><a href="/analisis/leer-tabla-posiciones.html" hreflang="es">{t.analysis} ↗</a></p>
    </div>
    <ShareActions title={t.agenda + " · Latente"} path={path} kind="agenda" language={language} showWhatsApp={false}/>
  </section>;
}

export function OrganicDiscovery({language}: {language: Language}) {
  return <><SudamericanaFinalMobile/><MobileUFCDaily fallback={<MobileNBADaily fallback={<AgendaDiscovery language={language}/>}/>}/></>;
}


