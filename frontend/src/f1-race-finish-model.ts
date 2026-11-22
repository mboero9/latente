export type FinishRow = {
  position:number;driver:string;team:string;time?:string|null;
  points?:number|null;laps?:number|null;photo?:string|null;
};
export type RaceFinish = {
  name:string;date:string;circuit:string;results:FinishRow[];
  provisional?:boolean;source?:string;timingSource?:string;
};

// Finish order cross-checked against ESPN event 600057449 and Motorsport.
// Gaps cross-checked against ESPN competitor statistics at 05:35:26 UTC.
// The winner's total is deliberately absent until it is published.
export const LAS_VEGAS_FINISH:RaceFinish = {
  name:"Gran Premio de Las Vegas",date:"2026-11-22",circuit:"Las Vegas Strip Circuit",
  provisional:true,
  source:"https://www.espn.com/f1/results/_/id/600057449",
  timingSource:"https://www.espn.com/f1/results/_/id/600057449",
  results:[
    {position:1,driver:"Max Verstappen",team:"Red Bull Racing",time:null,points:25,laps:50},
    {position:2,driver:"Lando Norris",team:"McLaren",time:"+0.639",points:18,laps:50},
    {position:3,driver:"Oscar Piastri",team:"McLaren",time:"+1.529",points:15,laps:50},
    {position:4,driver:"Kimi Antonelli",team:"Mercedes",time:"+2.574",points:12,laps:50},
    {position:5,driver:"Pierre Gasly",team:"Alpine",time:"+2.927",points:10,laps:50},
    {position:6,driver:"Franco Colapinto",team:"Alpine",time:"+7.955",points:8,laps:50},
    {position:7,driver:"Lewis Hamilton",team:"Ferrari",time:"+12.795",points:6,laps:50},
    {position:8,driver:"Carlos Sainz",team:"Williams",time:"+12.938",points:4,laps:50},
    {position:9,driver:"George Russell",team:"Mercedes",time:"+13.192",points:2,laps:50},
    {position:10,driver:"Charles Leclerc",team:"Ferrari",time:"+17.554",points:1,laps:50},
  ],
};

const isVegas=(name:string)=>/las vegas/i.test(name);
const timing=(value?:string|null)=>Boolean(value?.trim() && !/^[—–-]$/.test(value.trim()));
export function selectRaceFinish(season:number, reference?:RaceFinish|null):RaceFinish|null {
  const valid=reference && Number.isFinite(Date.parse(reference.date)) &&
    Number(reference.date.slice(0,4))===season &&
    [1,2,3].every(position=>reference.results?.some(row=>row.position===position && row.driver?.trim()));
  if(season!==2026) return valid?reference!:null;
  // Older championship caches must not replace the newly finished GP.
  if(!valid || (!isVegas(reference!.name) && reference!.date<LAS_VEGAS_FINISH.date)) return LAS_VEGAS_FINISH;
  if(!isVegas(reference!.name)) return reference!;
  const results=reference!.results.map(row=>{
    const saved=LAS_VEGAS_FINISH.results.find(r=>r.driver===row.driver && r.position===row.position);
    // Retain a published gap while a partially refreshed API lacks timing.
    return {...saved,...row,time:timing(row.time)?row.time:saved?.time};
  });
  return {...LAS_VEGAS_FINISH,...reference,results,
    provisional:reference!.provisional ?? !results.every(row=>timing(row.time))};
}

export function resultTime(row:FinishRow) {
  if(!timing(row.time)) return row.position===1?"Ganador":"Tiempo pendiente";
  return /^\+\d/.test(row.time!)?row.time+" s":row.time!;
}
