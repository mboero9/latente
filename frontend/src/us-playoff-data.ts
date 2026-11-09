/** Completed 2026 postseasons. Keep editions separate from regular-season standings.
 * MLB: https://www.mlb.com/postseason/history/2026
 * NHL: https://records.nhl.com/playoff-summary/series-results?season=2026
 * Each entry is winner, eliminated team, series wins, series losses.
 */
export type USPlayoffSport = "mlb" | "nhl";
export type USPlayoffSeries = {
  winner:string;
  loser:string;
  wins:number;
  losses:number;
};
export type USPlayoffRound = { label:string; series:USPlayoffSeries[] };
export type USPlayoffSide = { label:string; rounds:USPlayoffRound[] };
export type USPlayoffEdition = {
  year:number;
  edition:string;
  trophy:string;
  champion:string;
  runnerUp:string;
  final:USPlayoffSeries;
  sides:USPlayoffSide[];
  source:string;
};
const tie=(winner:string,loser:string,wins:number,losses:number):USPlayoffSeries=>
  ({winner,loser,wins,losses});

export const US_PLAYOFF_2026:Record<USPlayoffSport,USPlayoffEdition>={
  mlb:{
    year:2026,edition:"2026",trophy:"Serie Mundial",champion:"Milwaukee Brewers",
    runnerUp:"Tampa Bay Rays",
    final:tie("Milwaukee Brewers","Tampa Bay Rays",4,1),
    source:"https://www.mlb.com/postseason/history/2026",
    sides:[
      {label:"Liga Americana",rounds:[
        {label:"Comodines",series:[
          tie("New York Yankees","Boston Red Sox",2,0),
          tie("Chicago White Sox","Houston Astros",2,0)]},
        {label:"Series divisionales",series:[
          tie("Tampa Bay Rays","New York Yankees",3,0),
          tie("Cleveland Guardians","Chicago White Sox",3,2)]},
        {label:"Final de Liga Americana",series:[
          tie("Tampa Bay Rays","Cleveland Guardians",4,2)]},
      ]},
      {label:"Liga Nacional",rounds:[
        {label:"Comodines",series:[
          tie("San Diego Padres","Chicago Cubs",2,0),
          tie("Atlanta Braves","Philadelphia Phillies",2,1)]},
        {label:"Series divisionales",series:[
          tie("Milwaukee Brewers","San Diego Padres",3,1),
          tie("Los Angeles Dodgers","Atlanta Braves",3,1)]},
        {label:"Final de Liga Nacional",series:[
          tie("Milwaukee Brewers","Los Angeles Dodgers",4,0)]},
      ]},
    ],
  },
  nhl:{
    year:2026,edition:"2025–26",trophy:"Stanley Cup",champion:"Carolina Hurricanes",
    runnerUp:"Vegas Golden Knights",
    final:tie("Carolina Hurricanes","Vegas Golden Knights",4,2),
    source:"https://records.nhl.com/playoff-summary/series-results?season=2026",
    sides:[
      {label:"Conferencia Este",rounds:[
        {label:"Primera ronda",series:[
          tie("Carolina Hurricanes","Ottawa Senators",4,0),
          tie("Philadelphia Flyers","Pittsburgh Penguins",4,2),
          tie("Montreal Canadiens","Tampa Bay Lightning",4,3),
          tie("Buffalo Sabres","Boston Bruins",4,2)]},
        {label:"Segunda ronda",series:[
          tie("Carolina Hurricanes","Philadelphia Flyers",4,0),
          tie("Montreal Canadiens","Buffalo Sabres",4,3)]},
        {label:"Final del Este",series:[
          tie("Carolina Hurricanes","Montreal Canadiens",4,1)]},
      ]},
      {label:"Conferencia Oeste",rounds:[
        {label:"Primera ronda",series:[
          tie("Vegas Golden Knights","Utah Mammoth",4,2),
          tie("Anaheim Ducks","Edmonton Oilers",4,2),
          tie("Colorado Avalanche","Los Angeles Kings",4,0),
          tie("Minnesota Wild","Dallas Stars",4,2)]},
        {label:"Segunda ronda",series:[
          tie("Vegas Golden Knights","Anaheim Ducks",4,2),
          tie("Colorado Avalanche","Minnesota Wild",4,1)]},
        {label:"Final del Oeste",series:[
          tie("Vegas Golden Knights","Colorado Avalanche",4,0)]},
      ]},
    ],
  },
};
