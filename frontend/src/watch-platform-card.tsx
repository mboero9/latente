import { useState } from "preact/hooks";
import { playStoreForOperator } from "./watch-play-store";
import { localWatchLogo, officialWatchFavicon, watchLogoInitials } from "./watch-logos";

export type WatchOperator = {
  name:string; url:string; coverage:string; logoDomain?:string; logoSrc?:string;
};

export function WatchPlatformCard({source,accessLabel}:{source:WatchOperator;accessLabel?:string}) {
  const store=playStoreForOperator(source.name,source.url);
  const localLogo=source.logoSrc || localWatchLogo(source.name);
  const officialFavicon=officialWatchFavicon(source.url);
  const logoSrc=localLogo || officialFavicon;
  const [failedLogoSrc, setFailedLogoSrc] = useState<string|null>(null);
  const fallback=watchLogoInitials(source.name);
  // Initials must be visible ONLY when no logo exists or both image sources fail.
  const hasWorkingLogo=Boolean(logoSrc && failedLogoSrc!==logoSrc);
  const brandMark=<>
    {!hasWorkingLogo && <span class="watch-logo-fallback" aria-hidden="true">{fallback}</span>}
    {hasWorkingLogo && <img class="watch-local-brand-image" src={logoSrc!}
      alt="" width="70" height="70" loading="lazy" decoding="async"
      onError={e=>{
        if (localLogo && officialFavicon && !e.currentTarget.dataset.faviconTried) {
          e.currentTarget.dataset.faviconTried="true";
          e.currentTarget.src=officialFavicon;
        } else { setFailedLogoSrc(logoSrc); }
      }} />}
  </>;
  return <article class="watch-platform-card">
    <div class="watch-platform-main">
      <div class="watch-3d-app-icon watch-official-app-icon">
        {store
          ? <a class="watch-logo-link" href={store.url} target="_blank"
              rel="noopener noreferrer" aria-label={`Abrir ${store.label} en Google Play`}>
              {brandMark}
            </a>
          : <div class="watch-logo-static" aria-label={source.name}>{brandMark}</div>}
      </div>
      <div class="watch-platform-copy">
        <h4>{source.name}</h4>
        <span class="watch-platform-caption">{accessLabel || "PLATAFORMA O GUÍA OFICIAL"}</span>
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
