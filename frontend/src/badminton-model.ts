export type BWFEvent={id:number;name:string;start:string;end:string;country:string;country_code?:string;
  location:string;category:string;logo?:string|null;url:string;status?:string};
export type BWFTitles={name:string;country_code:string;thomas:number;uber:number;sudirman:number};
export type TitleScope="all"|"thomas"|"uber"|"sudirman";
export function priorityBWFEvents(events:BWFEvent[],today:string,scope:"upcoming"|"china"|"all"="upcoming"){
  return events.filter(event=>scope==="china"?event.country_code==="CN":scope==="upcoming"?event.end>=today:true)
    .slice().sort((a,b)=>Number(b.country_code==="CN")-Number(a.country_code==="CN")||a.start.localeCompare(b.start));
}
export function rankBWFHonours(rows:BWFTitles[],scope:TitleScope="all"){
  return rows.map(row=>({...row,titles:scope==="all"?row.thomas+row.uber+row.sudirman:row[scope]}))
    .filter(row=>row.titles>0).sort((a,b)=>b.titles-a.titles||a.name.localeCompare(b.name));
}
