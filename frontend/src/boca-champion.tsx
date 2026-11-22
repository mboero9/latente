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

/** Confirmed Copa Sudamericana final, with photographs from AFA's trophy gallery. */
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
  const photos = [
    {file:"00025012-00.JPG",alt:"El plantel de Boca Juniors levanta la Copa Sudamericana 2026"},
    {file:"00025012-06.JPG",alt:"Los jugadores de Boca celebran la consagración en Barranquilla"},
    {file:"00025012-08.JPG",alt:"Boca Juniors festeja con la Copa Sudamericana y las medallas"},
  ];
  return <section class="boca-champion-home boca-victory" aria-labelledby="boca-sudamericana-title" data-no-translate>
    <header class="boca-victory-header">
      <span class="boca-victory-edition">CONMEBOL SUDAMERICANA <b>2026</b></span>
      <img src="/images/brand/latente-logo-420.webp" width="100" height="36" alt="Latente"/>
    </header>
    <div class="boca-victory-layout">
      <div class="boca-victory-photos">
        <a class="boca-victory-main-photo" href={source} target="_blank" rel="noopener noreferrer">
          <img src="/images/sudamericana/campeon-2026.jpg" width="1000" height="689" decoding="async"
            alt={photos[0].alt} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src="https://www.afa.com.ar/upload/2026/Lau/"+photos[0].file;}}/>
          <span class="boca-victory-photo-caption">LA COPA, OTRA VEZ EN CASA <small>Barranquilla · 21 NOV 2026</small></span>
        </a>
        <div class="boca-victory-gallery">{photos.slice(1).map((photo,i)=><a href={source} target="_blank" rel="noopener noreferrer" key={photo.file}>
          <img src={`/images/sudamericana/festejo-2026-${i+1}.jpg`} width="1000" height="689" loading="lazy" decoding="async" alt={photo.alt}
            onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src="https://www.afa.com.ar/upload/2026/Lau/"+photo.file;}}/>
        </a>)}</div>
      </div>
      <div class="boca-victory-copy">
        <span class="boca-victory-tag">CAMPEÓN · FINALIZADO</span>
        <h2 id="boca-sudamericana-title">BOCA<br/><em>CAMPEÓN</em></h2>
        <p class="boca-victory-deck">La tercera Sudamericana.<br/>Una noche para la historia.</p>
        <a class="boca-victory-score" href={matchLink} aria-label="Boca Juniors 2 a 0 Atlético Mineiro, ver la final">
          <span class="boca-victory-team"><TeamMark name="Boca Juniors" teamId={451} sport="football"/><b>Boca</b></span>
          <span class="boca-victory-scoreline"><strong>2 <i>–</i> 0</strong><small>FINAL</small></span>
          <span class="boca-victory-team"><TeamMark name="Atlético Mineiro" teamId={1062} sport="football"/><b>Atl. Mineiro</b></span>
        </a>
        <p class="boca-victory-goals">GOLES <span>Santiago Ascacíbar · Miguel Merentiel</span></p>
        <div class="boca-victory-titles" aria-label="Títulos de Boca en la Copa Sudamericana">
          <span>2004</span><span>2005</span><strong>2026</strong><small>3 COPAS</small>
        </div>
        {rows.length>0&&<div class="boca-victory-match-stats" aria-label="Estadísticas finales, Boca y Mineiro">
          <div class="boca-victory-stat-labels"><b>BOCA</b><span>LA FINAL EN NÚMEROS</span><b>MINEIRO</b></div>
          {rows.map(row=><div class="boca-victory-stat-row" key={row.label}><b>{row.b}</b><span>{row.label}</span><b>{row.m}</b></div>)}
        </div>}
        <a class="boca-victory-button" href={matchLink}>Goles y estadísticas de la final</a>
      </div>
    </div>
    <footer class="boca-victory-footer"><span>Estadio Metropolitano Roberto Meléndez · Barranquilla</span>
      <a href={source} target="_blank" rel="noopener noreferrer">Resultado y fotos: AFA</a><span>latente.ar</span></footer>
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

