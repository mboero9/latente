import { useState } from "preact/hooks";
import type { Language } from "./i18n";
import { SeatflipFlight, type FlightRoute } from "./seatflip-flight";
import { SeatflipLogo } from "./seatflip-logo";
import { seatflipUrl } from "./seatflip-strip";
import { useSiteLanguage } from "./site-language";

type City = readonly [code: string, name: string];
const TEXT: Record<Language, { label: string; ad: string; title: string; accent: string; ask: string; cta: (city: string) => string; pause: string; play: string; from: City; to: readonly City[] }> = {
  es: { label: "Publicidad: SeatFlip", ad: "Publicidad", title: "Conseguí los vuelos", accent: "más baratos", ask: "Elegí tu destino", cta: city => `Ver vuelos a ${city}`, pause: "Pausar animación", play: "Reanudar animación",
    from: ["BUE", "Buenos Aires"], to: [["RIO", "Río"], ["MAD", "Madrid"], ["MIA", "Miami"], ["CUN", "Cancún"]] },
  en: { label: "Advertisement: SeatFlip", ad: "Ad", title: "Find the", accent: "cheapest flights", ask: "Choose your destination", cta: city => `See flights to ${city}`, pause: "Pause animation", play: "Resume animation",
    from: ["NYC", "New York"], to: [["MIA", "Miami"], ["LON", "London"], ["PAR", "Paris"], ["CUN", "Cancún"]] },
  pt: { label: "Publicidade: SeatFlip", ad: "Publicidade", title: "Encontre os voos", accent: "mais baratos", ask: "Escolha seu destino", cta: city => `Ver voos: ${city}`, pause: "Pausar animação", play: "Retomar animação",
    from: ["SAO", "São Paulo"], to: [["RIO", "Rio"], ["LIS", "Lisboa"], ["BUE", "B. Aires"], ["MIA", "Miami"]] },
};
const ROUTE: FlightRoute = [[-.1, .53], [.1, .51], [.36, .46], [.64, .5], [.88, .4], [1.08, .35], [1.15, .42], [1.08, .49], [.86, .5], [.6, .43], [.34, .5], [.1, .43], [-.1, .42], [-.17, .48]];
const FLIGHT = { route: ROUTE, size: .17, speed: .24, trail: .95, dash: .026, loop: .07 };

/** Código de ciudad que gira letra por letra, como los carteles de los aeropuertos. */
const Flap = ({ code }: { code: string }) => <b class="seatflip-flap" aria-hidden="true">{[...code].map((letter, index) => <i key={`${index}${letter}`} style={{ animationDelay: `${index * 80}ms` }}>{letter}</i>)}</b>;

