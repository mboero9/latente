import { useState } from "preact/hooks";
import snapshot from "./boxing-champions.json";
import archive from "./boxing-history-data.json";
import {
  BOXING_BODIES, BOXING_DIVISIONS, boxingDivisionLabel, boxingSnapshotNeedsReview,
  boxingWeightLimit, normalizeBoxingQuery, selectBoxingHistory,
  type BoxingBody, type BoxingCategory, type BoxingChampion, type BoxingHistoric,
} from "./boxing-history-model";
import "./boxing-history.css";

const champions = snapshot.champions as BoxingChampion[];
const history = archive as BoxingHistoric[];
type Section = "latest" | "history" | "argentina";
const sections: readonly [Section, string][] = [
  ["latest", "Últimos campeones"], ["history", "Histórico por peso"], ["argentina", "Argentina"],
];
const featured = [
  { name: "Pascual Pérez", category: "men", weight: "Mosca", year: 1954, note: "Primer campeón mundial argentino" },
  { name: "Carlos Monzón", category: "men", weight: "Mediano", year: 1970, note: "Campeón mundial AMB y CMB" },
  { name: "Nicolino Locche", category: "men", weight: "Superligero", year: 1968, note: "El Intocable · campeón AMB" },
  { name: "Omar Narváez", category: "men", weight: "Mosca y supermosca", year: 2002, note: "Campeón OMB en dos pesos" },
  { name: "Marcela Acuña", category: "women", weight: "Supergallo", year: 2006, note: "La Tigresa · pionera argentina" },
  { name: "Yésica Bopp", category: "women", weight: "Minimosca", year: 2009, note: "La Tuti · campeona AMB y OMB" },
  { name: "Evelin Bermúdez", category: "women", weight: "Minimosca", year: 2018, note: "La Princesita · campeona FIB y OMB" },
  { name: "Gabriela Alaniz", category: "women", weight: "Mosca", year: 2022, note: "La Chucky · campeona mundial" },
] as const;

function DisplayDate({ value }: { value: string }) {
  return <time dateTime={value}>{value.split("-").reverse().join("/")}</time>;
}

function ChampionCell({ entries }: { entries: readonly BoxingChampion[] }) {
  if (!entries.length) return <span class="boxing-unconfirmed">Sin dato confirmado</span>;
  return <>{entries.map(entry => <div class="boxing-belt-holder" key={entry.title}>
    <a href={entry.source} target="_blank" rel="noopener noreferrer">
      {entry.status === "vacant" ? <span>Vacante</span> : <strong data-no-translate>{entry.name}</strong>}
    </a>
    <small>{entry.title} · <DisplayDate value={entry.asOf} /></small>
  </div>)}</>;
}

