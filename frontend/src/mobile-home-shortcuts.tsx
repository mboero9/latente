import { useState } from "preact/hooks";
import "./mobile-home-shortcuts.css";

/** Compact visual entry points, above the Home content on phones only. */
export function MobileHomeShortcuts() {
  const [photoFailed,setPhotoFailed]=useState(false);
  return <nav class="mobile-home-shortcuts" aria-label="Estadísticas de Colapinto y Messi">
    <a class="mobile-athlete-link mobile-colapinto" href="#/sport/f1/estadisticas">
      <span class="mobile-athlete-mark colapinto-43" aria-hidden="true">43<span>FC</span></span>
      <span><strong>Colapinto</strong><small class="colapinto-stats"><img src="/sports/formula-one-logo.svg" alt="Fórmula 1" width="24" height="6" />Stats</small></span><span aria-hidden="true">↗</span>
    </a>
    <a class="mobile-athlete-link mobile-messi" href="#/legends">
      <span class="mobile-athlete-mark messi-10" aria-hidden="true">
        {!photoFailed?<img src="/images/players/lionel-messi.webp" width="42" height="42" alt="" onError={()=>setPhotoFailed(true)}/>:"10"}
      </span>
      <span><strong>Messi</strong><small>Status - Records</small></span><span aria-hidden="true">↗</span>
    </a>
  </nav>;
}
