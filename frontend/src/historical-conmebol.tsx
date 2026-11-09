/** CONMEBOL cup archives. Frozen snapshots; never combine competitions or live API subsets. */
import {useState} from "preact/hooks";
import {HistoricClubCrest,HistoricPlayerPortrait} from "./historic-media";

type CupKey="libertadores"|"sudamericana"|"recopa";
type Winner={name:string;count:number;country:string;years?:string};
type Scorer={name:string;goals:number};
type Cup={name:string;scope:string;cutoff:string;winners:Winner[];scorers?:Scorer[];
  titlesSource:string;goalsSource?:string;note:string;lastWinner:string};
const CUPS:Record<CupKey,Cup>={
 libertadores:{
  name:"CONMEBOL Libertadores",scope:"Copa Libertadores, desde 1960. Solo campeonatos ganados en esta competencia.",
  cutoff:"Ediciones finalizadas hasta 2025",lastWinner:"Flamengo · 2025",
  titlesSource:"https://www.fifa.com/es/tournaments/mens/intercontinentalcup/2026/articles/estudiantes-palmeiras-copa-libertadores-resumen-semifinales",
  goalsSource:"https://gol.conmebol.com/libertadores/es/news/los-maximos-goleadores-de-la-historia-de-la-conmebol-libertadores",
  winners:[
   {name:"Independiente",country:"Argentina",count:7,years:"1964, 1965, 1972, 1973, 1974, 1975, 1984"},
   {name:"Boca Juniors",country:"Argentina",count:6,years:"1977, 1978, 2000, 2001, 2003, 2007"},
   {name:"Peñarol",country:"Uruguay",count:5,years:"1960, 1961, 1966, 1982, 1987"},
   {name:"River Plate",country:"Argentina",count:4,years:"1986, 1996, 2015, 2018"},
   {name:"Estudiantes de La Plata",country:"Argentina",count:4,years:"1968, 1969, 1970, 2009"},
   {name:"Flamengo",country:"Brasil",count:4,years:"1981, 2019, 2022, 2025"},
   {name:"Nacional",country:"Uruguay",count:3},
   {name:"Olimpia",country:"Paraguay",count:3},
   {name:"Palmeiras",country:"Brasil",count:3},
   {name:"Santos",country:"Brasil",count:3},
   {name:"São Paulo",country:"Brasil",count:3},
   {name:"Grêmio",country:"Brasil",count:3},
  ],
  scorers:[
   {name:"Alberto Spencer",goals:54},{name:"Fernando Morena",goals:37},
   {name:"Pedro Rocha",goals:37},{name:"Daniel Onega",goals:31},
   {name:"Gabriel Barbosa",goals:31},{name:"Miguel Borja",goals:31},
   {name:"Julio César Morales",goals:30},{name:"Lucas Pratto",goals:30},
   {name:"Luizão",goals:29},{name:"Juan Carlos Sarnari",goals:29},
  ],
  note:"Goleadores con corte CONMEBOL septiembre de 2026; el palmarés excluye la edición 2026 todavía no cerrada.",
 },
 sudamericana:{
  name:"CONMEBOL Sudamericana",scope:"Copa Sudamericana desde 2002. No incluye la antigua Copa CONMEBOL ni la Recopa.",
  cutoff:"Palmarés hasta 2025 · goleadores al 30/09/2026",lastWinner:"Lanús · 2025",
  titlesSource:"https://sagfutbol.com/campeones/conmebol/copas-internacionales/activas/copa-sudamericana",
  goalsSource:"https://gol.conmebol.com/sudamericana/es/news/los-maximos-goleadores-de-la-historia-de-la-conmebol-sudamericana",
  winners:[
   {name:"Lanús",country:"Argentina",count:2,years:"2013, 2025"},
   {name:"Boca Juniors",country:"Argentina",count:2,years:"2004, 2005"},
   {name:"Independiente",country:"Argentina",count:2,years:"2010, 2017"},
   {name:"LDU Quito",country:"Ecuador",count:2,years:"2009, 2023"},
   {name:"Athletico Paranaense",country:"Brasil",count:2,years:"2018, 2021"},
   {name:"Independiente del Valle",country:"Ecuador",count:2,years:"2019, 2022"},
   {name:"River Plate",country:"Argentina",count:1,years:"2014"},
   {name:"Racing Club",country:"Argentina",count:1,years:"2024"},
   {name:"Defensa y Justicia",country:"Argentina",count:1,years:"2020"},
   {name:"San Lorenzo",country:"Argentina",count:1,years:"2002"},
   {name:"Arsenal de Sarandí",country:"Argentina",count:1,years:"2007"},
  ],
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
 const info=CUPS[selected];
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
