import { useMemo, useState } from "preact/hooks";
import { useCareerGoals } from "./use-career-goals";
import { IdentityImage } from "./identity-image";
import { PLAYERS_IMAGES } from "./media-catalog";
import archive from "./messi-match-archive.json";
import "./messi-career.css";

const palmares = "https://messi.com/palmares/";
const barcelona = "https://www.fcbarcelona.com/en/ficha/2214377/leo-messi";
const uefa = "https://www.uefa.com/news-media/news/0242-0e97e0ac1cb3-eef786ff788c-1000--messi-all-his-records/";
const afa = "https://www.afa.com.ar/es/posts/el-hombre-que-cambio-la-historia-del-futbol-mundial-39-anos-de-lionel-messi2";
const fifa = "https://www.fifa.com/es/articles/todos-los-goles-de-lionel-messi-en-la-copa-mundial-2026";
const mls = "https://www.mlssoccer.com/news/lionel-messi-de-inter-miami-cf-gana-el-botin-de-oro-de-la-mls-2026-presentado-por-audi";
const mlsHistory = "https://es.mlssoccer.com/competencias/mls-regular-season/noticias/un-record-por-semana-por-que-messi-volvio-a-hacer-historia-en-mls";
const mlsMvp = "https://www.mlssoccer.com/news/inter-miami-cf-forward-lionel-messi-named-2025-landon-donovan-mls-most-valuable-player-for-second-consecutive-season";
const laureus = "https://www.laureus.com/world-sports-awards/past-winners";
const archiveSource = "https://github.com/raulpcoelho/messi-stats/blob/main/src/database/seeds/1732340454118-Matches.ts";
const portrait = "https://commons.wikimedia.org/wiki/File:Lionel_Messi_WC2022.jpg";
const teams: Record<number, string> = archive.teams;
const seasons: Record<number, string> = archive.seasons;
const competitions: Record<number, string> = {
  1: "Eliminatorias", 2: "Playoffs MLS", 3: "MLS · temporada regular", 4: "Copa América",
  5: "Amistoso de selección", 6: "Concacaf Champions Cup", 7: "US Open Cup", 8: "Leagues Cup",
  9: "Ligue 1", 10: "Champions League", 11: "Copa de Francia", 12: "Copa Mundial",
  13: "Supercopa de Francia", 14: "Finalissima", 15: "LaLiga", 16: "Copa del Rey",
  17: "Supercopa de España", 18: "Mundial de Clubes", 19: "Supercopa de Europa",
};

type ArchiveMatch = [
  date: string, team: number, opponent: number, competition: number, season: number,
  teamScore: number, opponentScore: number, goals: number, assists: number, minutes: number,
  penalties: number, missed: number, hatTricks: number, freeKicks: number,
  inside: number, outside: number, left: number, right: number, header: number, other: number,
  dribbles: number | null, playerOfMatch: number | null, home: boolean, started: boolean,
];
const matches = archive.matches as ArchiveMatch[];
const years = [...new Set(matches.map(match => match[0].slice(0, 4)))];
const pageSize = 25;
const integer = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0, useGrouping: true });
const sections = ["Resumen", "Partido por partido", "Títulos y premios", "Récords"] as const;
type Section = typeof sections[number];

