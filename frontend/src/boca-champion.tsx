import "./boca-champion.css";

const CHAMPION_IMAGE = "/instagram/boca-campeon-tabla-anual-2026-20261107-bd373143.jpg";
const ANNUAL_LINK = "#/annual/128";

const podium = [
  { position: 1, name: "Boca Juniors", points: 63, played: 32, won: 17, drawn: 12, lost: 3, difference: "+23" },
  { position: 2, name: "Rosario Central", points: 62, played: 32, won: 18, drawn: 8, lost: 6, difference: "+18" },
  { position: 3, name: "Argentinos Juniors", points: 60, played: 32, won: 17, drawn: 9, lost: 6, difference: "+10" },
] as const;

/** Editorial feature: confirmed 7 November 2026 result, not a live-score widget. */
export function BocaChampionHome() {
  return <section class="boca-champion-home" aria-label="Boca Juniors, campeón de la tabla anual 2026">
    <a class="boca-champion-card" href={ANNUAL_LINK}
      aria-label="Boca campeón de Liga 2026: ver la tabla anual, el partido decisivo y los datos del campeón">
      <div class="boca-champion-art">
        <img src={CHAMPION_IMAGE} width="1080" height="1080" loading="eager"
          alt="Placa de Latente: Boca Juniors campeón de Liga 2026" />
      </div>
      <div class="boca-champion-copy">
        <span class="boca-champion-kicker">🏆 FÚTBOL ARGENTINO · TEMPORADA 2026</span>
        <div class="boca-champion-heading">
          <img src="/images/clubs/boca-juniors.webp" width="58" height="58" alt="" aria-hidden="true"/>
          <div>
            <strong>BOCA CAMPEÓN</strong>
            <span>Campeón de Liga · Tabla anual 2026</span>
          </div>
        </div>
        <p>Con gol de Enner Valencia en el descuento, Boca venció 1–0 a Defensa y Justicia y se quedó con el título anual.</p>
        <div class="boca-champion-stats" aria-label="Datos de la consagración">
          <span><strong>63</strong><small>puntos</small></span>
          <span><strong>1–0</strong><small>ante Defensa</small></span>
          <span><strong>+1</strong><small>sobre Rosario Central</small></span>
        </div>
        <span class="boca-champion-action">Ver el campeón, la tabla y el resumen <span aria-hidden="true">↗</span></span>
      </div>
    </a>
  </section>;
}

/** Verified editorial snapshot alongside Latente's separately labelled partial API standings. */
export function BocaChampionAnnualSummary() {
  return <section class="boca-champion-details panel" aria-labelledby="boca-campeon-titulo">
    <header class="boca-champion-details-heading">
      <div>
        <span class="eyebrow">CAMPEÓN DE LIGA · 7 DE NOVIEMBRE DE 2026</span>
        <h1 id="boca-campeon-titulo">Boca Juniors, campeón de la Tabla Anual 2026</h1>
        <p>El Xeneize terminó como el equipo con más puntos sumados en las fases de liga del Apertura y el Clausura. Es un título anual, distinto del campeón de los playoffs del Clausura.</p>
      </div>
      <img src="/images/clubs/boca-juniors.webp" width="90" height="90" alt="Escudo de Boca Juniors"/>
    </header>
    <div class="boca-champion-facts">
      <div><span>Partido decisivo</span><strong>Boca 1–0 Defensa y Justicia</strong><small>La Bombonera · 7/11/2026</small></div>
      <div><span>Gol del título</span><strong>Enner Valencia</strong><small>Tiempo de descuento</small></div>
      <div><span>Director técnico</span><strong>Rodolfo Arruabarrena</strong><small>Capitán: Leandro Paredes</small></div>
      <div><span>Clasificación</span><strong>Libertadores 2027</strong><small>Fase de grupos</small></div>
    </div>
    <h2>Primeros puestos · Tabla Anual 2026</h2>
    <p class="boca-champion-table-intro">Resultado final verificado tras la fecha 16 del Clausura. La tabla calculada por la API de Latente se muestra más abajo y puede tener cobertura parcial.</p>
    <div class="table-scroll" role="region" tabIndex={0} aria-label="Primeras posiciones oficiales de la tabla anual 2026">
      <table class="boca-champion-podium">
        <thead><tr><th scope="col">#</th><th scope="col">Equipo</th><th scope="col">PJ</th><th scope="col">G</th><th scope="col">E</th><th scope="col">P</th><th scope="col">DG</th><th scope="col">Pts.</th></tr></thead>
        <tbody>{podium.map(row => <tr key={row.position} class={row.position===1 ? "boca-champion-winner" : undefined}>
          <td>{row.position}{row.position===1 ? " 🏆" : ""}</td>
          <th scope="row" data-no-translate>{row.name}</th>
          <td>{row.played}</td><td>{row.won}</td><td>{row.drawn}</td><td>{row.lost}</td>
          <td>{row.difference}</td><td><strong>{row.points}</strong></td>
        </tr>)}</tbody>
      </table>
    </div>
    <p class="boca-champion-recap">Boca llegó a la definición con 60 puntos. El triunfo sobre Defensa y Justicia lo llevó a 63, por delante de Rosario Central (62) y Argentinos Juniors (60). Cerró la temporada con 17 triunfos, 12 empates, 3 derrotas y una diferencia de gol de +23.</p>
    <nav class="boca-champion-links" aria-label="Explorar fútbol argentino">
      <a href="#/league/128">Partidos y noticias del Clausura ↗</a>
      <a href="#/table/128">Tablas del torneo ↗</a>
      <a href="https://www.bocajuniors.com.ar/noticias/campeones" target="_blank" rel="noopener noreferrer">Crónica oficial de Boca ↗</a>
    </nav>
    <p class="boca-champion-attribution">Fuentes del resultado y la clasificación: Boca Juniors y cobertura periodística del 7/11/2026. Esta síntesis editorial no sustituye la tabla oficial completa ni la clasificación calculada por Latente.</p>
  </section>;
}
