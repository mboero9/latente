import "./mls-messi-feature.css";

export function MlsMessiFeature() {
  return <article class="mls-messi-feature" aria-labelledby="mls-messi-title">
    <div class="mls-messi-feature__copy">
      <span class="mls-messi-feature__eyebrow">MLS · ESPECIAL MESSI · 08 NOV 2026</span>
      <h2 id="mls-messi-title">Messi hizo historia: dos Botines de Oro consecutivos</h2>
      <p>26 goles y 17 asistencias en la fase regular 2026. Mirá su evolución desde 2023 y los líderes históricos de la MLS.</p>
      <div class="mls-messi-feature__numbers" aria-label="Estadísticas de Messi, fase regular MLS 2026">
        <span><strong>31</strong>partidos</span><span><strong>26</strong>goles</span>
        <span><strong>17</strong>asistencias</span><span><strong>43</strong>goles + asistencias</span>
      </div>
      <a href="/mls/messi-botin-de-oro-2026.html">Leer la nota y ver las tablas →</a>
      <small>Cierre de fase regular al 07/11/2026 · Fuente: MLS</small>
    </div>
    <a class="mls-messi-feature__art" href="/mls/messi-botin-de-oro-2026.html" aria-label="Abrir el especial de Messi en MLS">
      <img src="/instagram/messi-botin-de-oro-20261108.jpg" alt="Messi, récord de Botines de Oro consecutivos: 26 goles en MLS 2026. Placa con estadísticas de 2026 y desde 2023." width="1080" height="1350" loading="lazy" />
    </a>
  </article>;
}