/** Cielo de papel recortado: sol, cordillera y nubes en capas. */
const Sky = () => <svg class="seatflip-sky" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sf-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0c1830" /><stop offset=".34" stop-color="#143a5c" /><stop offset=".58" stop-color="#2496a0" /><stop offset=".74" stop-color="#8ff0cb" /></linearGradient>
    <radialGradient id="sf-sun"><stop stop-color="#fffdf0" /><stop offset=".32" stop-color="#fff3c4" /><stop offset=".36" stop-color="#ffe9a855" /><stop offset="1" stop-color="#ffe9a800" /></radialGradient>
    <linearGradient id="sf-far" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3fb3b0" /><stop offset="1" stop-color="#8be9cc" /></linearGradient>
    <linearGradient id="sf-near" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#17647c" /><stop offset="1" stop-color="#0f3a55" /></linearGradient>
    <linearGradient id="sf-cloud" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" /><stop offset="1" stop-color="#c5f1e8" /></linearGradient>
    <filter id="sf-paper" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#06202f" flood-opacity=".32" /></filter>
    <path id="sf-puff" d="M8 40a15 15 0 0 1 3-29.7A21 21 0 0 1 50 6a17 17 0 0 1 28 8 13.5 13.5 0 0 1 4 26Z" />
  </defs>
  <path fill="url(#sf-sky)" d="M0 0h400v400H0z" />
  <g fill="#fff">{[[36, 88, 1.2], [92, 34, .9], [158, 70, 1], [214, 22, 1.3], [262, 92, .9], [318, 52, 1.2], [372, 104, 1], [348, 20, .8], [128, 118, .8], [20, 140, .9]].map(([x, y, r], index) => <circle key={index} class="seatflip-star" style={{ animationDelay: `${index * -.7}s` }} cx={x} cy={y} r={r} />)}</g>
  <circle cx="298" cy="232" r="96" fill="url(#sf-sun)" />
  <g filter="url(#sf-paper)">
    <path fill="url(#sf-far)" d="M0 268 46 232l28 22 48-50 40 44 30-22 52 46 44-36 46 34 34-28 32 24v134H0Z" />
    <path fill="#e9fff6" d="m122 204-19 20 10-3 8 8 9-9 11 5Z" />
  </g>
  <use class="seatflip-cloud seatflip-cloud--back" href="#sf-puff" fill="#d8fbf0" opacity=".75" transform="translate(40 150) scale(.62)" />
  <path filter="url(#sf-paper)" fill="url(#sf-near)" d="M0 304 58 262l44 30 60-46 58 50 54-34 60 42 66-34v130H0Z" />
  <g filter="url(#sf-paper)" fill="url(#sf-cloud)">
    <use class="seatflip-cloud" href="#sf-puff" transform="translate(286 122) scale(.95)" />
    <use class="seatflip-cloud seatflip-cloud--slow" href="#sf-puff" transform="translate(-18 238) scale(1.15)" />
  </g>
</svg>;

/** Banner cuadrado de SeatFlip, debajo de las noticias. En celulares va en el carrusel de anunciantes. */
export function SeatflipPromo() {
  const language = useSiteLanguage(), t = TEXT[language];
  const [choice, setChoice] = useState(0);
  const [trick, setTrick] = useState(0);
  const [paused, setPaused] = useState(false);
  const [code, city] = t.to[choice];
  const href = seatflipUrl(language, "cuadrado", { from: t.from[0], to: code });
  return <section class={`seatflip-square${paused ? " is-paused" : ""}`} aria-label={t.label} data-no-translate onMouseEnter={() => setTrick(n => n + 1)}>
    <Sky />
    <SeatflipFlight options={FLIGHT} paused={paused} trick={trick}>
      <a class="seatflip-square__art" href={seatflipUrl(language, "cuadrado")} target="_blank" rel="noopener noreferrer sponsored">
        <SeatflipLogo />
        <span class="seatflip-square__title">{t.title} <em>{t.accent}</em></span>
      </a>
    </SeatflipFlight>
    <span class="seatflip-square__ad">{t.ad}</span>
    <button type="button" class="seatflip-square__pause" aria-label={paused ? t.play : t.pause} onClick={() => setPaused(value => !value)}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d={paused ? "m5 3 7 5-7 5Z" : "M5.5 3v10M10.5 3v10"} /></svg>
    </button>
    <div class="seatflip-ticket">
      <div class="seatflip-ticket__route"><span><Flap code={t.from[0]} /><small>{t.from[1]}</small></span><i class="seatflip-ticket__line" aria-hidden="true" /><span><Flap code={code} /><small>{city}</small></span></div>
      <div class="seatflip-ticket__cities" role="group" aria-label={t.ask}>{t.to.map(([key, name], index) =>
        <button key={key} type="button" aria-pressed={index === choice} onClick={() => { setChoice(index); setTrick(n => n + 1); }}>{name}</button>)}</div>
      <a class="seatflip-ticket__cta" href={href} target="_blank" rel="noopener noreferrer sponsored">{t.cta(city)} <span aria-hidden="true">→</span></a>
    </div>
  </section>;
}
