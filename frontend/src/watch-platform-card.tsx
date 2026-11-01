import { playStoreForOperator } from "./watch-play-store";

export type WatchOperator = {
  name:string; url:string; coverage:string; logoDomain?:string;
};

export function WatchPlatformCard({source}:{source:WatchOperator}) {
  const store=playStoreForOperator(source.name,source.url);
  const domain=source.logoDomain || new URL(source.url).hostname;
  return <article class="watch-platform-card">
    <div class="watch-platform-main">
      <div class="watch-3d-app-icon watch-official-app-icon" aria-hidden="true">
        {store ? <a class="watch-logo-link" href={store.url} target="_blank"
            rel="noopener noreferrer" aria-label={`Abrir ${store.label} en Google Play`}>
          <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`}
            alt="" width="48" height="48" loading="lazy" decoding="async" />
        </a> : <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`}
            alt="" width="48" height="48" loading="lazy" decoding="async" />}
      </div>
      <div class="watch-platform-copy">
        <h4>{source.name}</h4>
        <span class="watch-platform-caption">PLATAFORMA O GUÍA OFICIAL</span>
      </div>
    </div>
    <p>{source.coverage}</p>
    <div class="watch-platform-actions">
      <a class="watch-button-primary" href={source.url} target="_blank"
        rel="noopener noreferrer" aria-label={`Consultar web oficial de ${source.name}`}>
        Ver sitio <span aria-hidden="true">↗</span>
      </a>
      {store && <a class="watch-button-store" href={store.url} target="_blank"
        rel="noopener noreferrer" aria-label={`Abrir ${store.label} en Google Play`}>
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
          <path d="m4 2 13.3 10L4 22V2Z" fill="#24c879"/>
          <path d="m4 2 8.3 8.1L17.3 12 4 2Z" fill="#5ca9ff"/>
          <path d="m4 22 8.3-8.1L17.3 12 4 22Z" fill="#f7c54b"/>
          <path d="m17.3 12 3.1-1.8c1.2.7 1.2 2.9 0 3.6L17.3 12Z" fill="#fc645b"/>
        </svg>
        Google Play · {store.label}
      </a>}
    </div>
  </article>;
}
