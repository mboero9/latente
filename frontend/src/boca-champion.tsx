import "./boca-champion.css";

import { useApi } from "./api";
import type { Match, MatchStatistics } from "./types";
import { TeamMark } from "./team-mark";
import { isSudamericanaFinal, SUDAMERICANA_FINAL } from "./sudamericana-final-model";

const podium = [
  { position: 1, name: "Boca Juniors", points: 63, played: 32, won: 17, drawn: 12, lost: 3, difference: "+23" },
  { position: 2, name: "Rosario Central", points: 62, played: 32, won: 18, drawn: 8, lost: 6, difference: "+18" },
  { position: 3, name: "Argentinos Juniors", points: 60, played: 32, won: 17, drawn: 9, lost: 6, difference: "+10" },
] as const;

/** Confirmed continental final. The annual league summary below is independent. */
export function BocaChampionHome() {
  const { result: fixture } = useApi<Match>(`/api/fixtures/${SUDAMERICANA_FINAL.id}`, 60000);
  const { result: stats } = useApi<MatchStatistics[]>(`/api/fixtures/${SUDAMERICANA_FINAL.id}/statistics`, 60000);
  const game = fixture?.data;
  const verified = isSudamericanaFinal(game) && game.status === "FT" && game.home_goals === 0 && game.away_goals === 2;
  const boca = verified ? stats?.data?.find(row => row.team.id === 451)?.statistics : undefined;
  const mineiro = verified ? stats?.data?.find(row => row.team.id === 1062)?.statistics : undefined;
  const rows = [
    ["Ball Possession", "Posesión"], ["Total Shots", "Remates"],
    ["Shots on Goal", "Al arco"], ["Corner Kicks", "Córners"],
  ].map(([type, label]) => ({ label, b: boca?.find(row => row.type === type)?.value, m: mineiro?.find(row => row.type === type)?.value }))
    .filter(row => row.b != null && row.m != null);
  const matchLink = `#/match/${SUDAMERICANA_FINAL.id}`;
  const source = "https://www.afa.com.ar/es/posts/boca-se-corono-campeon-de-la-conmebol-sudamericana";
  return <section class="boca-champion-home" aria-label="Boca Juniors, campeón de la Copa Sudamericana 2026" data-no-translate>
    <article class="boca-champion-card" style="border-color:#a78c48;box-shadow:0 14px 32px #04122645,inset 0 1px 0 #ffffff18">
      <div class="boca-champion-art" style="position:relative;min-height:170px;align-items:stretch;flex-direction:column;overflow:hidden;background:linear-gradient(145deg,#172e52,#080f21)">
        <a href={source} target="_blank" rel="noopener noreferrer" aria-label="Fotos oficiales de la consagración en AFA" style="position:relative;display:block;flex:1;min-height:160px">
          <img src="https://www.afa.com.ar/upload/2026/Lau/00025012-00.JPG" width="1000" height="689" loading="lazy" decoding="async" alt="Boca Juniors celebra con el trofeo de la Sudamericana 2026 en Barranquilla" style="object-fit:cover;width:100%;height:100%;max-height:none;min-height:170px" onError={e => { e.currentTarget.style.display = "none"; }}/>
          <span style="position:absolute;bottom:0;left:0;right:0;padding:12px;color:#fff;font-size:.68rem;background:linear-gradient(transparent,#06142cde)">Fotos oficiales · AFA ↗</span>
        </a>
        <a href={source} target="_blank" rel="noopener noreferrer" style="display:block;padding:8px 12px;color:#f0d784;font-size:.74rem;text-decoration:none">Ver galería de la premiación ↗</a>
      </div>
      <div class="boca-champion-copy">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <span class="boca-champion-kicker">CONMEBOL SUDAMERICANA · FINAL 2026</span>
          <img src="/images/brand/latente-logo-420.webp" width="84" height="30" alt="Latente" style="object-fit:contain;background:#f4f8fb;border-radius:5px;padding:3px"/>
        </div>
        <div class="boca-champion-heading"><div><strong>BOCA CAMPEÓN</strong><span>21 NOV · Barranquilla, Colombia</span></div></div>
        <a href={matchLink} aria-label="Boca Juniors 2 a 0 Atlético Mineiro, abrir ficha final" style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;text-align:center;color:inherit;text-decoration:none;background:linear-gradient(155deg,#ffffff13,#00000025);box-shadow:inset 0 1px 0 #ffffff18,0 5px 12px #0003;border:1px solid #eec85b35;border-radius:12px;padding:12px 8px">
          <div style="display:grid;justify-items:center;gap:5px;font-size:.72rem"><TeamMark name="Boca Juniors" teamId={451} sport="football"/><b>Boca Juniors</b></div>
          <div style="display:grid;gap:2px"><strong style="font-size:clamp(1.65rem,4vw,2.6rem);color:#ffda64;line-height:1;white-space:nowrap">2 – 0</strong><small style="font-size:.62rem;color:#d7e1f0">FINAL</small></div>
          <div style="display:grid;justify-items:center;gap:5px;font-size:.72rem"><TeamMark name="Atlético Mineiro" teamId={1062} sport="football"/><b>Atlético Mineiro</b></div>
        </a>
        <p>Goles de Santiago Ascacíbar y Miguel Merentiel. Boca conquistó su tercera Sudamericana tras los títulos de 2004 y 2005.</p>
        <div class="boca-champion-stats" aria-label="Datos de la consagración">
          <span><strong>3</strong><small>Sudamericanas</small></span>
          <span><strong>2</strong><small>Goles en la final</small></span>
          <span><strong>0</strong><small>Goles recibidos</small></span>
        </div>
        {rows.length > 0 ? <div style="display:grid;gap:5px" aria-label="Estadísticas de la final">
          <span class="boca-champion-kicker">ESTADÍSTICAS · BOCA / MINEIRO</span>
          {rows.map(row => <div key={row.label} style="display:grid;grid-template-columns:1fr 2fr 1fr;gap:8px;text-align:center;padding:6px;background:#ffffff09;border-radius:6px;font-size:.77rem"><b>{row.b}</b><span>{row.label}</span><b>{row.m}</b></div>)}
        </div> : <div style="display:grid;gap:5px" aria-label="Estadísticas verificadas del primer tiempo">
          <span class="boca-champion-kicker">PRIMER TIEMPO · BOCA / MINEIRO</span>
          {[["66%","Posesión","34%"],["7","Remates","1"]].map(([b,l,m]) => <div key={l} style="display:grid;grid-template-columns:1fr 2fr 1fr;gap:8px;text-align:center;padding:6px;background:#ffffff09;border-radius:6px;font-size:.77rem"><b>{b}</b><span>{l}</span><b>{m}</b></div>)}
          <small style="font-size:.66rem;color:#d7e1f0">Parcial al descanso · <a style="color:inherit" href="https://www.clarosports.com/futbol/copa-sudamericana/atletico-mineiro-vs-boca-juniors-en-vivo-la-final-de-la-copa-sudamericana-goles-al-momento-resultado-y-minuto-a-minuto/" target="_blank" rel="noopener noreferrer">Claro Sports</a>. Estadísticas finales según disponibilidad.</small>
        </div>}
        <a class="boca-champion-action" href={matchLink}>Ver goles, estadísticas y ficha de la final ↗</a>
        <a href={source} target="_blank" rel="noopener noreferrer" style="color:#d7e1f0;font-size:.69rem">Resultado confirmado por AFA · latente.ar</a>
      </div>
    </article>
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
