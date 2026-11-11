type Edition = readonly [year: number, champion: string, runnerUp: string, result: string];

type Division = {
  editions: readonly Edition[];
  source: string;
  sourceName: string;
};

export type WorldCupArchive = {
  name: string;
  resultLabel: string;
  men: Division;
  women: Division;
};

export const basketballWorldCups: WorldCupArchive = {
  name: "Mundiales de básquet · FIBA",
  resultLabel: "Tercer puesto",
  men: {
    source: "https://www.fiba.basketball/es/history/201-fiba-basketball-world-cup",
    sourceName: "Archivo masculino de FIBA",
    editions: [
      [2023, "Alemania", "Serbia", "Canadá"],
      [2019, "España", "Argentina", "Francia"],
      [2014, "Estados Unidos", "Serbia", "Francia"],
      [2010, "Estados Unidos", "Turquía", "Lituania"],
      [2006, "España", "Grecia", "Estados Unidos"],
      [2002, "Yugoslavia", "Argentina", "Alemania"],
      [1998, "Yugoslavia", "Rusia", "Estados Unidos"],
      [1994, "Estados Unidos", "Rusia", "Croacia"],
      [1990, "Yugoslavia", "Unión Soviética", "Estados Unidos"],
      [1986, "Estados Unidos", "Unión Soviética", "Yugoslavia"],
      [1982, "Unión Soviética", "Estados Unidos", "Yugoslavia"],
      [1978, "Yugoslavia", "Unión Soviética", "Brasil"],
      [1974, "Unión Soviética", "Yugoslavia", "Estados Unidos"],
      [1970, "Yugoslavia", "Brasil", "Unión Soviética"],
      [1967, "Unión Soviética", "Yugoslavia", "Brasil"],
      [1963, "Brasil", "Yugoslavia", "Unión Soviética"],
      [1959, "Brasil", "Estados Unidos", "Chile"],
      [1954, "Estados Unidos", "Brasil", "Filipinas"],
      [1950, "Argentina", "Estados Unidos", "Chile"],
    ],
  },
  women: {
    source: "https://www.fiba.basketball/es/history/306-fiba-womens-basketball-world-cup",
    sourceName: "Archivo femenino de FIBA",
    editions: [
      [2026, "Estados Unidos", "Francia", "España"],
      [2022, "Estados Unidos", "China", "Australia"],
      [2018, "Estados Unidos", "Australia", "España"],
      [2014, "Estados Unidos", "España", "Australia"],
      [2010, "Estados Unidos", "República Checa", "España"],
      [2006, "Australia", "Rusia", "Estados Unidos"],
      [2002, "Estados Unidos", "Rusia", "Australia"],
      [1998, "Estados Unidos", "Rusia", "Australia"],
      [1994, "Brasil", "China", "Estados Unidos"],
      [1990, "Estados Unidos", "Yugoslavia", "Cuba"],
      [1986, "Estados Unidos", "Unión Soviética", "Canadá"],
      [1983, "Unión Soviética", "Estados Unidos", "China"],
      [1979, "Estados Unidos", "Corea del Sur", "Canadá"],
      [1975, "Unión Soviética", "Japón", "Checoslovaquia"],
      [1971, "Unión Soviética", "Checoslovaquia", "Brasil"],
      [1967, "Unión Soviética", "Corea del Sur", "Checoslovaquia"],
      [1964, "Unión Soviética", "Checoslovaquia", "Bulgaria"],
      [1959, "Unión Soviética", "Bulgaria", "Checoslovaquia"],
      [1957, "Estados Unidos", "Unión Soviética", "Checoslovaquia"],
      [1953, "Estados Unidos", "Chile", "Francia"],
    ],
  },
};

const rugbySource = "https://www.rugbyworldcup.com/en/past-tournaments";

export const rugbyWorldCups: WorldCupArchive = {
  name: "Mundiales de rugby",
  resultLabel: "Final",
  men: {
    source: rugbySource,
    sourceName: "Archivo oficial de Rugby World Cup",
    editions: [
      [2023, "Sudáfrica", "Nueva Zelanda", "12–11"],
      [2019, "Sudáfrica", "Inglaterra", "32–12"],
      [2015, "Nueva Zelanda", "Australia", "34–17"],
      [2011, "Nueva Zelanda", "Francia", "8–7"],
      [2007, "Sudáfrica", "Inglaterra", "15–6"],
      [2003, "Inglaterra", "Australia", "20–17 (prórroga)"],
      [1999, "Australia", "Francia", "35–12"],
      [1995, "Sudáfrica", "Nueva Zelanda", "15–12 (prórroga)"],
      [1991, "Australia", "Inglaterra", "12–6"],
      [1987, "Nueva Zelanda", "Francia", "29–9"],
    ],
  },
  women: {
    source: rugbySource,
    sourceName: "Archivo oficial de Rugby World Cup",
    editions: [
      [2025, "Inglaterra", "Canadá", "33–13"],
      [2021, "Nueva Zelanda", "Inglaterra", "34–31"],
      [2017, "Nueva Zelanda", "Inglaterra", "41–32"],
      [2014, "Inglaterra", "Canadá", "21–9"],
      [2010, "Nueva Zelanda", "Inglaterra", "13–10"],
      [2006, "Nueva Zelanda", "Inglaterra", "25–17"],
      [2002, "Nueva Zelanda", "Inglaterra", "19–9"],
      [1998, "Nueva Zelanda", "Estados Unidos", "44–12"],
      [1994, "Inglaterra", "Estados Unidos", "38–23"],
      [1991, "Estados Unidos", "Inglaterra", "19–6"],
    ],
  },
};
