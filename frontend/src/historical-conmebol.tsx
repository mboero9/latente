/** Verified editions plus settled single-match finals from persisted ingest. */
import {useState} from "preact/hooks";
import {conmebolArchive,useCupTitles} from "./cup-title-sync";
import {HistoricClubCrest,HistoricPlayerPortrait} from "./historic-media";

type CupKey="libertadores"|"sudamericana"|"recopa";
type Winner={name:string;count:number;country:string;years?:string};
type Scorer={name:string;goals:number};
type Cup={name:string;scope:string;cutoff:string;winners:Winner[];scorers?:Scorer[];
  titlesSource:string;goalsSource?:string;note:string;lastWinner:string};
const CUPS:Record<CupKey,Cup>={
 libertadores:{
  name:"CONMEBOL Libertadores",scope:"Copa Libertadores, desde 1960. Solo campeonatos ganados en esta competencia.",
  cutoff:"Ediciones finalizadas hasta 2026",lastWinner:"Palmeiras · 2026",
  titlesSource:"https://www.afa.com.ar/es/posts/estudiantes-cayo-1-0-ante-palmeiras-en-la-final",
  goalsSource:"https://gol.conmebol.com/libertadores/es/news/los-maximos-goleadores-de-la-historia-de-la-conmebol-libertadores",
  winners:[], // Derived from the complete edition ledger.
  scorers:[
   {name:"Alberto Spencer",goals:54},{name:"Fernando Morena",goals:37},
   {name:"Pedro Rocha",goals:37},{name:"Daniel Onega",goals:31},
   {name:"Gabriel Barbosa",goals:31},{name:"Miguel Borja",goals:31},
   {name:"Julio César Morales",goals:30},{name:"Lucas Pratto",goals:30},
   {name:"Luizão",goals:29},{name:"Juan Carlos Sarnari",goals:29},
  ],
  note:"Goleadores con corte CONMEBOL septiembre de 2026; el palmarés incluye ediciones finalizadas y verificadas.",
 },
 sudamericana:{
  name:"CONMEBOL Sudamericana",scope:"Copa Sudamericana desde 2002. No incluye la antigua Copa CONMEBOL ni la Recopa.",
  cutoff:"Palmarés hasta 2026 · goleadores al 30/09/2026",lastWinner:"Boca Juniors · 2026",
  titlesSource:"https://www.afa.com.ar/es/posts/boca-se-corono-campeon-de-la-conmebol-sudamericana",
  goalsSource:"https://gol.conmebol.com/sudamericana/es/news/los-maximos-goleadores-de-la-historia-de-la-conmebol-sudamericana",
  winners:[], // Derived from the complete edition ledger.
  scorers:[
   {name:"Hernán Barcos",goals:20},{name:"Gonzalo Mastriani",goals:19},
   {name:"Rodrigo López",goals:16},{name:"Miler Bolaños",goals:16},
   {name:"Bernardo Cuesta",goals:15},{name:"Miguel Borja",goals:15},
   {name:"Nicolás Fernández",goals:15},{name:"Rafael Moura",goals:14},
   {name:"Adrián Martínez",goals:14},{name:"Luciano",goals:14},
   {name:"Silvio Romero",goals:14},{name:"José Sand",goals:14},
  ],
  note:"Los jugadores activos pueden sumar goles luego del corte. Los clubes empatados comparten cantidad de títulos.",
 },
 recopa:{
  name:"Recopa Sudamericana",scope:"Supercopa entre campeones continentales. No debe sumarse como Libertadores ni Sudamericana.",
  cutoff:"Ediciones finalizadas hasta 2026",lastWinner:"Lanús · 2026",
  titlesSource:"https://www.afa.com.ar/7/posts/historial-de-la-recopa-sudamericana-que-conquisto-el-club-atletico-lanus-de-argentina",
  winners:[
   {name:"Boca Juniors",country:"Argentina",count:4},
   {name:"River Plate",country:"Argentina",count:3},
   {name:"Grêmio",country:"Brasil",count:2},
   {name:"Internacional",country:"Brasil",count:2},
   {name:"LDU Quito",country:"Ecuador",count:2},
   {name:"Olimpia",country:"Paraguay",count:2},
   {name:"São Paulo",country:"Brasil",count:2},
   {name:"Racing Club",country:"Argentina",count:1,years:"2025"},
   {name:"Lanús",country:"Argentina",count:1,years:"2026"},
  ],
  note:"La Recopa no cuenta con un ranking de goleadores de carrera homogéneo verificado en este archivo; no se inventan cifras.",
 }
};
const TABS:{id:CupKey;label:string}[]=[
 {id:"libertadores",label:"Libertadores"},{id:"sudamericana",label:"Sudamericana"},
 {id:"recopa",label:"Recopa"},
];
export function HistoricalConmebolCups(){
 const [selected,setSelected]=useState<CupKey>("libertadores");
 const cupId=selected==="libertadores"?13:selected==="sudamericana"?11:0;
 const synced=useCupTitles(cupId);
 const history=cupId===13||cupId===11?conmebolArchive(cupId,synced.result?.data):null;
 const info=history?{...CUPS[selected],winners:history.winners,cutoff:`Ediciones verificadas hasta ${history.through}`,lastWinner:history.lastWinner}:CUPS[selected];
 return <section class="historical-conmebol-cups" id="copas-conmebol">
  <div class="view-heading"><div><span class="eyebrow">ARCHIVO DE COPAS · SUDAMÉRICA</span>
   <h2>Palmarés y récords de copas internacionales</h2></div></div>
  <nav class="historic-international-tabs" aria-label="Elegir copa internacional">
   {TABS.map(t=><button type="button" key={t.id} aria-pressed={selected===t.id}
     class={selected===t.id?"active":""} onClick={()=>setSelected(t.id)}>{t.label}</button>)}
  </nav>
  <div class="historic-national-intro"><h3>{info.name}</h3><p>{info.scope}</p>
   <small>{info.cutoff}</small>
   <span class="historic-last-champ">Último campeón: {info.lastWinner}</span></div>
  <div class="historic-national-cols">
   <div class="historic-national-board panel">
    <h3>🏆 Clubes con más títulos</h3>
    <div class="historic-national-list">{info.winners.map((club,i)=>
     <div class="historic-national-item" key={club.name}>
      <span class="historic-national-rank">{i+1}</span>
      <HistoricClubCrest name={club.name}/>
      <div class="historic-goals-person"><strong><span data-no-translate>{club.name}</span></strong>
       <small>{club.country}{club.years?" · "+club.years:""}</small></div>
      <span class="historic-national-number">{club.count}<small>copas</small></span>
     </div>)}</div>
    <a href={info.titlesSource} target="_blank" rel="noopener noreferrer">Fuente de campeones ↗</a>
    {history&&<a href={history.archiveSource} target="_blank" rel="noopener noreferrer">Ediciones históricas ↗</a>}
    {history?.lastSource&&<p class="updated">Edición incorporada desde API-Sports · final confirmada en el registro de partidos.</p>}
    {history&&synced.error&&<p class="coverage-notice">No se pudo verificar una edición posterior; se conserva el archivo contrastado.</p>}
    {history?.unresolved&&<p class="coverage-notice">Nueva final registrada: {history.unresolved.winner} · {history.unresolved.season}. Pendiente reconciliar identidad antes de sumar títulos.</p>}
   </div>
   {info.scorers&&<div class="historic-national-board panel">
    <h3>⚽ Goleadores históricos</h3>
    <div class="historic-national-list">{info.scorers.map((p,i)=>
     <div class="historic-national-item" key={p.name}>
      <span class="historic-national-rank">{i+1}</span>
      <HistoricPlayerPortrait name={p.name}/>
      <strong><span data-no-translate>{p.name}</span></strong>
      <span class="historic-national-number">{p.goals}<small>goles</small></span>
     </div>)}</div>
    {info.goalsSource&&<a href={info.goalsSource} target="_blank" rel="noopener noreferrer">Fuente de goleadores ↗</a>}
   </div>}
  </div>
  <p class="coverage-notice">{info.note} Se cuentan solo títulos de la competencia seleccionada.</p>
 </section>;
}
