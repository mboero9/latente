import type { Language } from "./i18n";
import { SeatflipFlight, type FlightRoute } from "./seatflip-flight";
import { SeatflipLogo } from "./seatflip-logo";
import "./seatflip-promo.css";

const HOME: Record<Language, string> = { es: "https://seatflip.us/es", en: "https://seatflip.us/", pt: "https://seatflip.us/pt" };
/** Enlace a SeatFlip en el idioma del sitio; con ruta, abre su calendario de precios. */
export function seatflipUrl(language: Language, format: string, route?: { from: string; to: string }) {
  const params = new URLSearchParams({ ...route, utm_source: "latente", utm_medium: "banner", utm_campaign: format });
  return `${HOME[language]}?${params}`;
}

export const STRIP_TEXT: Record<Language, { cta: string; open: string; detail: string; lines: readonly (readonly [string, string])[] }> = {
  es: { cta: "Ver vuelos", detail: "Compará tarifas de último momento en todo el mundo.", open: "Abrir sitio.", lines: [["Conseguí los vuelos", "más baratos"], ["¿A dónde volamos?", "Compará y elegí"], ["¿Viaje de último momento?", "Buscá tu asiento"]] },
  en: { cta: "See flights", detail: "Compare last-minute fares around the world.", open: "Open site.", lines: [["Find the", "cheapest flights"], ["Where to next?", "Compare and choose"], ["Last-minute trip?", "Find your seat"]] },
  pt: { cta: "Ver voos", detail: "Compare tarifas de última hora no mundo todo.", open: "Abrir site.", lines: [["Encontre os voos", "mais baratos"], ["Para onde vamos?", "Compare e escolha"], ["Viagem de última hora?", "Busque seu assento"]] },
};

const ROUTE: FlightRoute = [[-.04, .72], [.14, .7], [.38, .3], [.62, .72], [.86, .32], [1.04, .3], [1.08, .52], [1.04, .74], [.84, .72], [.58, .3], [.32, .74], [.08, .32], [-.04, .3], [-.08, .52]];
const FLIGHT = { route: ROUTE, size: .072, speed: .25, trail: .55, dash: .016 };

/** Contenido de SeatFlip para una placa del carrusel de anunciantes. */
export function SeatflipStrip({ language, number, paused }: { language: Language; number: number; paused: boolean }) {
  const text = STRIP_TEXT[language], [title, accent] = text.lines[number - 1];
  return <>
    <span class="seatflip-strip__sky" aria-hidden="true"><i /><i /><i /></span>
    <SeatflipFlight options={FLIGHT} paused={paused}>
      <SeatflipLogo />
      <span class="seatflip-strip__copy"><strong>{title}</strong><em>{accent}</em><small>{text.detail}</small></span>
    </SeatflipFlight>
    <span class="seatflip-strip__cta">{text.cta}</span>
  </>;
}
