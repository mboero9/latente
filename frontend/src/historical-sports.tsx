import { useState } from "preact/hooks";
import { lazy, Suspense } from "preact/compat";
import { NBAHistory } from "./nba-hub";
import { F1Champions } from "./f1-champions";
import { USChampionHistory } from "./us-sport-features";
import { ExtendedChampions } from "./extended-sports";
import { USPlayoffBracket } from "./us-playoff-bracket";
import { MotoGPHistory } from "./motogp";
import { basketballWorldCups, rugbyWorldCups, type WorldCupArchive } from "./history-world-cups";

const BoxingHistory = lazy(() => import("./boxing-history").then(module => ({ default: module.BoxingHistory })));

type Category = "men" | "women";
type RecordRow = readonly (string | number)[];

function CategoryPicker({ category, onChange }: {
  category: Category;
  onChange: (category: Category) => void;
}) {
  return <div class="sports-tabs" role="group" aria-label="Categoría del histórico">
    <button type="button" class={category === "men" ? "active" : ""}
      aria-pressed={category === "men"} onClick={() => onChange("men")}>Masculino</button>
    <button type="button" class={category === "women" ? "active" : ""}
      aria-pressed={category === "women"} onClick={() => onChange("women")}>Femenino</button>
  </div>;
}

function RecordTable({ label, columns, rows }: {
  label: string;
  columns: readonly string[];
  rows: readonly RecordRow[];
}) {
  return <div class="panel table-scroll" role="region" tabIndex={0} aria-label={label}>
    <table aria-label={label}>
      <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map(([first, ...rest]) => <tr key={first}>
        <th scope="row">{first}</th>
        {rest.map((value, index) => <td key={columns[index + 1]}>{value}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

function OfficialSource({ href, label }: { href: string; label: string }) {
  return <a class="official-standings-link" href={href}
    target="_blank" rel="noopener noreferrer">{label} ↗</a>;
}

function WorldCupHistory({ archive }: { archive: WorldCupArchive }) {
  const [category, setCategory] = useState<Category>("men");
  const { editions, source, sourceName } = archive[category];
  const titles = new Map<string, number>();
  for (const [, winner] of editions) titles.set(winner, (titles.get(winner) ?? 0) + 1);
  const leaders = [...titles].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const range = editions[editions.length - 1][0] + "–" + editions[0][0];
  const division = category === "men" ? "Masculino" : "Femenino";
  return <section class="history-records">
    <h2>{archive.name}</h2>
    <CategoryPicker category={category} onChange={setCategory} />
    <p class="updated">{division} · {range} · {editions.length} ediciones</p>
    <div class="history-medal-leaders" aria-label="Selecciones con más títulos">
      {leaders.map(([team, count]) => <span key={team}>
        {team} · <strong>{count}</strong> {count === 1 ? "título" : "títulos"}
      </span>)}
    </div>
    <RecordTable label={archive.name + " · " + division}
      columns={["Edición", "Campeón", "Subcampeón", archive.resultLabel]} rows={editions} />
    {archive === rugbyWorldCups && <p class="updated">
      {category === "men" ? "Los Pumas consiguieron el tercer puesto en 2007." :
        "La edición 2021 se disputó en 2022."}
    </p>}
    <OfficialSource href={source} label={sourceName} />
  </section>;
}

type SlamTitles = readonly [name: string, australia: number, rolandGarros: number, wimbledon: number, usOpen: number];

const grandSlamTitles: Record<Category, readonly SlamTitles[]> = {
  men: [
    ["Novak Djokovic", 10, 3, 7, 4],
    ["Rafael Nadal", 2, 14, 2, 4],
    ["Roger Federer", 6, 1, 8, 5],
    ["Pete Sampras", 2, 0, 7, 5],
    ["Roy Emerson", 6, 2, 2, 2],
    ["Rod Laver", 3, 2, 4, 2],
    ["Björn Borg", 0, 6, 5, 0],
    ["Bill Tilden", 0, 0, 3, 7],
    ["Ivan Lendl", 2, 3, 0, 3],
    ["Ken Rosewall", 4, 2, 0, 2],
    ["Andre Agassi", 4, 1, 1, 2],
    ["Jimmy Connors", 1, 0, 2, 5],
    ["Fred Perry", 1, 1, 3, 3],
  ],
  women: [
    ["Margaret Court", 11, 5, 3, 5],
    ["Serena Williams", 7, 3, 7, 6],
    ["Steffi Graf", 4, 6, 7, 5],
    ["Helen Wills Moody", 0, 4, 8, 7],
    ["Chris Evert", 2, 7, 3, 6],
    ["Martina Navratilova", 3, 2, 9, 4],
    ["Billie Jean King", 1, 1, 6, 4],
    ["Maureen Connolly", 1, 2, 3, 3],
    ["Monica Seles", 4, 3, 0, 2],
    ["Suzanne Lenglen", 0, 2, 6, 0],
    ["Molla Bjurstedt Mallory", 0, 0, 0, 8],
  ],
};

const tennisSources = {
  men: "https://www.atptour.com/-/media/files/media-guide/2026/2026-atp-media-guide-rankings-stats-results-updated.pdf",
  women: "https://wtafiles.wtatennis.com/pdf/publications/2026MG/WTAMG26_WTAGrandSlamRecords_AO.pdf",
};

function TennisHistory() {
  const [category, setCategory] = useState<Category>("men");
  const rows = grandSlamTitles[category].map(([name, ...titles]) => [
    name, ...titles, titles.reduce((sum, wins) => sum + wins, 0),
  ]);
  return <section class="history-records">
    <h2>Tenis · Títulos de Grand Slam</h2>
    <CategoryPicker category={category} onChange={setCategory} />
    <p class="updated">Líderes en títulos de individuales · Guías 2026 de ATP y WTA</p>
    <RecordTable label="Títulos históricos de Grand Slam"
      columns={["Tenista", "Australian Open", "Roland Garros", "Wimbledon", "US Open", "Total"]}
      rows={rows} />
    <OfficialSource href={tennisSources[category]} label={category === "men" ? "Guía oficial ATP" : "Guía oficial WTA"} />
  </section>;
}

const ufcTitleWins = [
  ["Jon Jones", 16], ["Georges St-Pierre", 13], ["Demetrious Johnson", 12],
  ["Anderson Silva", 11], ["Amanda Nunes", 11], ["Valentina Shevchenko", 11],
] as const;

const ufcReigns = [
  ["Anderson Silva", "Mediano", 2457, 10],
  ["Demetrious Johnson", "Mosca", 2142, 11],
  ["Georges St-Pierre", "Wélter", 2064, 9],
  ["Amanda Nunes", "Gallo femenino", 1981, 5],
  ["José Aldo", "Pluma", 1848, 7],
] as const;

function UFCHistory() {
  return <section class="history-records">
    <h2>UFC · Récords históricos</h2>
    <h3>Victorias en peleas por el título</h3>
    <p class="updated">Registro desde UFC 28 · Corte 8 de noviembre de 2026</p>
    <RecordTable label="Victorias en peleas por el título de UFC"
      columns={["Peleador", "Victorias"]} rows={ufcTitleWins} />
    <OfficialSource href="https://statleaders.ufc.com/?fighter_status=0&amp;lang=en" label="Libro oficial de récords de UFC" />
    <h3>Reinados destacados</h3>
    <RecordTable label="Reinados históricos de UFC"
      columns={["Peleador", "División", "Días de reinado", "Defensas exitosas"]} rows={ufcReigns} />
    <OfficialSource href="https://www.ufc.com/news/longest-ufc-title-reigns-legends-octagon" label="Archivo de reinados de UFC" />
  </section>;
}

export function HistoricalSportContent({ sport }: { sport: string }) {
  switch (sport) {
    case "basketball": return <WorldCupHistory archive={basketballWorldCups} />;
    case "nba": return <><NBAHistory /><USChampionHistory sport="nba" /></>;
    case "f1": return <F1Champions />;
    case "nfl": return <USChampionHistory sport="nfl" />;
    case "nhl":
    case "mlb": return <><ExtendedChampions sport={sport} /><USPlayoffBracket sport={sport} /></>;
    case "tennis": return <TennisHistory />;
    case "rugby": return <WorldCupHistory archive={rugbyWorldCups} />;
    case "boxing": return <Suspense fallback={<p role="status">Cargando histórico…</p>}><BoxingHistory /></Suspense>;
    case "mma": return <UFCHistory />;
    case "motogp": return <MotoGPHistory />;
    default: return null;
  }
}

