/** Editorial football legends snapshot, audited on 19 October 2026.
 * Player-level goal/assist definitions differ between modern and historic
 * eras. Null means UNKNOWN/NOT COMPARABLE, never zero.
 * Cristiano Ronaldo (Portugal), not Ronaldo Nazário (Brazil).
 */
import type {CareerGoals} from "./career-goals";
export type LegendId="messi"|"maradona"|"cristiano"|"pele";
export type Legend={
  id:LegendId;name:string;shortName:string;country:string;
  portraitFile:string;portraitUrl?:string;portraitPage:string;portraitCredit:string;
  era:string;clubs:string;active:boolean;
  goals:number;goalsSource:string;matches:number|null;
  goalsAsOf?:string; goalsAfterCutoff?:boolean; goalsChangedSinceSnapshot?:boolean;
  assists:number|null;assistsSource:string|null;
  worlds:number;worldYears:string;worldGoals:number|null;
  /** World Cups are the men's senior FIFA World Cup finals, through 2026. */
  worldAppearances:number;worldMatches:number|null;worldAssists:number|null;
  /** Senior CONMEBOL Copa América: — when not applicable (Portugal). */
  copaAmerica:number|null;copaAmericaYears:string;
  copaAmericaEditions:number|null;copaAmericaMatches:number|null;copaAmericaGoals:number|null;
  /** The modern 2022 UEFA–CONMEBOL title vs. its 1993 predecessor. */
  finalissima:number|null;artemioFranchi:number|null;
  euro:number|null;uefaNationsLeague:number|null;
  /** Euros only apply to UEFA players; records are finals, excluding qualifiers. */
  euroYears:string;euroEditions:number|null;euroMatches:number|null;
  euroGoals:number|null;euroRunnersUp:number|null;
  nationsYears:string;
  /** FIFA Confederations Cup best RESULT, not automatically a title. */
  confederationsCupBest:string|null;
  /** Youth/Olympic wins kept distinct from senior official championships. */
  worldU20:number|null;olympicGold:number|null;
  seniorNationalTitles:number|null;
  seniorCaps:number|null;seniorGoals:number|null;seniorAssists:number|null;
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
  fifaWorld2026:"https://www.fifa.com/es/articles/todos-los-goles-de-lionel-messi-en-la-copa-mundial-2026",
  fifaWorld2026Summary:"https://ar.fifa.com/es/tournament-organisation/fifa-world-cup-2026-by-the-numbers/on-the-pitch",
  optaWorldStats:"https://theanalyst.com/articles/most-world-cup-goals",
  worldCupRecords:"https://messivsronaldo17.com/es/world-cup",
  fifaPeleWorldAssists:"https://www.fifa.com/es/tournaments/mens/worldcup/canadamexicousa2026/articles/pele-lionel-messi-contribucion-record-goles-asistencias",
  conmebolMessi:"https://copaamerica.com/es/novedades/lionel-messi-despedida-seleccion-argentina-copa-america",
  conmebolMaradona:"https://copaamerica.com/es/novedades/diego-maradona-camiseta-6-golazos-copa-america",
  conmebolPele:"https://copaamerica.com/es/novedades/pele-rey-goleador-copa-america-1959",
  uefaFinalissima:"https://es.uefa.com/news/0276-15494e8ad19e-437b0445d205-1000--cronica-y-video-argentina-se-lleva-la-finalissima/",
  uefaFinalissimaHistory:"https://www.uefa.com/finalissima/news/02a0-1f77cae6dc71-ae12f907ba16-1000--finalissima-history-the-previous-three-editions/",
  uefaFinalissima2026Cancelled:"https://es.uefa.com/news-media/news/02a3-2026c8224872-c5c2d895144a-1000--se-cancela-la-edicion-de-2026-de-la-finalissima/",
  uefaNations:"https://es.uefa.com/uefanationsleague/news/026e-1372b24e2b52-ac6946e71456-1000--palmares-de-la-uefa-nations-league/",
  uefaRonaldoIntl:"https://www.uefa.com/uefanationsleague/news/0253-0d820b46805f-b78ccae2c451-1000--what-uefa-records-does-cristiano-ronaldo-hold/",
  uefaEuro2016:"https://www.uefa.com/uefaeuro/history/news/0253-0d81c1ad22fb-e697e083ebc0-1000--pepe-and-ronaldo-double-up-with-euro-triumph/",
  uefaEuroRonaldoRecords:"https://www.uefa.com/uefaeuro/history/news/026a-126ca1cf8380-48e6f1f55119-1000--all-ronaldo-s-euro-records/",
  uefaPortugalEuro:"https://www.uefa.com/uefaeuro/history/news/0269-1237d7969161-d49b9f604aa1-1000--portugal-all-their-euro-records-and-stats/",
  uefaNations2025:"https://www.uefa.com/uefanationsleague/history/2025/",
  fifaConfederations2017:"https://inside.fifa.com/tournaments/mens/confederationscup/russia2017/news/portugal-come-from-behind-to-finish-third-2899813",
  fifaConfederationsRonaldo:"https://inside.fifa.com/tournaments/mens/confederationscup/russia2017/news/preview-portugal-v-mexico-2899529",
  fifaYouth:"https://www.fifa.com/es/tournaments/mens/u20worldcup/chile-2025/articles/messi-pogba-maradona-y-mas-ganadores-balon-de-oro-copa-mundial-sub-20-fifa",
  fifaMessiYouthOlympics:"https://www.fifa.com/en/articles/lionel-messi-argentina-career",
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
    worlds:1,worldYears:"2022",worldGoals:21,
    worldAppearances:6,worldMatches:34,worldAssists:12,
    copaAmerica:2,copaAmericaYears:"2021 · 2024",
    copaAmericaEditions:7,copaAmericaMatches:39,copaAmericaGoals:14,
    finalissima:1,artemioFranchi:0,euro:null,uefaNationsLeague:null,
    euroYears:"No corresponde · CONMEBOL",euroEditions:null,euroMatches:null,
    euroGoals:null,euroRunnersUp:null,nationsYears:"No corresponde · CONMEBOL",
    confederationsCupBest:null,
    worldU20:1,olympicGold:1,seniorNationalTitles:4,
    seniorCaps:208,seniorGoals:126,seniorAssists:68,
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
      "Copa América: 2021 y 2024 (dos títulos); Finalissima 2022 (victoria 3-0 frente a Italia).", "Copa Mundial FIFA: Qatar 2022, 21 goles en Mundiales a través de 2026.", "Mundial Sub-20 2005 y oro olímpico Pekín 2008 (categorías separadas de selección mayor)."],
  },
  {
    id:"maradona",name:"Diego Maradona",shortName:"Maradona",country:"Argentina",
    portraitFile:"Elgrafico 3125 maradona.jpg",
    portraitUrl:"/images/legends/maradona-argentina-480.webp",
    portraitPage:"/images/legends/maradona-argentina.png",
    portraitCredit:"Fotografía aportada para Latente",
    era:"1976–1997",clubs:"Argentinos · Boca · Barcelona · Napoli · Sevilla · Newell’s",active:false,
    goals:347,goalsSource:LEGEND_SOURCES.historic,matches:null,
    assists:null,assistsSource:null,
    worlds:1,worldYears:"1986",worldGoals:8,
    worldAppearances:4,worldMatches:21,worldAssists:null,
    copaAmerica:0,copaAmericaYears:"—",
    copaAmericaEditions:3,copaAmericaMatches:12,copaAmericaGoals:4,
    finalissima:0,artemioFranchi:1,euro:null,uefaNationsLeague:null,
    euroYears:"No corresponde · CONMEBOL",euroEditions:null,euroMatches:null,
    euroGoals:null,euroRunnersUp:null,nationsYears:"No corresponde · CONMEBOL",
    confederationsCupBest:null,
    worldU20:1,olympicGold:0,seniorNationalTitles:2,
    seniorCaps:91,seniorGoals:34,seniorAssists:null,
    domesticLeagues:3,domesticLabel:"1 Boca + 2 Napoli",
    championsLeague:0,libertadores:0,internationalClubCups:1,
    internationalClubCupLabel:"Copa UEFA 1989",
    clubHonours:["Boca Juniors: Metropolitano 1981.",
      "Barcelona: Copa del Rey 1983, Copa de la Liga y Supercopa de España.",
      "Napoli: 2 Serie A, Coppa Italia, Copa UEFA 1989 y Supercoppa Italia (5 trofeos)."],
    ballon:null,ballonNote:"No elegible durante su carrera por la restricción de nacionalidad anterior a 1995.",
    goldenShoe:null,laureus:null,worldGoldenBall:1,theBest:null,
    honours:["Mundial 1986: campeón y Balón de Oro del torneo.",
      "Mundial 1986: 5 goles y 5 asistencias en el torneo (FIFA).", "Copa Artemio Franchi 1993: ganó el precursor de la Finalissima como capitán de Argentina ante Dinamarca.",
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
    worlds:0,worldYears:"—",worldGoals:11,
    worldAppearances:6,worldMatches:27,worldAssists:2,
    copaAmerica:null,copaAmericaYears:"No aplica",
    copaAmericaEditions:null,copaAmericaMatches:null,copaAmericaGoals:null,
    finalissima:0,artemioFranchi:0,euro:1,uefaNationsLeague:2,
    euroYears:"2016",euroEditions:6,euroMatches:30,
    euroGoals:14,euroRunnersUp:1,nationsYears:"2019 · 2025",
    confederationsCupBest:"3.º (Portugal, 2017)",
    worldU20:0,olympicGold:0,seniorNationalTitles:3,
    seniorCaps:234,seniorGoals:146,seniorAssists:null,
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
      "Eurocopa con Portugal: 2016; finalista en 2004.",
      "EURO UEFA: 6 fases finales, 30 partidos y 14 goles (récords históricos de UEFA).",
      "UEFA Nations League: 2019 y 2025",
      "Copa FIFA Confederaciones 2017: Portugal terminó tercero; Cristiano disputó el torneo, pero no el partido por el tercer puesto.", "Mundiales FIFA: 11 goles hasta 2026 (Opta y UEFA, cierre de torneo)."],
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
    worldAppearances:4,worldMatches:14,worldAssists:9,
    copaAmerica:0,copaAmericaYears:"—",
    copaAmericaEditions:1,copaAmericaMatches:6,copaAmericaGoals:8,
    finalissima:null,artemioFranchi:null,euro:null,uefaNationsLeague:null,
    euroYears:"No corresponde · CONMEBOL",euroEditions:null,euroMatches:null,
    euroGoals:null,euroRunnersUp:null,nationsYears:"No corresponde · CONMEBOL",
    confederationsCupBest:null,
    worldU20:null,olympicGold:0,seniorNationalTitles:3,
    seniorCaps:92,seniorGoals:77,seniorAssists:null,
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
      "12 goles y 9 asistencias registradas en Mundiales (FIFA).", "Copa América 1959: 8 goles en 6 partidos y subcampeón de Brasil (CONMEBOL).",
      "Balón de Oro europeo: fuera de elegibilidad histórica.",
      "Laureus/The Best: no existían durante su carrera."],
  },
];
/** National-team continental cups: compare Copa América vs EURO fairly,
 * never treat a UEFA player's ineligibility for Copa América as zero titles. */
