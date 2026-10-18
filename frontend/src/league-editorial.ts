/** Stable editorial match order. No alphabetic ordering for match groups.
 * Argentina, major Europe, Americas (including MLS), then other leagues.
 * A league is never invented merely because it appears in the hierarchy.
 */
const ID_RANK:Record<number,number>={
  // Primera División, national cup, CONMEBOL.
  128:0,130:1,129:2,13:3,11:4,131:5,132:6,
  // UEFA flagship competitions and top domestic leagues.
  2:10,39:11,140:12,135:13,78:14,61:15,3:16,848:17,
  94:18,88:19,203:20,45:21,144:22,141:23,
  // North and South America (MLS notably near the top).
  253:30,71:31,262:32,72:33,239:34,265:35,268:36,
  242:37,281:38,250:39,1:40,4:41,9:42,
};
const EUROPE=new Set(["england","spain","italy","germany","france",
  "portugal","netherlands","scotland","belgium","turkey","austria",
  "greece","switzerland","denmark","norway","sweden"]);
const AMERICA=new Set(["brazil","brasil","uruguay","colombia","chile",
  "paraguay","ecuador","peru","mexico","usa","united states",
  "canada","bolivia","venezuela","costa rica"]);
export function editorialLeagueRank(id:number,country?:string|null):number{
 const known=ID_RANK[id];if(known!==undefined)return known;
 const normalized=(country||"").toLowerCase().trim();
 if(normalized==="argentina")return 8;
 if(EUROPE.has(normalized))return 27;
 if(AMERICA.has(normalized))return 47;
 return 100;
}
export const EDITORIAL_ORDER=ID_RANK;
