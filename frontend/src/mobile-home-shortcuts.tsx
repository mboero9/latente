import { useState } from "preact/hooks";
import type { Language } from "./i18n";
import "./mobile-home-shortcuts.css";

const NEWS: Record<Language, { path: string; text: string }> = {
  es: { path: "/noticias/", text: "Últimas noticias deportivas" },
  en: { path: "/en/news/", text: "Latest sports news" },
  pt: { path: "/pt/noticias/", text: "Últimas notícias esportivas" },
};

/** Compact visual entry points, above the Home content on phones only. */
export function MobileHomeShortcuts({ language }: { language: Language }) {
  const news=NEWS[language];
  const [photoFailed,setPhotoFailed]=useState(false);
  const [afaLogoFailed,setAfaLogoFailed]=useState(false);
  return <nav class="mobile-home-shortcuts" aria-label="Noticias y Messi">
    <a class="mobile-athlete-link mobile-news" href={news.path} aria-label={`latente. news: ${news.text}`} data-no-translate>
      <span class="mobile-news-logo" aria-hidden="true">
        {["claro", "oscuro"].map(theme => <img key={theme} class={`logo-${theme}`} src={`/images/brand/latente-news-cursiva-${theme}-560.webp`} width="560" height="102" alt="" decoding="async" />)}
      </span>
      <strong>{news.text}</strong>
    </a>
    <a class="mobile-athlete-link mobile-messi" href="#/legends" aria-label="Messi: stats y récords. Barcelona, Paris Saint-Germain, Inter Miami y selección argentina">
      <span class="mobile-athlete-mark messi-10" aria-hidden="true">
        {!photoFailed?<img src="/images/players/lionel-messi.webp" width="42" height="42" alt="" onError={()=>setPhotoFailed(true)}/>:"10"}
      </span>
      <span class="mobile-messi-copy">
        <span class="mobile-messi-teams" aria-hidden="true">
          <img src="/images/clubs/barcelona.webp" alt="" title="FC Barcelona" width="16" height="16" loading="lazy" decoding="async" />
          <img src="/images/clubs/paris-saint-germain.webp" alt="" title="Paris Saint-Germain" width="16" height="16" loading="lazy" decoding="async" />
          <img src="/images/clubs/inter-miami-cf.webp" alt="" title="Inter Miami CF" width="16" height="16" loading="lazy" decoding="async" />
          {afaLogoFailed
            ? <span class="mobile-messi-afa-fallback" title="Selección Argentina">AFA</span>
            : <img src="https://media.api-sports.io/football/teams/26.png" alt="" title="Selección Argentina · AFA" width="16" height="16" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setAfaLogoFailed(true)} />}
        </span>
        <strong>Messi</strong>
        <small>Stats · Récords</small>
      </span><span aria-hidden="true">↗</span>
    </a>
  </nav>;
}
