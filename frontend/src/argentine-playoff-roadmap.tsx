import {useEffect,useMemo,useRef,useState} from "preact/hooks";
import {useApi} from "./api";
import type {League,Match,Standing} from "./types";
import { CLAUSURA_ROUND_OF_16, CLAUSURA_SCHEDULE } from "./clausura-2026";
import { TeamMark } from "./team-mark";
import "./clausura-playoffs.css";

type KnockoutMatch=Match & {qualified_team_id?:number;winner_id?:number};
type Round={name:string;order:number;matches:KnockoutMatch[]};
type Edition="apertura"|"clausura";
type Seed={zone:"A"|"B";rank:number};
type Pair={id:string;home:Seed;away:Seed};
type Slot={id:string;left:string;right:string;leftId?:number;rightId?:number;
  match?:KnockoutMatch;winnerId?:number;officialKickoff?:string};

const OPENING:Pair[]=[
 {id:"O1",home:{zone:"A",rank:1},away:{zone:"B",rank:8}},
 {id:"O2",home:{zone:"B",rank:1},away:{zone:"A",rank:8}},
 {id:"O3",home:{zone:"A",rank:2},away:{zone:"B",rank:7}},
 {id:"O4",home:{zone:"B",rank:2},away:{zone:"A",rank:7}},
 {id:"O5",home:{zone:"A",rank:3},away:{zone:"B",rank:6}},
 {id:"O6",home:{zone:"B",rank:3},away:{zone:"A",rank:6}},
 {id:"O7",home:{zone:"A",rank:4},away:{zone:"B",rank:5}},
 {id:"O8",home:{zone:"B",rank:4},away:{zone:"A",rank:5}},
];
const NEXT=[
 {name:"Cuartos",ids:["C1","C2","C3","C4"],pairs:[[0,7],[1,6],[2,5],[3,4]]},
 {name:"Semifinales",ids:["S1","S2"],pairs:[[0,3],[1,2]]},
 {name:"Final",ids:["F"],pairs:[[0,1]]},
] as const;
const FINISHED=new Set(["FT","AET","PEN","AWD","WO"]);
const IN_PLAY=new Set(["1H","HT","2H","ET","BT","P","LIVE","INT"]);
const ROUND_NAMES=["Octavos de final","Cuartos de final","Semifinales","Final"];
const ROUND_SHORT_NAMES=["Octavos","Cuartos","Semis","Final"];
const BRACKET_ORDER=[
 ["O1","O8","O4","O5","O2","O7","O3","O6"],
 ["C1","C4","C2","C3"],
 ["S1","S2"],["F"],
];
const argentinaTimeZone="America/Argentina/Buenos_Aires";
const kickoffDate=new Intl.DateTimeFormat("es-AR",{
 weekday:"short",day:"numeric",month:"short",timeZone:argentinaTimeZone,
});
const kickoffTime=new Intl.DateTimeFormat("es-AR",{
 hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:argentinaTimeZone,
});
const ROUTES:[string,string][]=[
 ["O1","C1"],["O8","C1"],["O2","C2"],["O7","C2"],
 ["O3","C3"],["O6","C3"],["O4","C4"],["O5","C4"],
 ["C1","S1"],["C4","S1"],["C2","S2"],["C3","S2"],
 ["S1","F"],["S2","F"],
];