type Honour = [name: string, editions: string, source?: string];
const honours: Record<string, Honour[]> = {
  Barcelona: [
    ["LaLiga", "2004/05 · 2005/06 · 2008/09 · 2009/10 · 2010/11 · 2012/13 · 2014/15 · 2015/16 · 2017/18 · 2018/19"],
    ["Champions League", "2005/06 · 2008/09 · 2010/11 · 2014/15"],
    ["Copa del Rey", "2008/09 · 2011/12 · 2014/15 · 2015/16 · 2016/17 · 2017/18 · 2020/21"],
    ["Mundial de Clubes", "2009 · 2011 · 2015"],
    ["Supercopa de Europa", "2009 · 2011 · 2015"],
    ["Supercopa de España", "2005/06 · 2006/07 · 2009/10 · 2010/11 · 2011/12 · 2013/14 · 2016/17 · 2018/19"],
  ],
  "Paris Saint-Germain": [["Ligue 1", "2021/22 · 2022/23"], ["Supercopa de Francia", "2022"]],
  "Inter Miami": [["Leagues Cup", "2023"], ["Supporters’ Shield", "2024"], ["MLS Cup", "2025"], ["Campeones Cup", "2026"]],
  "Selección Argentina": [
    ["Copa Mundial", "2022"], ["Copa América", "2021 · 2024"], ["Finalissima", "2022"],
    ["Mundial Sub-20", "2005", afa], ["Oro olímpico", "2008", afa],
  ],
  "Premios individuales": [
    ["Balón de Oro", "2009 · 2010 · 2011 · 2012 · 2015 · 2019 · 2021 · 2023"],
    ["The Best FIFA", "2019 · 2022 · 2023"], ["FIFA World Player", "2009"],
    ["Bota de Oro europea", "2009/10 · 2011/12 · 2012/13 · 2016/17 · 2017/18 · 2018/19"],
    ["Balón de Oro del Mundial", "2014 · 2022"], ["Laureus, deportista del año", "2020 (compartido) · 2023", laureus],
    ["Pichichi", "2009/10 · 2011/12 · 2012/13 · 2016/17 · 2017/18 · 2018/19 · 2019/20 · 2020/21"],
    ["MVP de LaLiga", "2008/09 · 2009/10 · 2010/11 · 2011/12 · 2012/13 · 2014/15 · 2016/17 · 2017/18 · 2018/19"],
    ["Goleador de la Champions League", "2008/09 · 2009/10 · 2010/11 · 2011/12 · 2014/15 · 2018/19"],
    ["Mejor jugador de la UEFA en Europa", "2010/11 · 2014/15"],
    ["Mejor jugador de la Copa América", "2015 · 2021"],
    ["Landon Donovan MLS MVP", "2024 · 2025", mlsMvp],
    ["Botín de Oro MLS", "2025 · 2026", mls],
    ["Golden Boy", "2005"], ["Trofeo Bravo", "2007"], ["Onze d’Or", "2009 · 2011 · 2012 · 2018"],
  ],
};

const records = [
  [91, "Goles en un año calendario", "Barcelona y Argentina en 2012", uefa, "UEFA"],
  [672, "Goles para el FC Barcelona", "Máximo goleador del club", barcelona, "FC Barcelona"],
  [474, "Goles en LaLiga", "Máximo goleador histórico", uefa, "UEFA"],
  [50, "Goles en una temporada de LaLiga", "Récord de 2011/12", uefa, "UEFA"],
  [36, "Tripletes en LaLiga", "Récord de la competición", uefa, "UEFA"],
  [21, "Fechas consecutivas con gol", "LaLiga 2012/13", uefa, "UEFA"],
  [120, "Goles en Champions para un mismo club", "Con el Barcelona", uefa, "UEFA"],
  [80, "Goles en fase de grupos de Champions", "Incluye fase de liga según la UEFA", uefa, "UEFA"],
  [29, "Goles en octavos de Champions", "Récord de la fase", uefa, "UEFA"],
  [208, "Partidos con la Selección Mayor", "Récord argentino y sudamericano", uefa, "UEFA"],
  [126, "Goles con la Selección Mayor", "Récord argentino y sudamericano", uefa, "UEFA"],
  [34, "Partidos disputados en Mundiales", "Seis ediciones", uefa, "UEFA"],
  [23, "Partidos ganados en Mundiales", "Récord individual", uefa, "UEFA"],
  [8, "Balones de Oro", "Entre 2009 y 2023", uefa, "UEFA"],
  [2, "Botines de Oro seguidos en MLS", "Primer jugador de MLS en lograrlo, en 2025 y 2026", mls, "MLS"],
] as const;