export function continentalCompetition(legend:Legend):"Copa América"|"Eurocopa UEFA" {
 return legend.country==="Portugal"?"Eurocopa UEFA":"Copa América";
}
export function continentalTitles(legend:Legend):number {
 return legend.country==="Portugal"?(legend.euro??0):(legend.copaAmerica??0);
}
export function continentalEditionCount(legend:Legend):number|null {
 return legend.country==="Portugal"?legend.euroEditions:legend.copaAmericaEditions;
}
export function continentalGoals(legend:Legend):number|null {
 return legend.country==="Portugal"?legend.euroGoals:legend.copaAmericaGoals;
}
export function continentalYears(legend:Legend):string {
 return legend.country==="Portugal"?legend.euroYears:legend.copaAmericaYears;
}

export function goalContributions(legend:Legend):number|null {
 if (legend.goalsChangedSinceSnapshot) return null;
 return legend.assists===null?null:legend.goals+legend.assists;
}

/** Career goals share the ranking ledger; other metrics retain their own cutoff. */
// Same provider and cutoff for goals, appearances and assists.
export const CAREER_CUTOFF="20/12/2026";
export const CURRENT_STATS={
 messi:{goals:937,assists:428,matches:1187},
 cristiano:{goals:991,assists:262,matches:1350}
};
export function legendsWithCareerGoals(goals:Record<string,CareerGoals>):Legend[] {
 return LEGENDS.map(player=>{
   const current=goals[player.name];
   const stats=player.id==="messi"||player.id==="cristiano"?CURRENT_STATS[player.id]:undefined;
   const aligned=stats && current && (current.evaluatedOn||"")>="2026-12-20" && current.goals===stats.goals && !current.afterCutoff;
   return current?{...player,...(aligned?stats:{}),goals:current.goals,goalsSource:current.source,
     goalsAsOf:current.asOf,goalsAfterCutoff:current.afterCutoff,
     goalsChangedSinceSnapshot:!aligned && current.goals!==player.goals}:player;
 });
}
export function goalContributionsPerGame(legend:Legend):number|null {
 const total=goalContributions(legend);
 return total!==null && legend.matches!==null && legend.matches>0
   ? Math.round(total / legend.matches *100)/100 : null;
}

/** Do not divide fresh goals by an older appearance count. */
export function goalsPerGame(legend:Legend):number|null {
 return !legend.goalsChangedSinceSnapshot && legend.matches!==null && legend.matches>0
   ? legend.goals/legend.matches : null;
}

