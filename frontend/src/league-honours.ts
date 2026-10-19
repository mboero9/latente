/** Explicit, sourced RECENT champions; never infer champions from regular
 * season rank one, particularly for MLS/Argentina playoff formats.
 * Editorial snapshot at October 2026; NOT a claim of all-time completeness.
 * Every competition includes its governing-body/primary source URL.
 */
export type LeagueChampion = {
  edition:string;
  winner:string;
};
export type LeagueHonours = {
  trophy:string;
  detail:string;
  source:string;
  champions:LeagueChampion[];
};
const CATALOG:Record<number,LeagueHonours> = {
  253:{trophy:"MLS Cup · campeones de playoffs",
    detail:"Campeón de la MLS Cup, no líder de conferencia ni ganador del Supporters’ Shield. Temporada 2026 aún sin finalizar.",
    source:"https://es.mlssoccer.com/noticias/clubes-que-ganaron-la-mls-cup-en-los-ultimos-5-anos",
    champions:[
      {edition:"2025",winner:"Inter Miami CF"},
      {edition:"2024",winner:"LA Galaxy"},
      {edition:"2023",winner:"Columbus Crew"},
      {edition:"2022",winner:"Los Angeles FC"},
      {edition:"2021",winner:"New York City FC"},
      {edition:"2020",winner:"Columbus Crew"},
      {edition:"2019",winner:"Seattle Sounders FC"},
      {edition:"2018",winner:"Atlanta United FC"},
      {edition:"2017",winner:"Toronto FC"},
      {edition:"2016",winner:"Seattle Sounders FC"},
    ]},
  39:{trophy:"Premier League · campeones",
    detail:"Temporadas completas de la primera división inglesa. La temporada 2026/27 sigue en curso.",
    source:"https://www.premierleague.com/en/premier-league-explained",
    champions:[
      {edition:"2025/26",winner:"Arsenal"},
      {edition:"2024/25",winner:"Liverpool"},
      {edition:"2023/24",winner:"Manchester City"},
      {edition:"2022/23",winner:"Manchester City"},
      {edition:"2021/22",winner:"Manchester City"},
      {edition:"2020/21",winner:"Manchester City"},
      {edition:"2019/20",winner:"Liverpool"},
      {edition:"2018/19",winner:"Manchester City"},
    ]},
  128:{trophy:"Primera División argentina · campeones",
    detail:"Distingue ligas, Apertura y Clausura: no confundir el líder de la tabla anual con un ganador de playoff.",
    source:"https://www.afa.com.ar/clubdejugadores/pages/campeones-de-primera-division",
    champions:[
      {edition:"Apertura 2026",winner:"Belgrano (Córdoba)"},
      {edition:"Clausura 2025",winner:"Estudiantes de La Plata"},
      {edition:"Apertura 2025",winner:"Platense"},
      {edition:"Liga 2024",winner:"Vélez Sarsfield"},
      {edition:"Liga 2023",winner:"River Plate"},
      {edition:"Liga 2022",winner:"Boca Juniors"},
      {edition:"Liga 2021",winner:"River Plate"},
      {edition:"Superliga 2019/20",winner:"Boca Juniors"},
      {edition:"Superliga 2018/19",winner:"Racing Club"},
    ]},
  140:{trophy:"La Liga · campeones",
    detail:"Títulos de Primera División de España por temporada terminada.",
    source:"https://rfef.es/es/noticias/los-presidentes-de-la-rfef-y-laliga-entregan-al-fc-barcelona-su-29o-trofeo-de-campeones-de",
    champions:[
      {edition:"2025/26",winner:"FC Barcelona"},
      {edition:"2024/25",winner:"FC Barcelona"},
      {edition:"2023/24",winner:"Real Madrid"},
      {edition:"2022/23",winner:"FC Barcelona"},
      {edition:"2021/22",winner:"Real Madrid"},
    ]},
  135:{trophy:"Serie A · campeones",
    detail:"Scudetto de la primera división italiana; se excluyen copas nacionales.",
    source:"https://www.inter.it/en/club/palmares/serie-a",
    champions:[
      {edition:"2025/26",winner:"Inter de Milán"},
      {edition:"2024/25",winner:"Napoli"},
      {edition:"2023/24",winner:"Inter de Milán"},
      {edition:"2022/23",winner:"Napoli"},
      {edition:"2021/22",winner:"AC Milan"},
    ]},
  61:{trophy:"Ligue 1 · campeones",
    detail:"Campeonato francés de primera división, no la Copa de Francia.",
    source:"https://ligue1.com/en/articles/l1_article_289-le-palmares-des-champions-de-ligue-1",
    champions:[
      {edition:"2025/26",winner:"Paris Saint-Germain"},
      {edition:"2024/25",winner:"Paris Saint-Germain"},
      {edition:"2023/24",winner:"Paris Saint-Germain"},
      {edition:"2022/23",winner:"Paris Saint-Germain"},
      {edition:"2021/22",winner:"Paris Saint-Germain"},
    ]},
  78:{trophy:"Bundesliga · campeones",
    detail:"Primera división alemana. Se incluyen únicamente ediciones finalizadas.",
    source:"https://www.bundesliga.com/en/bundesliga/news/bayern-munich-vfb-stuttgart-match-report-highlights-matchday-30-champions-davies-kane-36979",
    champions:[
      {edition:"2025/26",winner:"Bayern Múnich"},
      {edition:"2024/25",winner:"Bayern Múnich"},
      {edition:"2023/24",winner:"Bayer Leverkusen"},
      {edition:"2022/23",winner:"Bayern Múnich"},
      {edition:"2021/22",winner:"Bayern Múnich"},
    ]},
  71:{trophy:"Brasileirão Série A · campeones",
    detail:"Campeones del campeonato brasileño de liga; 2026 continúa en disputa.",
    source:"https://www.cbf.com.br/futebol-brasileiro/noticias/detalhes/jogosdehoje-campeonato-brasileiro-serie-b/cbf-celebra-uma-das-edicoes-mais-equilibradas-do-brasileirao",
    champions:[
      {edition:"2025",winner:"Flamengo"},
      {edition:"2024",winner:"Botafogo"},
      {edition:"2023",winner:"Palmeiras"},
      {edition:"2022",winner:"Palmeiras"},
    ]},
  2:{trophy:"UEFA Champions League · campeones",
    detail:"Ganador de la final, no líder de la fase de liga.",
    source:"https://es.uefa.com/news/0252-0e98d341867a-1f3b773dccf1-1000--todas-las-finales-en-video/",
    champions:[
      {edition:"2025/26",winner:"Paris Saint-Germain"},
      {edition:"2024/25",winner:"Paris Saint-Germain"},
      {edition:"2023/24",winner:"Real Madrid"},
      {edition:"2022/23",winner:"Manchester City"},
      {edition:"2021/22",winner:"Real Madrid"},
    ]},
  13:{trophy:"CONMEBOL Libertadores · campeones",
    detail:"Ganadores de la final continental; no confundir clasificación de grupos con título.",
    source:"https://gol.conmebol.com/libertadores/es/news/los-campeones-de-la-conmebol-libertadores-que-iran-por-una-nueva-corona",
    champions:[
      {edition:"2025",winner:"Flamengo"},
      {edition:"2024",winner:"Botafogo"},
      {edition:"2023",winner:"Fluminense"},
      {edition:"2022",winner:"Flamengo"},
      {edition:"2021",winner:"Palmeiras"},
      {edition:"2020",winner:"Palmeiras"},
    ]},
  11:{trophy:"Copa Sudamericana · campeones",
    detail:"Campeones de la final continental; no líderes de fase de grupos.",
    source:"https://gol.conmebol.com/sudamericana/es/news/lanus-campeon-de-la-conmebol-sudamericana",
    champions:[
      {edition:"2025",winner:"Lanús"},
      {edition:"2024",winner:"Racing Club"},
      {edition:"2023",winner:"LDU Quito"},
      {edition:"2022",winner:"Independiente del Valle"},
    ]},
};
export const leagueHonours = (id:number):LeagueHonours|null => CATALOG[id]||null;
