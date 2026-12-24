import { useEffect, useRef, useState } from "preact/hooks";
import { SeatflipStrip, seatflipUrl, STRIP_TEXT } from "./seatflip-strip";
import { useSiteLanguage } from "./site-language";
import "./sponsor-banners.css";

const messages = [
  { brand: "hasan", label: "CONTABLE · ORGANIZACIÓN Y BALANCES", title: "Información clara.", accent: "Gestión confiable.", detail: "Soluciones contables para personas, comercios y PyMEs.", number: 1 },
  { brand: "appes", label: "SOLUCIONES PARA PROFESIONALES", title: "Asesoramiento profesional", accent: "potenciado por IA", detail: "Análisis, automatización y trazabilidad.", number: 1 },
  { brand: "hasan", label: "IMPOSITIVO · PLANIFICACIÓN Y DDJJ", title: "Tus impuestos, en orden.", accent: "Más claridad para decidir.", detail: "Monotributo, liquidaciones y seguimiento de obligaciones.", number: 2 },
  { brand: "appes", label: "DERECHO + INTELIGENCIA ARTIFICIAL", title: "Asesoramiento legal", accent: "asistido por IA", detail: "Contratos, expedientes y búsqueda jurídica.", number: 2 },
  { brand: "hasan", label: "LABORAL · SUELDOS Y CARGAS SOCIALES", title: "Tu equipo, bien gestionado.", accent: "Acompañamiento cercano.", detail: "Liquidación de sueldos y gestión de cargas sociales.", number: 3 },
  { brand: "appes", label: "CONTABILIDAD + AUTOMATIZACIÓN", title: "Asesoramiento contable", accent: "con más contexto", detail: "Conciliaciones, documentación y control.", number: 3 },
] as const;
const panels = [...messages, messages[0]];
const HOLD_MS = 13000;
// En celulares, las placas de APPES pasan a ser de SeatFlip.
const PHONE = "(max-width: 650px)";

/** One track owns the motion: entire panels slide without overlapping text.
 * The last panel duplicates the first for a seamless forward-only loop. */
export function SponsorBanners() {
  const [index, setIndex] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  const language = useSiteLanguage();
  const track = useRef<HTMLDivElement>(null);
  const current = index % messages.length;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReduced(query.matches);
    const phoneQuery = window.matchMedia(PHONE);
    const syncPhone = () => setPhone(phoneQuery.matches);
    const syncVisible = () => setVisible(!document.hidden);
    syncMotion(); syncVisible(); syncPhone();
    phoneQuery.addEventListener("change", syncPhone);
    query.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisible);
    return () => {
      phoneQuery.removeEventListener("change", syncPhone);
      query.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisible);
    };
  }, []);

  useEffect(() => {
    if (paused || hovered || focused || reduced || !visible || resetting) return;
    const timer = window.setTimeout(() => setIndex(i => i + 1), HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, hovered, focused, reduced, visible, resetting]);

  useEffect(() => {
    if (!resetting) return;
    // Commit the invisible clone reset before enabling transitions again.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setResetting(false));
    });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [resetting]);

  useEffect(() => {
    // Reduced motion can be enabled midway through the final transition.
    if (reduced && index === messages.length) { setResetting(true); setIndex(0); }
  }, [reduced, index]);

  const next = () => {
    if (index >= messages.length) return;
    setIndex(i => reduced ? (i + 1) % messages.length : i + 1);
  };

  return (
    <section class="sponsor-banners" aria-label={`Publicidad: Hasan Dal Lago y ${phone ? "SeatFlip" : "APPES"}`} aria-roledescription="carrusel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusIn={() => setFocused(true)}
      onFocusOut={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
      <div class="sponsor-banners__track" ref={track}
        style={{ transform: `translate3d(-${index * 100}%, 0, 0)`, transition: resetting || reduced ? "none" : undefined }}
        onTransitionEnd={event => {
          if (event.target !== track.current || event.propertyName !== "transform" || index !== messages.length) return;
          setResetting(true); setIndex(0);
        }}>
        {panels.map((message, position) => {
          const hasan = message.brand === "hasan";
          const active = position === index;
          if (!hasan && phone) {
            const text = STRIP_TEXT[language], [title, accent] = text.lines[message.number - 1];
            return <a key={`seatflip-${position}`} class="sponsor-banner sponsor-banner--seatflip" data-no-translate
              href={seatflipUrl(language, "celular")} target="_blank" rel="noopener noreferrer sponsored" tabIndex={active ? 0 : -1}
              aria-hidden={!active} aria-label={`SeatFlip: ${title} ${accent}. ${text.open}`}>
              <SeatflipStrip language={language} number={message.number} paused={paused} />
            </a>;
          }
          return <a key={position} class={`sponsor-banner sponsor-banner--${message.brand}`}
            href={hasan ? "https://estudiohasandallago.com.ar/" : "https://appes.lat/"}
            target="_blank" rel="noopener noreferrer sponsored" tabIndex={active ? 0 : -1}
            aria-hidden={!active} aria-label={`${hasan ? "Hasan Dal Lago" : "APPES"}: ${message.title} ${message.accent}. Abrir sitio.`}>
            <div class="sponsor-banner__brand">
              {hasan ? <img class="sponsor-banner__hd-logo" src="/images/hasan-dal-lago-logo.webp" width="1536" height="1097" alt="Hasan | Dal Lago · Estudio Contable" decoding="async" />
                : <><span class="sponsor-banner__appes-logo">appes</span><span class="sponsor-banner__brand-detail">LEGAL · CONTABLE · IA</span></>}
            </div>
            <div class="sponsor-banner__copy">
              <span class="sponsor-banner__eyebrow">{message.label}</span>
              <strong class="sponsor-banner__title">{message.title}</strong>
              <span class="sponsor-banner__accent">{message.accent}</span>
              <span class="sponsor-banner__detail">{message.detail}</span>
            </div>
            <div class="sponsor-banner__action">
              <span class="sponsor-banner__invitation">{hasan ? "Tu próxima consulta" : "Tu próxima solución"}</span>
              <span class="sponsor-banner__cta">{hasan ? "Consultar" : "Conocé APPES"}</span>
            </div>
          </a>;
        })}
      </div>
      <div class="sponsor-banners__controls">
        <span class="sponsor-banners__position" aria-hidden="true">{messages[current].number} / 3</span>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused || reduced ? "Reanudar banners" : "Pausar banners"}
          aria-pressed={paused || reduced} disabled={reduced} title={reduced ? "Movimiento reducido activado" : paused ? "Reanudar" : "Pausar"}>
          {paused || reduced ? <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 3 7 5-7 5Z" /></svg> : <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10M11 3v10" /></svg>}
        </button>
        <button type="button" onClick={next} aria-label="Ver siguiente banner" title="Siguiente banner">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
        </button>
      </div>
    </section>
  );
}
