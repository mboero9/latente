/** Major senior competitions lead the home feed; reserves and youth stay last. */
export const TOP_FLIGHT_LEAGUES=new Set([
  128,39,140,135,78,61,94,88,179,144,203,
]);
const ID_RANK:Record<number,number>={
  128:0,13:1,11:2,130:3,2:4,3:5,5:6,1:7,4:8,9:9,848:10,
  39:10,140:11,135:12,78:13,61:14,71:15,253:16,262:17,
  94:18,88:19,16:20,179:21,144:22,203:23,
  239:24,265:25,268:26,242:27,281:28,250:29,
  129:60,131:61,132:62,133:63,134:64,72:65,45:66,141:67,
};
const EUROPE=new Set(["england","spain","italy","germany","france",
  "portugal","netherlands","scotland","belgium","turkey","austria",
  "greece","switzerland","denmark","norway","sweden"]);
const AMERICA=new Set(["brazil","brasil","uruguay","colombia","chile",
  "paraguay","ecuador","peru","mexico","usa","united states",
  "canada","bolivia","venezuela","costa rica"]);
export function isDevelopmentLeague(name:string):boolean {
 const normalized=name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 return /\b(?:reserv(?:as?|es?)|youth|juvenil(?:es)?|academy|development|proyeccion)\b/.test(normalized)
   || /\b(?:u|sub)[\s-]*(?:1[5-9]|2[0-3])\b/.test(normalized);
}
export function isFeaturedLeague(id:number,name=""):boolean {
 const rank=ID_RANK[id];
 return rank!==undefined && rank<50 && !isDevelopmentLeague(name);
}
export function editorialLeagueRank(id:number,country?:string|null,name=""):number{
 if(isDevelopmentLeague(name))return 1000;
 const known=ID_RANK[id];if(known!==undefined)return known;
 const c=(country||"").toLowerCase().trim();
 if(c==="argentina")return 85;
 if(EUROPE.has(c))return 70;
 if(AMERICA.has(c))return 80;
 return 100;
}
export const EDITORIAL_ORDER=ID_RANK;
export const isTopFlightLeague=(id:number)=>TOP_FLIGHT_LEAGUES.has(id);
