import {CAREER_CUTOFF,CURRENT_STATS} from "./football-legends-data";
/** Goal involvements: explicitly scoped, frozen records with source-specific assist rules. */
import {useState} from "preact/hooks";
import {HistoricPlayerPortrait} from "./historic-media";
import {HistoricFlag} from "./historic-flags";
type Item={name:string;country:string;goals:number;assists:number;cutoff?:string};
type Tab="career"|"premier";
const WORLD:Item[]=[
 {name:"Lionel Messi",country:"Argentina",...CURRENT_STATS.messi,cutoff:CAREER_CUTOFF},
 {name:"Cristiano Ronaldo",country:"Portugal",...CURRENT_STATS.cristiano,cutoff:CAREER_CUTOFF},
 {name:"Pelé",country:"Brasil",goals:762,assists:366,cutoff:"goles IFFHS 2023 · asist. reconstruidas"},
 {name:"Ferenc Puskás",country:"Hungría",goals:724,assists:374,cutoff:"goles IFFHS 2023 · asist. reconstruidas"},
];
const PREMIER:Item[]=[
 {name:"Alan Shearer",country:"Inglaterra",goals:260,assists:64},
 {name:"Wayne Rooney",country:"Inglaterra",goals:208,assists:103},
 {name:"Frank Lampard",country:"Inglaterra",goals:177,assists:102},
 {name:"Ryan Giggs",country:"Gales",goals:109,assists:162},
 {name:"Andrew Cole",country:"Inglaterra",goals:187,assists:73},
 {name:"Thierry Henry",country:"Francia",goals:175,assists:74},
 {name:"Sergio Agüero",country:"Argentina",goals:184,assists:47},
];
const SOURCES={
 careerGoals:"https://www.iffhs.com/posts/2670",
 careerAssists:"https://en.wikipedia.org/wiki/Assist_(association_football)#Players_with_most_assists_in_all_competitions_(all-time)",
 active:"https://messivsronaldo17.com/assists",
 premier:"https://www.premierleague.com/en/stats/all-time",
 premierCombined:"https://www.myfootballfacts.com/premier-league/all-time-premier-league/all-time-top-100-premier-league-goals-and-assists/",
};
export function HistoricalGoalInvolvements(){
 const [tab,setTab]=useState<Tab>("career");
 const rows=(tab==="career"?WORLD:PREMIER).slice()
  .sort((a,b)=>(b.goals+b.assists)-(a.goals+a.assists));
 return <section class="historical-goal-involvements" id="historicos-goles-asistencias">
  <div class="view-heading"><div><span class="eyebrow">GOLES + ASISTENCIAS</span>
   <h2>Jugadores con más participaciones de gol (G+A)</h2></div></div>
  <div class="sports-tabs historical-assist-tabs" role="group" aria-label="Alcance de goles y asistencias">
   <button type="button" class={tab==="career"?"active":""} aria-pressed={tab==="career"}
    onClick={()=>setTab("career")}>Carrera mundial · selección</button>
   <button type="button" class={tab==="premier"?"active":""} aria-pressed={tab==="premier"}
    onClick={()=>setTab("premier")}>Premier League · oficial</button>
  </div>
  <p class="coverage-notice">{tab==="career"?
    "Comparativa ilustrativa de cuatro figuras documentadas, no top mundial homologado. Messi/Ronaldo: recuento de goles y asistencias al "+CAREER_CUTOFF+", con un mismo criterio de partidos. Pelé y Puskás: goles históricos IFFHS y asistencias reconstruidas de épocas sin registro sistemático; las cifras de distintas épocas no son directamente equivalentes.":
    "Suma de goles y asistencias solamente en Premier League desde 1992/93. Clasificación de referentes históricos retirados, no un ranking exhaustivo de todos los futbolistas activos."}</p>
  <div class="panel table-scroll" role="region" tabIndex={0} aria-label="Tabla de goles y asistencias">
   <table><thead><tr><th>#</th><th>Jugador</th><th>Goles</th><th>Asistencias</th>
    <th>G+A</th></tr></thead>
    <tbody>{rows.map((p,i)=><tr key={p.name}>
     <td class="rank">{i+1}</td>
     <th scope="row"><span class="historic-scorer-name"><HistoricPlayerPortrait name={p.name}/>
      <span><span data-no-translate>{p.name}</span><small class="historic-country-cell">
       <HistoricFlag country={p.country} compact/>{p.country}</small></span></span></th>
     <td>{p.goals}</td><td>{p.assists}</td>
     <td class="points"><strong>{(p.goals+p.assists).toLocaleString("es-AR")}</strong></td>
    </tr>)}</tbody>
   </table>
  </div>
  <p class="updated">{tab==="career"?<>
   Fuentes: <a href={SOURCES.active} target="_blank" rel="noopener noreferrer">comparación Messi/Ronaldo y criterios ↗</a> ·
   <a href={SOURCES.careerGoals} target="_blank" rel="noopener noreferrer">IFFHS: goleadores retirados ↗</a> ·
   <a href={SOURCES.careerAssists} target="_blank" rel="noopener noreferrer">recopilación de asistencias históricas ↗</a>.
   Son cifras congeladas; los activos pueden haber sumado G+A desde el corte.</>:<>
   Fuentes: <a href={SOURCES.premier} target="_blank" rel="noopener noreferrer">Premier League · estadísticas ↗</a> ·
   <a href={SOURCES.premierCombined} target="_blank" rel="noopener noreferrer">compilación G+A por jugador ↗</a>.
  </>}</p>
  <p class="coverage-notice"><strong>Primera División argentina desde 1931:</strong> hay registros históricos de goles,
   pero no una serie de asistencias homogénea para todo el profesionalismo. Por eso no se publica una tabla G+A de AFA con asistencias estimadas o inventadas.</p>
 </section>;
}