export function BoxingHistory() {
  const [section, setSection] = useState<Section>("latest");
  const [category, setCategory] = useState<BoxingCategory>("men");
  const [division, setDivision] = useState("");
  const [body, setBody] = useState<BoxingBody | "">("");
  const [query, setQuery] = useState("");
  const divisions = BOXING_DIVISIONS.filter(item => category === "men"
    ? item.id !== "atomweight" : item.id !== "bridgerweight");
  const filteredHistory = selectBoxingHistory(history, {
    category, division, body, query, argentina: section === "argentina",
  });
  const needle = normalizeBoxingQuery(query);
  const relevantChampions = champions.filter(row => row.category === category && (!body || row.body === body));
  const visibleDivisions = divisions.filter(item => (!division || item.id === division)
    && relevantChampions.some(row => row.division === item.id)
    && (!needle || normalizeBoxingQuery(boxingDivisionLabel(item.id)).includes(needle)
      || relevantChampions.some(row => row.division === item.id && normalizeBoxingQuery(row.name || "Vacante").includes(needle))));
  const bodies = body ? [body] : BOXING_BODIES;
  const needsReview = boxingSnapshotNeedsReview(snapshot.checkedAt);
  const argentineCount = new Set(history.filter(row => row.country === "Argentina").map(row => row.name)).size;

  function changeCategory(next: BoxingCategory) {
    setCategory(next);
    if ((next === "men" && division === "atomweight") || (next === "women" && division === "bridgerweight")) setDivision("");
  }

  function exploreArgentine(name: string) {
    setSection("argentina");
    setQuery(name);
    setDivision("");
    setBody("");
  }

  function clearFilters() { setQuery(""); setDivision(""); setBody(""); }

  return <section class="boxing-history history-records" aria-labelledby="boxing-history-title">
    <header class="boxing-history-hero">
      <span class="eyebrow">LATENTE · ARCHIVO DEL RING</span>
      <h2 id="boxing-history-title"><span aria-hidden="true">🥊</span> Histórico del boxeo</h2>
      <p>Campeones del mundo, categorías de peso y la huella argentina.</p>
      <div class="boxing-history-meta">
        <span>AMB · CMB · FIB · OMB</span>
        <span><span aria-hidden="true">🇦🇷</span> {argentineCount} <span>argentinos en este archivo</span></span>
      </div>
    </header>

    <div class="sports-tabs boxing-category-picker" role="group" aria-label="Categoría del boxeo">
      <button type="button" class={category === "men" ? "active" : ""}
        aria-pressed={category === "men"} onClick={() => changeCategory("men")}>Masculino</button>
      <button type="button" class={category === "women" ? "active" : ""}
        aria-pressed={category === "women"} onClick={() => changeCategory("women")}>Femenino</button>
    </div>

    <section class="boxing-argentine-spotlight" aria-labelledby="boxing-argentine-title">
      <h3 id="boxing-argentine-title"><span aria-hidden="true">🇦🇷</span> Protagonistas argentinos</h3>
      <div class="boxing-legend-grid">
        {featured.filter(item => item.category === category).map(item => <button type="button"
          key={item.name} class="boxing-legend" onClick={() => exploreArgentine(item.name)}>
          <strong data-no-translate>{item.name}</strong>
          <span>{item.weight} · {item.year}</span>
          <small>{item.note}</small>
        </button>)}
      </div>
    </section>

    <div class="sports-tabs boxing-section-picker" role="group" aria-label="Secciones del histórico de boxeo">
      {sections.map(([id, label]) => <button type="button" key={id}
        class={section === id ? "active" : ""} aria-pressed={section === id}
        onClick={() => { setSection(id); clearFilters(); }}>{label}</button>)}
    </div>

    <div class="boxing-history-filters">
      <label><span id="boxing-weight-label">Peso</span><select aria-labelledby="boxing-weight-label" value={division} onChange={event => setDivision(event.currentTarget.value)}>
        <option value="">Todos los pesos</option>
        {divisions.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select></label>
      <label><span id="boxing-body-label">Organismo</span><select aria-labelledby="boxing-body-label" value={body}
        onChange={event => setBody(event.currentTarget.value as BoxingBody | "")}>
        <option value="">Todos los organismos</option>
        {BOXING_BODIES.map(item => <option key={item} value={item}>{item}</option>)}
      </select></label>
      <label class="boxing-search"><span id="boxing-search-label">Buscar boxeador</span><input aria-labelledby="boxing-search-label" type="search" value={query}
        placeholder={section === "latest" ? "Nombre o peso" : "Nombre, país o peso"} onInput={event => setQuery(event.currentTarget.value)} /></label>
      {(query || division || body) && <button class="boxing-clear" type="button" onClick={clearFilters}>Limpiar filtros</button>}
    </div>

    {section === "latest" ? <section aria-labelledby="boxing-current-title">
      <h3 id="boxing-current-title">Últimos campeones verificados</h3>
      <p class="updated"><span>Última revisión</span>: <DisplayDate value={snapshot.checkedAt} />.
        {" "}Cada cinturón enlaza su fuente y muestra la fecha del registro.</p>
      {needsReview && <p class="coverage-notice" role="status">Esta fotografía requiere una nueva revisión. Consultá los listados oficiales para confirmar cambios posteriores.</p>}
      <p class="boxing-history-note">Los títulos súper y regulares de la AMB se distinguen en cada casillero. Los interinos, Gold y regionales se consultan en las fuentes oficiales. Sin dato confirmado indica que no hay un registro verificado; Vacante indica una vacancia publicada.</p>
      {category === "women" && <p class="boxing-history-note">En boxeo femenino, los límites de peso y las divisiones reconocidas pueden variar según el organismo.</p>}
      <p class="boxing-results-count" role="status">{visibleDivisions.length} <span>categorías de peso</span></p>
      {!!visibleDivisions.length && <div class="panel table-scroll boxing-current-table" role="region" tabIndex={0} aria-label="Campeones mundiales por peso y organismo">
        <table role="table">
          <caption class="sr-only">Campeones mundiales por peso y organismo</caption>
          <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Peso</th>{bodies.map(item => <th key={item} scope="col" role="columnheader">{item}</th>)}</tr></thead>
          <tbody role="rowgroup">{visibleDivisions.map(item => <tr key={item.id} role="row">
            <th scope="row" role="rowheader">{item.label}{category === "men" && <small>{boxingWeightLimit(item)}</small>}</th>
            {bodies.map(organisation => <td key={organisation} data-body={organisation} role="cell">
              <ChampionCell entries={relevantChampions.filter(row => row.division === item.id && row.body === organisation)} />
            </td>)}
          </tr>)}</tbody>
        </table>
      </div>}
      {!visibleDivisions.length && <p class="coverage-notice">No encontramos campeones con estos filtros.</p>}
    </section> : <section aria-labelledby="boxing-archive-title">
      <h3 id="boxing-archive-title">{section === "argentina" ? "Campeones argentinos por peso" : "Coronaciones históricas por peso"}</h3>
      <p class="boxing-history-note">Selección de campeones mundiales, ordenada por su primera corona plena en cada peso. El año corresponde a esa coronación; un mismo boxeador puede aparecer en varias categorías. No es una lista exhaustiva de todos los reinados.</p>
      <p class="boxing-results-count" role="status">{filteredHistory.length} <span>coronaciones en la selección</span></p>
      {!!filteredHistory.length && <div class="panel table-scroll boxing-archive-table" role="region" tabIndex={0} aria-label="Coronaciones históricas de boxeo">
        <table>
          <thead><tr><th scope="col">Campeón</th><th scope="col">País</th><th scope="col">Peso</th><th scope="col">Primera corona</th><th scope="col">Reconocimiento</th></tr></thead>
          <tbody>{filteredHistory.map(row => <tr key={`${row.name}-${row.division}`} class={row.country === "Argentina" ? "boxing-argentine-row" : ""}>
            <th scope="row"><a href={row.source} target="_blank" rel="noopener noreferrer"><span data-no-translate>{row.name}</span> ↗</a></th>
            <td>{row.country === "Argentina" && <span aria-hidden="true">🇦🇷 </span>}{row.country}</td>
            <td>{boxingDivisionLabel(row.division)}</td><td>{row.firstTitle}</td><td>{row.recognition}</td>
          </tr>)}</tbody>
        </table>
      </div>}
      {!filteredHistory.length && <p class="coverage-notice">No hay coronaciones en esta selección con esos filtros. Probá otro peso o categoría.</p>}
      <p class="updated">Las primeras coronas anteriores a los organismos actuales conservan su reconocimiento histórico.</p>
    </section>}

    <footer class="boxing-history-sources">
      <h3>Fuentes y criterios</h3>
      <p>Listados oficiales para los campeones recientes; archivos históricos y registros de carrera para las coronaciones. Cada nombre enlaza la referencia utilizada.</p>
      <div class="boxing-source-links">
        <a href="https://www.wbaboxing.com/current-wba-champions" target="_blank" rel="noopener noreferrer">AMB / WBA ↗</a>
        <a href="https://wbcboxing.com/en/" target="_blank" rel="noopener noreferrer">CMB / WBC ↗</a>
        <a href="https://www.ibf-usba-boxing.com/champions/" target="_blank" rel="noopener noreferrer">FIB / IBF ↗</a>
        <a href={category === "men" ? "https://wboboxing.com/male-champions/" : "https://wboboxing.com/female-champions/"} target="_blank" rel="noopener noreferrer">OMB / WBO ↗</a>
      </div>
    </footer>
  </section>;
}
