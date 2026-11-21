import { useEffect, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { useApi } from "./api";
import { UFC_QATAR_FEATURE, showUfcDaily, ufcDailyIsLive, type FeaturedFightStatus } from "./ufc-daily-model";
import "./ufc-daily.css";

function FightCard({fallback}:{fallback:ComponentChildren}) {
  const [clock,setClock]=useState(()=>Date.now());
  const [closed,setClosed]=useState(false);
  const eligible=showUfcDaily(clock)&&!closed;
  const {result}=useApi<FeaturedFightStatus>(eligible?"/api/combat/featured":null,30000);
  const status=result?.data;
  useEffect(()=>{
    const timer=window.setInterval(()=>setClock(Date.now()),15000);
    return ()=>window.clearInterval(timer);
  },[]);
  useEffect(()=>{
    if (status&&!showUfcDaily(Date.now(),status)) setClosed(true);
  },[status]);
  if (!eligible||!showUfcDaily(clock,status)) return <>{fallback}</>;
  const live=ufcDailyIsLive(clock,status);
  return <section class="ufc-daily" aria-label="Pelea del día: Kevin Vallejos contra Aljamain Sterling" data-no-translate>
    <header class="ufc-daily-header">
      <a class="ufc-daily-logo" href="#/sport/mma" aria-label="Ir a la sección MMA y UFC">
        <img src="/watch-logos/ufc.svg" width="60" height="28" alt="UFC"/>
      </a>
      <div><span class="ufc-daily-eyebrow">La pelea del día</span>
        <h2>UFC Qatar</h2><p>Coestelar · Peso pluma</p></div>
      <span class={"ufc-daily-date"+(live?" ufc-daily-date--live":"")}>
        <b>{live?"EN VIVO":"HOY"}</b><span>21 NOV</span>
      </span>
    </header>
    <div class="ufc-daily-stage">
      <div class="ufc-daily-fighter ufc-daily-fighter--arg">
        <div class="ufc-daily-portrait"><img src="/images/ufc/vallejos.webp" width="500" height="363"
          alt="Kevin Vallejos" decoding="async"/></div>
        <span class="ufc-daily-country">🇦🇷 Argentina</span>
        <strong><span>Kevin</span>Vallejos</strong>
        <span class="ufc-daily-record"><b>18–1</b> Récord</span>
      </div>
      <span class="ufc-daily-versus" aria-label="contra">VS</span>
      <div class="ufc-daily-fighter">
        <div class="ufc-daily-portrait"><img src="/images/ufc/sterling.webp" width="500" height="363"
          alt="Aljamain Sterling" decoding="async"/></div>
        <span class="ufc-daily-country">🇺🇸 Estados Unidos</span>
        <strong><span>Aljamain</span>Sterling</strong>
        <span class="ufc-daily-record"><b>26–5</b> Récord</span>
      </div>
    </div>
    <div class="ufc-daily-schedule" aria-label="Horarios de Argentina">
      <div><span>Preliminares</span><strong>12:00 <small>ARG</small></strong></div>
      <div><span>Cartelera estelar</span><strong>15:00 <small>ARG</small></strong></div>
    </div>
    <p class="ufc-daily-time-note">El horario de Vallejos–Sterling depende de las peleas previas.</p>
    <a class="ufc-daily-watch" href={UFC_QATAR_FEATURE.watch} target="_blank" rel="noopener noreferrer"
      aria-label="Dónde ver Vallejos contra Sterling en Argentina: Paramount+, requiere suscripción">
      <span class="ufc-daily-platform"><img src="/watch-logos/paramountplus.svg" width="76" height="32" alt="Paramount+"/></span>
      <span><strong>Dónde ver</strong><small>Paramount+ · Con suscripción</small></span>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <rect x="3" y="5" width="18" height="13" rx="3"/><path d="m10 9 5 3-5 3V9ZM8 21h8"/>
      </svg>
    </a>
    <footer class="ufc-daily-footer"><a href="#/sport/mma">Ver MMA / UFC</a>
      <a href={UFC_QATAR_FEATURE.source} target="_blank" rel="noopener noreferrer">Cartelera oficial</a></footer>
  </section>;
}

/** Replaces the mobile NBA slot for this fight only; restores it on completion. */
export function MobileUFCDaily({fallback}:{fallback:ComponentChildren}) {
  const [mobile,setMobile]=useState(()=>window.matchMedia("(max-width: 700px)").matches);
  useEffect(()=>{
    const media=window.matchMedia("(max-width: 700px)");
    const update=()=>setMobile(media.matches);
    media.addEventListener("change",update);
    return ()=>media.removeEventListener("change",update);
  },[]);
  return mobile?<FightCard fallback={fallback}/>:<>{fallback}</>;
}
