import {useEffect, useState} from "preact/hooks";
import {useApi} from "./api";
import {CLOSE, RING_WALK_ESTIMATE, fightView, showFight, type Coverage} from "./joshua-fury-model";
import "./joshua-fury.css";

const sources = {
  cbs: "https://www.cbssports.com/boxing/news/tyson-fury-vs-anthony-joshua-live-updates-results-undercard-scorecard/live/",
  mma: "https://www.mmafighting.com/boxing/525571/tyson-fury-vs-anthony-joshua-live-round-by-round-updates",
  netflix: "https://www.netflix.com/tudum/features/tyson-fury-anthony-joshua-full-fight-card-results-winners",
};
const labels = {
  es: {category:"Boxeo · Peso pesado", watch:"Dónde ver", wait:"A la espera del primer round",
    approx:"Salida al ring", round:"Último round", onAir:"Estelar en Netflix", retry:"Actualización demorada",
    total:"Total", card:"Tarjeta no oficial", log:"Round por round", won:"Ganó", draw:"Empate", decision:"por decisión"},
  en: {category:"Boxing · Heavyweight", watch:"Watch on", wait:"Awaiting the first round",
    approx:"Ring walks", round:"Latest round", onAir:"Main event on Netflix", retry:"Updates delayed",
    total:"Total", card:"Unofficial card", log:"Round by round", won:"Winner", draw:"Draw", decision:"by decision"},
  pt: {category:"Boxe · Peso pesado", watch:"Onde ver", wait:"Aguardando o primeiro round",
    approx:"Entrada no ringue", round:"Último round", onAir:"Luta principal na Netflix", retry:"Atualização atrasada",
    total:"Total", card:"Cartão não oficial", log:"Round a round", won:"Venceu", draw:"Empate", decision:"por decisão"},
};

export function JoshuaFury({language}:{language: keyof typeof labels}) {
  const [now, setNow] = useState(Date.now);
  const active = showFight(now);
  const {result, error} = useApi<Coverage>(active ? "/api/combat/joshua-fury" : null, 30000);
  useEffect(() => {
    if (Date.now() >= CLOSE) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= CLOSE) window.clearInterval(timer);
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);
  const data = result?.data;
  if (!active || data?.state === "expired") return null;
  const t = labels[language];
  const {rounds, latest, totals, delayed, final, onAir} = fightView(now, data, !!error);
  const ko = final?.method === "tko" ? "TKO" :
    final?.method === "ko" || final?.method === "knockout" ? "KO" : "";
  const method = final?.method === "decision" ? t.decision :
    ko ? (language === "en" ? "by " : "por ") + ko : "";
  const estimate = language === "en" ? "Around 22:30 ARG" : "22:30 ARG aprox.";
  const status = final ? final.winner === "draw" ? t.draw :
      [t.won, final.winner, method].filter(Boolean).join(" ")
    : latest ? t.round + " · " + latest + "/12"
    : onAir ? t.onAir : now < RING_WALK_ESTIMATE ? <>{t.approx}<br/>{estimate}</> : t.wait;
  return <section class="jf" aria-label="Anthony Joshua vs. Tyson Fury" data-no-translate>
    <div class="jf-faceoff">
      <img class="jf-art" src="/images/boxing/joshua-fury.webp" width="1400" height="560"
        alt="Anthony Joshua vs. Tyson Fury" decoding="async" />
      <div class="jf-meta"><span>{t.category}</span><span>Cardiff · 11 {language === "es" ? "DIC" : language === "pt" ? "DEZ" : "DEC"} 2026</span></div>
      <h2 class="jf-title">
        <span><small>Anthony</small><b>Joshua</b></span>
        <em>VS</em>
        <span><small>Tyson</small><b>Fury</b></span>
      </h2>
    </div>
    <div class="jf-panel">
      <div class="jf-top">
        <div class="jf-copy" role="status" aria-live="polite">
          <strong>{status}</strong>
          {(delayed || (data && !data.scorecard_available && latest > 0)) && !final && <small>{t.retry}</small>}
          {final && data?.result_source && <a href={sources[data.result_source]} target="_blank" rel="noopener noreferrer">
            {data.result_source === "netflix" ? "Netflix" : data.result_source === "mma" ? "MMA Fighting" : "CBS Sports"} ↗
          </a>}
        </div>
        <a class="jf-watch" href="https://www.netflix.com/ar/title/82792125"
          target="_blank" rel="noopener noreferrer">
          <svg width="17" height="24" viewBox="0 0 18 30" aria-hidden="true">
            <path fill="#b20710" d="M0 0h6v29l-6 1zm12 0h6v30l-6-1z"/>
            <path fill="#ff1226" d="M0 0h6l12 30-6-1z"/>
          </svg>
          <span><small>{t.watch}</small>Netflix</span>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <path d="M4 16 16 4M5 4h11v11"/>
          </svg>
        </a>
      </div>
      <table class="jf-rounds" aria-label={t.log + " · " + t.card + " CBS Sports"}>
        <thead><tr><th scope="col">Round</th>
          {rounds.map((r,i) => <th key={i} class={r ? "jf-reported" : ""} scope="col">{i+1}</th>)}
          <th scope="col">{t.total}</th>
        </tr></thead>
        <tbody>{(["joshua", "fury"] as const).map(key => <tr key={key}>
          <th scope="row">{key === "joshua" ? "Joshua" : "Fury"}</th>
          {rounds.map((r,i) => <td key={i} class={r?.[key] != null ? "jf-scored" : ""}>{r?.[key] ?? "–"}</td>)}
          <td>{totals[key] ?? "–"}</td>
        </tr>)}</tbody>
      </table>
      <div class="jf-sources">
        <a href={sources.cbs} target="_blank" rel="noopener noreferrer">{t.card} · CBS Sports ↗</a>
        <a href={sources.mma} target="_blank" rel="noopener noreferrer">{t.log} ↗</a>
      </div>
    </div>
  </section>;
}
