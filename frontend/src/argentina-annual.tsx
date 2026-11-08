import { useApi } from "./api";
import { ZoneLegend, ZoneTag, lowPosition, annualCupZone } from "./argentina-table-zones";
import { BocaChampionAnnualSummary } from "./boca-champion";

type AnnualRow = {
  team_id: number;
  team: { id: number; name: string };
  rank: number; played: number; won: number; drawn: number; lost: number;
  goals_for: number; goals_against: number; difference: number; points: number;
};
export function ArgentinaAnnual() {
  const { result, loading, error, retry } = useApi<AnnualRow[]>("/api/leagues/128/annual?season=2026", 60000);
  return <section>
    <BocaChampionAnnualSummary />
    <div class="view-heading"><div><span class="eyebrow">FÚTBOL ARGENTINO</span>
      <h1>Tabla anual 2026</h1></div></div>
    <p class="coverage-notice"><strong>Clasificación parcial no oficial.</strong> Incluye únicamente los partidos de Primera División finalizados e importados en Latente. No contempla sanciones, deducciones ni todos los reglamentos del descenso. Partidos utilizados: {result?.meta.matches_used ?? "—"}.</p>
    <p class="coverage-notice" role="note"><strong>Copas CONMEBOL 2027 · posiciones de referencia.</strong>
      Artículos 27 y 28 del reglamento LPF 2026: tres plazas a Libertadores por la tabla anual,
      además de cupos de campeones, y seis plazas a Sudamericana entre quienes no hayan clasificado a Libertadores.
      <strong>Azul (puestos 1.º–3.º) y violeta (4.º–9.º) son solo bandas orientativas</strong>, no cupos confirmados.
      Campeones de Apertura, Clausura, Copa Argentina o copas CONMEBOL, y los corrimientos reglamentarios,
      pueden modificar los beneficiarios. La tabla de Latente es parcial.</p>
    <ZoneLegend note="Bandas orientativas, no clasificación confirmada: la asignación real depende de campeones, duplicaciones, descensos, desempates y reglamento AFA. Ámbar = zona baja calculada."/>
    {loading ? <p>Cargando partidos…</p> : error ? <p>{error} <button onClick={retry}>Reintentar</button></p>
    : !result?.data.length ? <p>No hay resultados suficientes para calcular una tabla anual.</p> :
    <div class="panel table-scroll"><table><thead><tr>
      <th>#</th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts.</th>
    </tr></thead><tbody>{result.data.map((row,i)=>{
      const zone=annualCupZone(row.rank,result.data.length) || lowPosition(row.rank,result.data.length,20);
      return <tr key={row.team_id} class={zone?`table-zone-row table-zone-row--${zone.tone}`:undefined}>
      <td>{row.rank}</td><th scope="row"><span data-no-translate>{row.team.name}</span><ZoneTag zone={zone}/></th><td>{row.played}</td>
      <td>{row.won}</td><td>{row.drawn}</td><td>{row.lost}</td>
      <td>{row.difference}</td><td>{row.points}</td>
    </tr>})}</tbody></table></div>}
  </section>;
}
