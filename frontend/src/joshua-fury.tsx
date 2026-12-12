import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import type { Language } from "./i18n";
import { runningTotal, type Round } from "./joshua-fury-model";
import "./joshua-fury.css";

const start = Date.parse("2026-12-11T20:00:00-03:00");
const end = Date.parse("2026-12-12T06:00:00-03:00");
const report = "https://www.mmafighting.com/boxing/525571/tyson-fury-vs-anthony-joshua-live-round-by-round-updates";
const alternate = "https://www.theguardian.com/sport/live/2026/dec/11/tyson-fury-v-anthony-joshua-heavyweight-boxing-updates-live";
const results = "https://www.netflix.com/tudum/features/tyson-fury-anthony-joshua-full-fight-card-results-winners";

const cbs = "https://www.cbssports.com/boxing/news/tyson-fury-vs-anthony-joshua-live-updates-results-undercard-scorecard/live/";

type Fight = {
  stage: "unknown" | "card" | "co_main" | "main" | "rounds" | "final" | "closed";
  checked_at?: string;
  source: "MMA Fighting" | "The Guardian" | "CBS Sports";
  rounds: Round[];
  stale?: boolean;
  winner?: string;
  method?: string;
};

export function JoshuaFury({ language }: { language: Language }) {
  const [now, setNow] = useState(Date.now);
  const [selected, select] = useState<number | null>(null);
  const active = now >= start && now < end;
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [active]);
  const { result, error } = useApi<Fight>(active ? "/api/combat/joshua-fury" : null, 30000);
  const fight = result?.data;
  if (!active || fight?.stage === "closed") return null;

  const t = (es: string, en: string, pt: string) => language === "es" ? es : language === "en" ? en : pt;
  const list = fight?.rounds || [];
  const last = list.at(-1);
  const entry = list.find(round => round.number === selected) || last;
  const final = fight?.stage === "final";
  const checked = Date.parse(fight?.checked_at || "");
  const delay = !final && (error || fight?.stale || (fight && (!Number.isFinite(checked) || now - checked > 90000)));
  const source = fight?.source || "MMA Fighting";
  const journal = source === "CBS Sports" ? cbs : source === "The Guardian" ? alternate : report;
  const total = entry && runningTotal(list, entry.number);
  const outcome = fight?.winner === "Empate" ? t("Empate", "Draw", "Empate")
    : t("Ganó ", "Winner · ", "Vitória de ") + fight?.winner;
  const stage = final ? t("Final", "Final", "Final") : delay ? t("En espera", "Pending", "Aguardando")
    : last ? "Round " + last.number + "/12"
    : fight?.stage === "main" ? t("Al aire", "On air", "No ar") : t("Previa", "Pre-fight", "Pré-luta");
  const update = delay ? t("Esperando novedades", "Awaiting updates", "Aguardando notícias")
    : fight?.stage === "co_main" ? t("Ahora", "Now", "Agora") + " · Wilder vs. Bakole"
    : fight?.stage === "main" ? t("Esperando el primer reporte", "Awaiting the first report", "Aguardando o primeiro relato")
    : t("A la espera de la campana", "Waiting for the bell", "Aguardando o gongo");
  const tv = t("Dónde verlo", "Watch on", "Onde assistir");
  return (
    <section class="jf-card" aria-label="Anthony Joshua vs. Tyson Fury" data-no-translate="">
      <div class="jf-poster">
        <img src="/images/boxing/joshua-fury.webp" alt={t("Anthony Joshua frente a Tyson Fury", "Anthony Joshua faces Tyson Fury", "Anthony Joshua encara Tyson Fury")} width="1080" height="540" />
        <h2 aria-label="Joshua vs. Fury"><span>JOSHUA</span><em>VS</em><span>FURY</span></h2>
      </div>
      <div class="jf-board">
        <div class="jf-top">
          <div class="jf-city">
            <span>{t("Boxeo", "Boxing", "Boxe")} · {t("Peso pesado", "Heavyweight", "Peso pesado")}</span>
            <small><svg width="13" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>Cardiff · {t("Gales","Wales","País de Gales")}</small>
          </div>
          <a class="jf-tv" href="https://www.netflix.com/title/82792125" target="_blank" rel="noopener noreferrer" aria-label={tv + " · Netflix"}>
            <svg width="17" height="24" viewBox="0 0 17 24" aria-hidden="true"><path fill="#b20710" d="M0 0h5v23l-5 .7zm12 0h5v23.7l-5-.7z"/><path fill="#fc1023" d="M0 0h5l12 23.7-5-.7z"/></svg>
            <span><small>{tv}</small>Netflix</span>
            <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 16 16 4M5 4h11v11"/></svg>
          </a>
        </div>
        <div class="jf-status" aria-live="polite">
          <strong>{final ? outcome : t("Round a round", "Round by round", "Round a round")}</strong>
          <span data-state={final ? "done" : delay ? "delay" : last ? "confirmed" : "pre"}>{stage}</span>
        </div>
        <div class="jf-track" role="group" aria-label={t("Seguimiento de los 12 rounds", "12-round tracker", "Acompanhe os 12 rounds")}>
          {Array.from({ length: 12 }, (_, idx) => {
            const n = idx + 1;
            const row = list.find(r => r.number === n);
            return <button key={n} type="button" disabled={!row}
              aria-label={"Round " + n + (row?.score ? " · Joshua " + row.score[0] + " / Fury " + row.score[1] : "")}
              aria-pressed={final ? selected === n : entry?.number === n} onClick={() => select(n === selected || (!final && n === last?.number) ? null : n)}>{n}</button>;
          })}
        </div>
        <div class="jf-foot">
          {entry && (!final || selected) ? <span>
            <b>R{entry.number}</b> {entry.score
              ? "Joshua " + entry.score[0] + " – " + entry.score[1] + " Fury"
              : t("Reportado", "Reported", "Registrado")}
          </span> : <span>{final ? (language === "es" && fight?.method || t("Resultado", "Result", "Resultado")) : update}</span>}
          {final && !selected ? <a href={results} target="_blank" rel="noopener noreferrer">Netflix Tudum ↗</a>
            : <a href={journal} target="_blank" rel="noopener noreferrer">{source} ↗</a>}
        </div>
        {entry?.score && (!final || selected) && <small class="jf-note">
          {t("Tarjeta no oficial", "Unofficial scorecard", "Placar não oficial")}
          {total && entry.number > 1 && <b> {t("Acumulado", "Total", "Parcial")} R{entry.number} · Joshua {total[0]} – {total[1]} Fury</b>}
        </small>}
        {delay && last && <small class="jf-note">{update}</small>}
      </div>
    </section>
  );
}
