/** Editorial football legends snapshot, audited on 19 October 2026.
 * Player-level goal/assist definitions differ between modern and historic
 * eras. Null means UNKNOWN/NOT COMPARABLE, never zero.
 * Cristiano Ronaldo (Portugal), not Ronaldo Nazário (Brazil).
 */
export type LegendId="messi"|"maradona"|"cristiano"|"pele";
export type Legend={
  id:LegendId;name:string;shortName:string;country:string;
  portraitFile:string;portraitPage:string;portraitCredit:string;
  era:string;clubs:string;active:boolean;
  goals:number;goalsSource:string;matches:number|null;
  assists:number|null;assistsSource:string|null;
  worlds:number;worldYears:string;worldGoals:number|null;
  domesticLeagues:number|null;domesticLabel:string;
  championsLeague:number|null;libertadores:number|null;
  internationalClubCups:number;internationalClubCupLabel:string;
  clubHonours:string[];
  ballon:number|null;ballonNote?:string;
  goldenShoe:number|null;laureus:number|null;
  worldGoldenBall:number|null;theBest:number|null;
  honours:string[];
};
export const LEGEND_SNAPSHOT="2026-10-17";
export const LEGEND_SOURCES={
  modern:"https://messivsronaldo17.com/es/compare",
  historic:"https://www.cnnbrasil.com.br/esportes/futebol/messi-maradona-pele-e-outros-veja-a-comparacao-entre-numeros-dos-craques/",
  fifaMaradonaMessi:"https://www.fifa.com/es/tournaments/mens/worldcup/canadamexicousa2026/articles/estadisticas-maradona-messi-mundiales",
  fifaPele:"https://www.fifa.com/es/articles/pele-brasil-maximo-ganador-copa-mundial-fifa",
  fifaMaradona:"https://inside.fifa.com/tournaments/mens/worldcup/1986mexico/news/diego-maradona-images-of-a-unique-career",
  uefaShoe:"https://www.uefa.com/uefachampionsleague/news/0240-0e9820faf5bc-aef12ea39713-1000--how-do-gerd-muller-lionel-messi-and-cristiano-/",
  uefaRonaldo:"https://www.uefa.com/uefachampionsleague/news/02a7-2136b8f054ea-76a61b3f9d24-1000--cristiano-ronaldo-in-the-champions-league-records-stats-wh/",
  barca:"https://www.fcbarcelona.com/en/news/2208549/the-most-decorated-player-in-barca-history",
  laureus:"https://www.laureus.com/world-sports-awards/past-winners",
  fifaMaradonaTitles:"https://inside.fifa.com/tournaments/mens/worldcup/1986mexico/news/diego-maradona-images-of-a-unique-career",
} as const;
export const LEGENDS:Legend[]=[
  {
    id:"messi",name:"Lionel Messi",shortName:"Messi",country:"Argentina",
    portraitFile:"Lionel Messi WC2022.jpg",
    portraitPage:"https://commons.wikimedia.org/wiki/File:Lionel_Messi_WC2022.jpg",
    portraitCredit:"Wikimedia Commons · imagen de Messi con Argentina, 2022 (ver licencia)",
    era:"2004–actualidad",clubs:"Barcelona · PSG · Inter Miami",active:true,
    goals:936,goalsSource:LEGEND_SOURCES.modern,matches:1181,
    assists:427,assistsSource:LEGEND_SOURCES.modern,
    worlds:1,worldYears:"2022",worldGoals:null,
    domesticLeagues:12,domesticLabel:"10 La Liga + 2 Ligue 1",
    championsLeague:4,libertadores:null,internationalClubCups:3,
    internationalClubCupLabel:"Mundiales de Clubes FIFA",
    clubHonours:["Barcelona: 35 trofeos (10 ligas, 7 Copas del Rey, 4 Champions, 3 Mundiales de Clubes).",
      "PSG: 2 Ligue 1 y 1 Supercopa de Francia.",
      "Inter Miami: Leagues Cup 2023, Supporters’ Shield 2024, MLS Cup 2025."],
    ballon:8,goldenShoe:6,laureus:2,worldGoldenBall:2,theBest:3,
    honours:["Balón de Oro: 8 (2009, 2010, 2011, 2012, 2015, 2019, 2021, 2023)",
      "Bota de Oro europea: 6",
      "Laureus deportista del año: 2020 (compartido) y 2023",
      "Balón de Oro del Mundial: 2014 y 2022",
      "The Best FIFA: 2019, 2022 y 2023",
      "Copa América: 2021 y 2024"],
  },
  {
    id:"maradona",name:"Diego Maradona",shortName:"Maradona",country:"Argentina",
    portraitFile:"Elgrafico 3125 maradona.jpg",
    portraitPage:"https://commons.wikimedia.org/wiki/File:Elgrafico_3125_maradona.jpg",
    portraitCredit:"El Gráfico, agosto 1979 · fotografía histórica (ver licencia en Commons)",
    era:"1976–1997",clubs:"Argentinos · Boca · Barcelona · Napoli · Sevilla · Newell’s",active:false,
    goals:347,goalsSource:LEGEND_SOURCES.historic,matches:null,
    assists:null,assistsSource:null,
    worlds:1,worldYears:"1986",worldGoals:8,
    domesticLeagues:3,domesticLabel:"1 Boca + 2 Napoli",
    championsLeague:0,libertadores:0,internationalClubCups:1,
    internationalClubCupLabel:"Copa UEFA 1989",
    clubHonours:["Boca Juniors: Metropolitano 1981.",
      "Barcelona: Copa del Rey 1983, Copa de la Liga y Supercopa de España.",
      "Napoli: 2 Serie A, Coppa Italia, Copa UEFA 1989 y Supercoppa Italia (5 trofeos)."],
    ballon:null,ballonNote:"No elegible durante su carrera por la restricción de nacionalidad anterior a 1995.",
    goldenShoe:null,laureus:null,worldGoldenBall:1,theBest:null,
    honours:["Mundial 1986: campeón y Balón de Oro del torneo.",
      "Mundial 1986: 5 goles y 5 asistencias en el torneo (FIFA).",
      "Balón de Oro europeo: no era elegible en su época.",
      "Laureus/The Best: premios creados posteriormente."],
  },
  {
    id:"cristiano",name:"Cristiano Ronaldo",shortName:"C. Ronaldo",country:"Portugal",
    portraitFile:"Cristiano Ronaldo, 2023.jpg",
    portraitPage:"https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo,_2023.jpg",
    portraitCredit:"Foto de Ronaldo con Al Nassr, 2023 · Mehrdad Esfahani/SNN (CC BY 4.0)",
    era:"2002–actualidad",clubs:"Sporting · Manchester United · Real Madrid · Juventus · Al Nassr",active:true,
    goals:981,goalsSource:LEGEND_SOURCES.modern,matches:1340,
    assists:261,assistsSource:LEGEND_SOURCES.modern,
    worlds:0,worldYears:"—",worldGoals:null,
    domesticLeagues:7,domesticLabel:"3 Premier + 2 La Liga + 2 Serie A",
    championsLeague:5,libertadores:null,internationalClubCups:4,
    internationalClubCupLabel:"Mundiales de Clubes FIFA",
    clubHonours:["Manchester United: 3 Premier League y Champions 2008.",
      "Real Madrid: 2 La Liga y 4 Champions (2014, 2016, 2017 y 2018).",
      "Juventus: 2 Serie A, 1 Copa Italia y 2 Supercopas."],
    ballon:5,goldenShoe:4,laureus:0,worldGoldenBall:0,theBest:2,
    honours:["Balón de Oro: 5 (2008, 2013, 2014, 2016, 2017)",
      "Bota de Oro europea: 4",
      "The Best FIFA: 2016 y 2017",
      "Eurocopa con Portugal: 2016",
      "UEFA Nations League: 2019 y 2025"],
  },
  {
    id:"pele",name:"Pelé",shortName:"Pelé",country:"Brasil",
    portraitFile:"Pelé.jpg",
    portraitPage:"https://commons.wikimedia.org/wiki/File:Pel%C3%A9.jpg",
    portraitCredit:"Pelé en 2004 · Ricardo Stuckert/Agência Brasil (CC BY 3.0 BR)",
    era:"1956–1977",clubs:"Santos · New York Cosmos",active:false,
    goals:767,goalsSource:LEGEND_SOURCES.historic,matches:null,
    assists:null,assistsSource:null,
    worlds:3,worldYears:"1958 · 1962 · 1970",worldGoals:12,
    domesticLeagues:7,domesticLabel:"6 Brasileirões/Taça Brasil + 1 NASL (criterios históricos)",
    championsLeague:null,libertadores:2,internationalClubCups:2,
    internationalClubCupLabel:"Copas Intercontinentales",
    clubHonours:["Santos: 6 títulos nacionales brasileños reconocidos retrospectivamente.",
      "Santos: 2 Libertadores y 2 Copas Intercontinentales (1962 y 1963).",
      "Santos: 10 Campeonatos Paulistas (torneo regional).",
      "New York Cosmos: NASL Soccer Bowl 1977."],
    ballon:null,ballonNote:"No elegible durante su carrera; premios honoríficos posteriores no se suman como Balón de Oro competitivo.",
    goldenShoe:null,laureus:null,worldGoldenBall:null,theBest:null,
    honours:["Único jugador campeón de 3 Mundiales masculinos: 1958, 1962, 1970.",
      "12 goles en Mundiales según FIFA.",
      "Balón de Oro europeo: fuera de elegibilidad histórica.",
      "Laureus/The Best: no existían durante su carrera."],
  },
];
export function goalContributions(legend:Legend):number|null {
 return legend.assists===null?null:legend.goals+legend.assists;
}
export function goalContributionsPerGame(legend:Legend):number|null {
 const total=goalContributions(legend);
 return total!==null && legend.matches!==null && legend.matches>0
   ? Math.round(total / legend.matches *100)/100 : null;
}
