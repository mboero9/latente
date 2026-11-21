import { useEffect, useState } from "preact/hooks";
import "./sudamericana-final-mobile.css";

const MOBILE = "(max-width: 700px)";
const START = Date.parse("2026-11-21T00:00:00-03:00");
const END = Date.parse("2026-11-22T00:00:00-03:00");
const SOURCE = "https://www.tycsports.com/copa-sudamericana/conmebol-copa-sudamericana-2026-atletico-mineiro-vs-boca-juniors-final-id772262.html";

/** A dated mobile promotion, placed before the existing UFC/NBA/agenda slot. */
export function SudamericanaFinalMobile() {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE).matches);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const media = window.matchMedia(MOBILE);
    const update = () => setMobile(media.matches);
    media.addEventListener("change", update);
    const timer = window.setInterval(() => setClock(Date.now()), 60000);
    return () => { media.removeEventListener("change", update); window.clearInterval(timer); };
  }, []);
  if (!mobile || clock < START || clock >= END) return null;
  return <section class="sudamericana-final-mobile" aria-label="Final de la Copa Sudamericana: Boca contra Atlético Mineiro" data-no-translate>
    <a class="sudamericana-final-mobile__art" href="#/league/11" aria-label="Boca vs. Atlético Mineiro: sábado 21 de noviembre de 2026, 19:30 de Argentina. Abrir Copa Sudamericana.">
      <img src="/images/sudamericana/final-2026.webp" width="720" height="900" decoding="async"
        alt="Final Copa Sudamericana 2026. Boca vs. Atlético Mineiro. Paredes, Merentiel, Bernard y Cuello. Hoy, 21 de noviembre, 19:30 de Argentina, en Barranquilla. TV: ESPN y DSports. Streaming: Disney+ Premium y DGO. Latente."/>
    </a>
    <div class="sudamericana-final-mobile__content">
      <h2>La final de la Sudamericana</h2>
      <p class="sudamericana-final-mobile__time"><time dateTime="2026-11-21T19:30:00-03:00">21 NOV · <strong>19:30 ARG</strong></time> · Boca vs. Atlético Mineiro</p>
      <p>Dónde ver en Argentina</p>
      <nav class="sudamericana-final-mobile__watch" aria-label="Canales y plataformas de la final en Argentina">
        <a href="https://www.espn.com.ar/" target="_blank" rel="noopener noreferrer">ESPN</a>
        <a href="https://www.directvsports.com/" target="_blank" rel="noopener noreferrer">DSports</a>
        <a href="https://www.disneyplus.com/es-ar" target="_blank" rel="noopener noreferrer">Disney+ Premium</a>
        <a href="https://www.directvgo.com/ar/home" target="_blank" rel="noopener noreferrer">DGO</a>
      </nav>
      <p class="sudamericana-final-mobile__note">TV con abono · Streaming con suscripción.</p>
      <details class="sudamericana-final-mobile__lineups">
        <summary>Ver formaciones probables y datos</summary>
        <p><strong>Boca · 4-3-3</strong></p>
        <p>Álvaro Montero; Leandro Lozano, Lautaro Di Lollo, Facundo Herrera, Lautaro Blanco; Leandro Paredes, Milton Delgado, Santiago Ascacíbar; Alan Velasco o Tomás Aranda, Sebastián Villa y Miguel Merentiel.</p>
        <p>DT: Rodolfo Arruabarrena.</p>
        <p><strong>Atlético Mineiro · 4-3-3</strong></p>
        <p>Éverson; Natanael, Vitão, Lyanco, Renan Lodi; Kevin Castaño, Maycon, Fred; Tomás Cuello, Bernard y Mateo Cassierra.</p>
        <p>DT: Eduardo Domínguez.</p>
        <p class="sudamericana-final-mobile__note">Formaciones probables, sujetas a confirmación oficial. Información consultada el 21/11/2026.</p>
        <p>Estadio Metropolitano Roberto Meléndez · Barranquilla, Colombia. Árbitro: Andrés Matonte.</p>
        <p>Final única: si empatan, hay alargue y, de persistir la igualdad, penales.</p>
        <p><a href={SOURCE} target="_blank" rel="noopener noreferrer">Fuente de las formaciones: TyC Sports</a> · <a href="https://www.afa.com.ar/es/posts/se-confirmaron-los-horarios-de-las-finales-de-las-copas-libertadores-y-sudamericana" target="_blank" rel="noopener noreferrer">Horario: AFA</a></p>
      </details>
      <a class="sudamericana-final-mobile__more" href="#/league/11">Ver Copa Sudamericana</a>
    </div>
  </section>;
}
