import { useState } from "preact/hooks";
import "./mobile-home-shortcuts.css";

/** Compact visual entry points, above the Home content on phones only. */
export function MobileHomeShortcuts() {
  const [photoFailed,setPhotoFailed]=useState(false);
  const [afaLogoFailed,setAfaLogoFailed]=useState(false);
  return <nav class="mobile-home-shortcuts" aria-label="Estadísticas de Colapinto y Messi">
    <a class="mobile-athlete-link mobile-colapinto" href="#/sport/f1/estadisticas">
      <span class="mobile-athlete-mark colapinto-43" aria-hidden="true"><strong>43</strong><img src="/logos/f1/alpine.png" alt="" width="34" height="17" loading="lazy" decoding="async" /></span>
      <span><strong>Colapinto</strong><small class="colapinto-stats"><img src="/sports/formula-one-logo.svg" alt="Fórmula 1" width="24" height="6" />Stats</small></span><span aria-hidden="true">↗</span>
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