function Source({ href, children = "Fuente" }: { href: string; children?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>;
}

function ArchiveBrowser() {
  const [team, setTeam] = useState("");
  const [year, setYear] = useState("");
  const [competition, setCompetition] = useState("");
  const [opponent, setOpponent] = useState("");
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    const query = opponent.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    return matches.filter(match =>
      (!team || match[1] === Number(team)) &&
      (!year || match[0].startsWith(year)) &&
      (!competition || match[3] === Number(competition)) &&
      (!query || teams[match[2]].normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().includes(query)));
  }, [team, year, competition, opponent]);
  const sums = filtered.reduce((acc, match) => ({
    goals: acc.goals + match[7], assists: acc.assists + match[8], minutes: acc.minutes + match[9],
    penalties: acc.penalties + match[10], missed: acc.missed + match[11], hatTricks: acc.hatTricks + match[12],
    freeKicks: acc.freeKicks + match[13], left: acc.left + match[16], right: acc.right + match[17],
    headers: acc.headers + match[18], inside: acc.inside + match[14], outside: acc.outside + match[15],
    other: acc.other + match[19], starts: acc.starts + Number(match[23]),
  }), { goals: 0, assists: 0, minutes: 0, penalties: 0, missed: 0, hatTricks: 0, freeKicks: 0, left: 0, right: 0, headers: 0, inside: 0, outside: 0, other: 0, starts: 0 });
  const pageCount = Math.ceil(filtered.length / pageSize);
  return <section class="messi-block" aria-label="Archivo de partidos">
    <h2>Partido por partido</h2>
    <p class="messi-note">Archivo de {integer.format(matches.length)} partidos, del 16/10/2004 al 19/11/2024. La cobertura varía según la competición. Los guiones indican datos ausentes. Las asistencias siguen el criterio del archivo. <Source href={archiveSource} children="Datos históricos y código fuente"/></p>
    <div class="messi-filters">
      <label>Equipo<select value={team} onChange={e => { setTeam(e.currentTarget.value); setPage(0); }}>
        <option value="">Todos</option>
        {[4, 3, 2, 1].map(id => <option key={id} value={String(id)}>{teams[id]}</option>)}
      </select></label>
      <label>Año<select value={year} onChange={e => { setYear(e.currentTarget.value); setPage(0); }}>
        <option value="">Todos</option>{years.map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Competición<select value={competition} onChange={e => { setCompetition(e.currentTarget.value); setPage(0); }}>
        <option value="">Todas</option>
        {Object.entries(competitions).sort((a, b) => a[1].localeCompare(b[1], "es"))
          .map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>Rival<input type="search" value={opponent} onInput={e => { setOpponent(e.currentTarget.value); setPage(0); }}/></label>
    </div>
    {filtered.length > 0 ? <>
      <p class="messi-filter-summary" aria-live="polite">{integer.format(filtered.length)} partidos · {integer.format(sums.goals)} goles · {integer.format(sums.assists)} asistencias · {integer.format(sums.minutes)} minutos</p>
      <details class="messi-details"><summary>Más estadísticas de los partidos filtrados</summary>
        <p>{sums.freeKicks} de tiro libre · {sums.penalties} penales convertidos · {sums.missed} errados · {sums.hatTricks} tripletes · {sums.left} de zurda · {sums.right} de derecha · {sums.headers} de cabeza · {sums.other} con otra parte del cuerpo</p>
        <p>{sums.inside} goles dentro del área · {sums.outside} fuera del área · {sums.starts} titularidades</p>
      </details>
      <div class="messi-table" tabIndex={0} role="region" aria-label="Partidos filtrados">
        <table>
          <thead><tr>{["Fecha", "Equipo", "Rival", "Competición", "Resultado", "Goles", "Asist.", "Min.", "Tiro libre", "Penal", "Regates", "Figura", "Condición"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{filtered.slice(page * pageSize, (page + 1) * pageSize).map(match => <tr key={match[0] + "-" + match[1]}>
            <td>{match[0].split("-").reverse().join("/")}</td><td>{teams[match[1]]}</td><td>{teams[match[2]]}</td>
            <td>{competitions[match[3]]}<small>{seasons[match[4]]}</small></td>
            <td>{match[5]}–{match[6]}</td><td>{match[7]}</td><td>{match[8]}</td><td>{match[9]}</td>
            <td>{match[13]}</td><td>{match[10]}</td><td>{match[20] ?? "—"}</td>
            <td>{match[21] === null ? "—" : match[21] ? "Sí" : "No"}</td>
            <td>{match[22] ? "Local" : "Visitante"}<small>{match[23] ? "Titular" : "Suplente"}</small></td>
          </tr>)}</tbody>
        </table>
      </div>
      {pageCount > 1 && <div class="messi-pages">
        <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</button>
        <span aria-live="polite">Página {page + 1} de {pageCount}</span>
        <button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}>Siguiente</button>
      </div>}
    </> : <p role="status">No hay partidos en el archivo con esos filtros.</p>}
  </section>;
}

export function MessiCareerPage() {
  const [section, setSection] = useState<Section>("Resumen");
  const career = useCareerGoals()["Lionel Messi"];
  const annual = useMemo(() => years.map(year => {
    const rows = matches.filter(match => match[0].startsWith(year));
    const goals = rows.reduce((count, match) => count + match[7], 0);
    const assists = rows.reduce((count, match) => count + match[8], 0);
    return { year, matches: rows.length, goals, assists };
  }), []);
  const mlsSeasons = [
    ["2026", 31, 26, 17], ["2025", 28, 29, 19], ["2024", 19, 20, 16], ["2023", 6, 1, 2],
  ] as const;

  return <div class="messi-career">
    <header class="messi-hero">
      <div>
        <span class="eyebrow">Histórico del fútbol</span>
        <h1>Lionel Messi</h1>
        <p>Estadísticas, partidos, títulos y récords</p>
        <button type="button" aria-controls="comparacion-leyendas" onClick={() => {
          const comparison = document.getElementById("comparacion-leyendas");
          comparison?.focus({ preventScroll: true });
          comparison?.scrollIntoView({ block: "start" });
        }}>Comparar con Maradona, Cristiano y Pelé ↓</button>
      </div>
      <a href={portrait} class="messi-portrait" target="_blank" rel="noopener noreferrer" aria-label="Crédito de la foto de Lionel Messi">
        <IdentityImage sources={[PLAYERS_IMAGES["Lionel Messi"], "https://commons.wikimedia.org/wiki/Special:FilePath/Lionel_Messi_WC2022.jpg"]}
          alt="Lionel Messi con Argentina" fallback={<span>LM</span>} />
      </a>
    </header>
    <nav class="messi-sections" aria-label="Secciones de Messi">
      {sections.map(label => <button type="button" key={label} aria-pressed={section === label}
        onClick={() => setSection(label)}>{label}</button>)}
    </nav>
    {section === "Resumen" && <>
      <div class="messi-grid">
        <div class="messi-card"><strong>{integer.format(career.goals)}</strong><span>Goles oficiales de carrera</span><Source href={career.source} children={`Corte: ${career.asOf}`}/></div>
        <div class="messi-card"><strong>126</strong><span>Goles en 208 partidos con Argentina</span><Source href={uefa} children="UEFA"/></div>
        <div class="messi-card"><strong>8</strong><span>Balones de Oro</span><Source href={palmares} children="Palmarés oficial"/></div>
      </div>
      <section class="messi-block">
        <h2>Clubes y Selección</h2>
        <div class="messi-table" tabIndex={0} role="region" aria-label="Estadísticas por equipo">
          <table><thead><tr><th scope="col">Equipo y alcance</th><th scope="col">Partidos</th><th scope="col">Goles</th><th scope="col">Asist.</th><th scope="col">Fuente</th></tr></thead>
            <tbody>
              <tr><th scope="row">Barcelona<small>2004–2021 · todas las competiciones</small></th><td>778</td><td>672</td><td>305</td><td><Source href={barcelona} children="FC Barcelona"/></td></tr>
              <tr><th scope="row">Paris Saint-Germain<small>2021–2023 · registro de partidos</small></th><td>75</td><td>32</td><td>34</td><td><Source href={archiveSource} children="Archivo histórico"/></td></tr>
              <tr><th scope="row">Inter Miami<small>2023–2026 · temporada regular MLS</small></th><td>84</td><td>76</td><td>54</td><td><Source href={mls} children="MLS"/></td></tr>
              <tr><th scope="row">Selección Argentina<small>2005–2026 · Selección Mayor</small></th><td>208</td><td>126</td><td>—</td><td><Source href={uefa} children="UEFA"/></td></tr>
            </tbody>
          </table>
        </div>
        <p class="messi-note">Las asistencias pueden variar según el criterio de cada fuente. Inter Miami incluye solo temporada regular MLS en esta tabla.</p>
      </section>
      <section class="messi-block">
        <h2>Inter Miami en MLS</h2>
        <div class="messi-table" tabIndex={0} role="region" aria-label="Temporadas de Messi en la MLS">
          <table><thead><tr><th scope="col">Temporada regular</th><th scope="col">Partidos</th><th scope="col">Goles</th><th scope="col">Asist.</th><th scope="col">Goles + asist.</th></tr></thead>
            <tbody>{mlsSeasons.map(([season, appearances, goals, assists]) => <tr key={season}><th scope="row">{season}</th>
              <td>{appearances}</td><td>{goals}</td><td>{assists}</td><td>{goals + assists}</td></tr>)}</tbody>
          </table>
        </div>
        <p class="messi-note"><Source href={mlsHistory} children="MLS, temporadas 2023 a 2025"/> · <Source href={mls} children="MLS, cierre de 2026"/></p>
      </section>
      <section class="messi-block">
        <h2>Año por año</h2>
        <p class="messi-note">Totales del archivo histórico. El último año termina el 19/11/2024. <Source href={archiveSource} children="Archivo histórico"/></p>
        <div class="messi-table messi-year-table" tabIndex={0} role="region" aria-label="Goles y asistencias por año">
          <table><thead><tr><th scope="col">Año</th><th scope="col">Partidos</th><th scope="col">Goles</th><th scope="col">Asist.</th><th scope="col">Goles + asist.</th></tr></thead>
            <tbody>{annual.map(row => <tr key={row.year}><th scope="row">{row.year}</th><td>{row.matches}</td><td>{row.goals}</td><td>{row.assists}</td><td>{row.goals + row.assists}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </>}
    {section === "Partido por partido" && <ArchiveBrowser />}
    {section === "Títulos y premios" && <div class="messi-honours">
      {Object.entries(honours).map(([group, items]) => <section class="messi-block" key={group}>
        <h2>{group}</h2>
        <dl>{items.map(([name, editions, source]) => <div key={name}>
          <dt>{name}</dt><dd>{editions}{source && <> · <Source href={source}/></>}</dd>
        </div>)}</dl>
      </section>)}
      <p class="messi-note"><Source href={palmares} children="Palmarés oficial de Lionel Messi"/></p>
    </div>}
    {section === "Récords" && <>
      <div class="messi-grid">
        {records.map(([value, title, detail, source, publisher]) => <div class="messi-card" key={title}>
          <strong>{value}</strong><span>{title}</span><small>{detail}</small><Source href={source} children={publisher}/>
        </div>)}
      </div>
      <section class="messi-block"><h2>Mundial 2026</h2><p>Ocho goles en su sexta Copa Mundial, en la que Argentina llegó a la final. <Source href={fifa} children="FIFA"/></p></section>
    </>}
    <footer class="messi-note">Fuentes y metodología · <Source href={palmares} children="Messi.com"/> · <Source href={afa} children="AFA"/> · <Source href={archiveSource} children="Messi Stats, raulpcoelho"/> · <a href="/messi-archive-license.txt">Licencia del archivo</a></footer>
  </div>;
}