function phaseZone(group:string,edition:Edition):"A"|"B"|null{
 const g=group.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 // "Group A" alone is ambiguous: API-Football reuses the same league ID.
 if(!g.includes(edition))return null;
 const match=g.match(/(?:zona|zone|group)\s*([ab])\b/)||
   g.match(/\b([ab])\s*(?:zona|zone|group)\b/);
 return match?match[1].toUpperCase() as "A"|"B":null;
}
export function confirmedPhaseSeeds(rows:Standing[],edition:Edition):Map<string,Standing>{
 const found=new Map<string,Standing>();
 for(const row of rows){
   const zone=phaseZone(row.group||"",edition);
   if(zone&&Number.isInteger(row.rank)&&row.rank>=1&&row.rank<=8)
     found.set(zone+":"+row.rank,row);
 }
 return found;
}
function winningTeam(match:KnockoutMatch):number|undefined{
 if(match.qualified_team_id)return match.qualified_team_id;
 if(!FINISHED.has(match.status)||match.home_goals==null||match.away_goals==null)return;
 if(match.home_goals!==match.away_goals)
   return match.home_goals>match.away_goals?match.home.id:match.away.id;
 const pen=match.score?.penalty;
 if(pen?.home==null||pen?.away==null||pen.home===pen.away)return;
 return pen.home>pen.away?match.home.id:match.away.id;
}
function realMatch(games:KnockoutMatch[],a?:number,b?:number):KnockoutMatch|undefined{
 if(!a||!b)return;
 return games.find(m=>(m.home.id===a&&m.away.id===b)||(m.home.id===b&&m.away.id===a));
}
function matchesFor(stages:Round[],order:number):KnockoutMatch[]{
 return stages.find(s=>s.order===order)?.matches||[];
}
function makeRoadmap(stages:Round[],standings:Standing[],edition:Edition){
 const seeds=confirmedPhaseSeeds(standings,edition);
 const teamNames=new Map<number,string>();
 for(const row of seeds.values())teamNames.set(row.team.id,row.team.name);
 function seed(s:Seed){
   const row=seeds.get(s.zone+":"+s.rank);
   return {name:row?.team.name||s.rank+"° Zona "+s.zone,id:row?.team.id};
 }
 const first:Slot[]=OPENING.map(o=>{
   const official=edition==="clausura"?CLAUSURA_ROUND_OF_16[o.id]:undefined;
   const l=official?{id:official.home[0],name:official.home[1]}:seed(o.home);
   const r=official?{id:official.away[0],name:official.away[1]}:seed(o.away);
   if(l.id)teamNames.set(l.id,l.name);
   if(r.id)teamNames.set(r.id,r.name);
   const match=realMatch(matchesFor(stages,2),l.id,r.id);
   return {id:o.id,left:l.name,right:r.name,leftId:l.id,rightId:r.id,
     match,winnerId:match?winningTeam(match):undefined,officialKickoff:official?.kickoff};
 });
 const all:Slot[][]=[first];
 for(const next of NEXT){
   const previous=all[all.length-1];
   const stageOrder=all.length+2;
   const current:Slot[]=next.ids.map((id,i)=>{
     const left=previous[next.pairs[i][0]],right=previous[next.pairs[i][1]];
     const leftId=left.winnerId,rightId=right.winnerId;
     const match=realMatch(matchesFor(stages,stageOrder),leftId,rightId);
     return {id,left:leftId?teamNames.get(leftId)||"Ganador "+left.id:"Ganador "+left.id,
       right:rightId?teamNames.get(rightId)||"Ganador "+right.id:"Ganador "+right.id,
       leftId,rightId,match,winnerId:match?winningTeam(match):undefined};
   });
   all.push(current);
 }
 const ordered=edition==="clausura"
   ?all.map((slots,index)=>BRACKET_ORDER[index].map(id=>slots.find(slot=>slot.id===id)!))
   :all;
 return {all:ordered,seedCount:seeds.size,finalWinner:all[3][0].winnerId
   ?teamNames.get(all[3][0].winnerId!):null};
}
function FixtureSlot({slot,clausura}:{slot:Slot;clausura:boolean}){
 const match=slot.match;
 const status=match?.status;
 const done=Boolean(status&&FINISHED.has(status));
 const live=Boolean(status&&IN_PLAY.has(status));
 const score=(id?:number)=>{
   if(!match||!id||!(done||live))return "";
   return (match.home.id===id?match.home_goals:match.away_goals)??"";
 };
 const shootout=done&&status==="PEN"?match?.score?.penalty:null;
 const rawKickoff=slot.officialKickoff??(status!=="TBD"?match?.kickoff:undefined);
 const kickoff=rawKickoff?new Date(rawKickoff):null;
 const scheduled=kickoff&&!Number.isNaN(kickoff.getTime())?kickoff:null;
 const label=done?"Finalizado":live?"En juego":status==="PST"?"Aplazado":
   status==="CANC"?"Cancelado":status==="SUSP"?"Suspendido":
   scheduled?"Programado":match?"Partido verificado":"Por definir";

 return <article data-bracket-slot={slot.id}
   class={"afa-slot"+(match||slot.officialKickoff?" has-confirmed":"")}>
   <div class="afa-slot-header"><strong>{slot.id}</strong><small>{label}</small></div>
   {([[slot.left,slot.leftId],[slot.right,slot.rightId]] as const).map(([name,id],index)=>
     <div key={index} class={"afa-slot-team"+(id&&id===slot.winnerId?" advancing":"")}>
       {clausura&&id&&<TeamMark name={name} sport="football" teamId={id}/>}
       <span class="afa-slot-team-name" data-no-translate={id?true:undefined}>{name}</span>
       <b>{score(id)}</b>
     </div>
   )}
   <div class="afa-slot-footer">
     {clausura&&scheduled&&<time dateTime={scheduled.toISOString()}>
       {kickoffDate.format(scheduled)} · {kickoffTime.format(scheduled)}
     </time>}
     {shootout?.home!=null&&shootout?.away!=null&&
       <span>Penales {shootout.home}–{shootout.away}</span>}
     {match&&<a href={"#/match/"+match.id}
       aria-label={`Ficha de ${slot.left} vs. ${slot.right}`}>Ficha ↗</a>}
     {!match&&!scheduled&&"Cruce pendiente de confirmación"}
   </div>
 </article>;
}
export function ArgentinePlayoffRoadmap({league,season,edition,stages}:{
 league:League;season:number;edition:Edition;stages:Round[];
}){
 const clausura=edition==="clausura";
 const [visibleRound,setVisibleRound]=useState(0);
 const {result}=useApi<Standing[]>(clausura?null:"/api/leagues/"+league.id+"/standings?season="+season,120000);
 const {all,seedCount,finalWinner}=useMemo(
   ()=>makeRoadmap(stages,result?.data||[],edition),[stages,result?.data,edition]);
 const count=stages.reduce((total,s)=>total+s.matches.length,0);
 const chart=useRef<HTMLDivElement>(null);
 const [wires,setWires]=useState<{id:string;d:string;confirmed:boolean}[]>([]);
 useEffect(()=>{
  const update=()=>{
   const root=chart.current;
   if(!root)return;
   const frame=root.getBoundingClientRect();
   const data=new Map(all.flat().map(slot=>[slot.id,slot]));
   const paths=[] as {id:string;d:string;confirmed:boolean}[];
   for(const [from,to] of ROUTES){
    const left=root.querySelector<HTMLElement>("[data-bracket-slot="+from+"]");
    const right=root.querySelector<HTMLElement>("[data-bracket-slot="+to+"]");
    if(!left||!right)continue;
    const a=left.getBoundingClientRect(),b=right.getBoundingClientRect();
    const x1=a.right-frame.left,y1=a.top+a.height/2-frame.top;
    const x2=b.left-frame.left,y2=b.top+b.height/2-frame.top;
    if(x2<=x1)continue;
    const xmid=(x1+x2)/2;
    const source=data.get(from),destination=data.get(to);
    const winnerId=source?.winnerId;
    const real=Boolean(winnerId&&destination?.match&&
      (destination.match.home.id===winnerId||destination.match.away.id===winnerId));
    paths.push({id:from+"-"+to,
      d:"M "+x1+" "+y1+" H "+xmid+" V "+y2+" H "+x2,confirmed:real});
   }
   setWires(old=>JSON.stringify(old)===JSON.stringify(paths)?old:paths);
  };
  const frame=requestAnimationFrame(update);
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(update):null;
  if(chart.current){observer?.observe(chart.current);
    chart.current.querySelectorAll(".afa-slot").forEach(el=>observer?.observe(el));}
  window.addEventListener("resize",update);
  return ()=>{cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener("resize",update);};
 },[all]);
 return <section class={`afa-roadmap${clausura?" afa-roadmap-clausura":""}`}
   aria-label={"Cuadro de playoffs del "+edition}>
   {clausura ? <div class="clausura-playoffs-heading">
     <div>
       <h2>Cuadro de playoffs</h2>
       <p>Eliminación directa · Partido único · Hora argentina</p>
     </div>
     <strong>{finalWinner?"Campeón: "+finalWinner:"16 equipos"}</strong>
   </div> : <p class="coverage-notice">
     El reglamento fija ocho cruces de octavos, cuatro de cuartos,
     dos semifinales y la final. Las posiciones por zonas no son
     clasificaciones definitivas y pueden cambiar por descensos o sanciones.
     Si la fuente no identifica expresamente {edition}, se conservan los
     números de puesto, sin adjudicar equipos.</p>}
   {!clausura && <div class="afa-roadmap-summary">
     <strong>{count} partidos eliminatorios importados</strong>
     <span>{seedCount}/16 puestos de la fase identificados</span>
     <span>{finalWinner?"Ganador de la final: "+finalWinner:"Campeón por definir"}</span>
   </div>}
   {clausura && <div class="clausura-round-picker" role="group" aria-label="Seleccionar ronda">
     {ROUND_SHORT_NAMES.map((name,index)=><button type="button" key={name}
       aria-pressed={visibleRound===index} aria-controls="clausura-playoffs-rounds"
       onClick={()=>setVisibleRound(index)}>{name}</button>)}
   </div>}
   <div class="afa-roadmap-scroll" tabIndex={0} role="region"
       aria-label="Rondas del cuadro de playoffs">
     <div class="afa-roadmap-grid" ref={chart} id={clausura?"clausura-playoffs-rounds":undefined}>
       <svg class="afa-roadmap-wires" aria-hidden="true">
         {wires.map(wire=><path key={wire.id}
           class={wire.confirmed?"confirmed":""} d={wire.d}/>)}
       </svg>
       {all.map((slots,i)=><section class="afa-roadmap-round" key={i}
         data-visible={visibleRound===i}>
         <h3>{ROUND_NAMES[i]}</h3>
         <small>{slots.length} {slots.length===1?"cruce":"cruces"}</small>
         <div class="afa-roadmap-slots">
           {slots.map(slot=><FixtureSlot key={slot.id} slot={slot} clausura={clausura}/>)}
         </div>
       </section>)}
     </div>
   </div>
   <p class="afa-roadmap-source">
     {clausura ? <><a href={CLAUSURA_SCHEDULE} target="_blank" rel="noopener noreferrer">Agenda oficial de octavos ↗</a>{" · "}</> :
       "Las llaves siguen el orden oficial: O1–O8, O2–O7, O3–O6, O4–O5; semifinales C1–C4 y C2–C3. "}
     <a href="https://www.ligaprofesional.ar/wp-content/uploads/2026/01/Reglamento-Torneos-LPF-Primera-2026-1.pdf"
       target="_blank" rel="noopener noreferrer">Reglamento LPF 2026 ↗</a>
   </p>
 </section>;
}
