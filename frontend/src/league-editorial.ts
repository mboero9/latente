/** Fixture ordering: Primera A Argentina, Europe's top domestic divisions,
 * major cups, MLS/Americas, then lower divisions. Identical in live and Matches.
 */
export const TOP_FLIGHT_LEAGUES=new Set([
  128,39,140,135,78,61,94,88,179,144,203,
]);
const ID_RANK:Record<number,number>={
  128:0,39:1,140:2,135:3,78:4,61:5,94:6,88:7,
  179:8,144:9,203:10,
  2:20,13:21,11:22,3:23,848:24,130:25,1:26,4:27,9:28,
  253:30,71:31,262:32,72:33,239:34,265:35,268:36,
  242:37,281:38,250:39,
  129:50,131:51,132:52,133:53,134:54,45:55,141:56,
};
const EUROPE=new Set(["england","spain","italy","germany","france",
  "portugal","netherlands","scotland","belgium","turkey","austria",
  "greece","switzerland","denmark","norway","sweden"]);
const AMERICA=new Set(["brazil","brasil","uruguay","colombia","chile",
  "paraguay","ecuador","peru","mexico","usa","united states",
  "canada","bolivia","venezuela","costa rica"]);
export function editorialLeagueRank(id:number,country?:string|null):number{
 const known=ID_RANK[id];if(known!==undefined)return known;
 const c=(country||"").toLowerCase().trim();
 if(c==="argentina")return 60;
 if(EUROPE.has(c))return 70;
 if(AMERICA.has(c))return 80;
 return 100;
}
export const EDITORIAL_ORDER=ID_RANK;
export const isTopFlightLeague=(id:number)=>TOP_FLIGHT_LEAGUES.has(id);
