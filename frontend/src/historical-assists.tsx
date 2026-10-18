/** Official all-time assists are *competition-scoped*. No globally uniform
 * career assist archive exists across eras, leagues and statistical providers.
 * Sources accessed 18 Oct 2026: UEFA and Premier League official rankings.
 */
import {useState} from "preact/hooks";
import {HistoricPlayerPortrait} from "./historic-media";
import {HistoricFlag} from "./historic-flags";

type Assist={name:string;assists:number;country:string};
type RecordSet={label:string;scope:string;source:string;data:Assist[]};
const RECORDS:Record<"champions"|"premier",RecordSet>={
 champions:{
  label:"UEFA Champions League",scope:"Asistencias históricas · UEFA Champions League",
  source:"https://es.uefa.com/uefachampionsleague/history/rankings/players/assists/",
  data:[
   {name:"Cristiano Ronaldo",assists:42,country:"Portugal"},
   {name:"Ángel Di María",assists:41,country:"Argentina"},
   {name:"Lionel Messi",assists:40,country:"Argentina"},
   {name:"Neymar",assists:33,country:"Brasil"},
   {name:"Vinícius Júnior",assists:32,country:"Brasil"},
   {name:"Kevin De Bruyne",assists:31,country:"Bélgica"},
   {name:"Ryan Giggs",assists:31,country:"Gales"},
   {name:"Xavi Hernández",assists:30,country:"España"},
   {name:"Thomas Müller",assists:30,country:"Alemania"},
   {name:"Karim Benzema",assists:29,country:"Francia"},
   {name:"Andrés Iniesta",assists:29,country:"España"},
  ]},
 premier:{
  label:"Premier League",scope:"Asistencias en Premier League desde 1992",
  source:"https://www.premierleague.com/en/stats/all-time",
  data:[
   {name:"Ryan Giggs",assists:162,country:"Gales"},
   {name:"Kevin De Bruyne",assists:119,country:"Bélgica"},
   {name:"Cesc Fàbregas",assists:111,country:"España"},
   {name:"Wayne Rooney",assists:103,country:"Inglaterra"},
   {name:"Frank Lampard",assists:102,country:"Inglaterra"},
   {name:"Dennis Bergkamp",assists:94,country:"Países Bajos"},
   {name:"Mohamed Salah",assists:94,country:"Egipto"},
   {name:"David Silva",assists:93,country:"España"},
   {name:"Steven Gerrard",assists:92,country:"Inglaterra"},
   {name:"James Milner",assists:90,country:"Inglaterra"},
  ]},
};
export function HistoricalAssists(){
 const [tab,setTab]=useState<"champions"|"premier">("champions");
 const board=RECORDS[tab];
 return <section class="historical-assists" id="asistencias-historicas">
   <div class="view-heading"><div><span class="eyebrow">HISTORIA · ASISTENCIAS</span>
      <h2>Máximos asistidores históricos</h2></div></div>
   <p class="coverage-notice">No existe una estadística mundial de asistencias que
     sea comparable entre todas las épocas. Por eso mostramos rankings
     <strong> oficiales por competición</strong>, sin mezclar cifras de clubes,
     selecciones ni torneos distintos. Datos consultados el 18/10/2026.</p>
   <div class="sports-tabs historical-assist-tabs" role="group" aria-label="Competición del récord de asistencias">
     <button type="button" class={tab==="champions"?"active":""}
       aria-pressed={tab==="champions"} onClick={()=>setTab("champions")}>Champions League</button>
     <button type="button" class={tab==="premier"?"active":""}
       aria-pressed={tab==="premier"} onClick={()=>setTab("premier")}>Premier League</button>
   </div>
   <h3 class="historical-assists-heading">{board.scope}</h3>
   <div class="panel table-scroll historical-assists-desktop" role="region" tabIndex={0}
     aria-label={board.scope}>
     <table><thead><tr><th>#</th><th>Jugador</th><th>Nacionalidad</th><th>Asistencias</th></tr></thead>
     <tbody>{board.data.map((player,i)=><tr key={player.name}>
       <td class="rank">{i+1}</td>
       <th scope="row"><span class="historic-scorer-name">
         <HistoricPlayerPortrait name={player.name}/>{player.name}</span></th>
       <td><span class="historic-country-cell"><HistoricFlag country={player.country}/>{player.country}</span></td>
       <td class="points"><strong>{player.assists}</strong></td>
     </tr>)}</tbody></table>
   </div>
   <div class="historical-assists-mobile" aria-label={board.scope}>
     {board.data.map((player,i)=><div class="historical-assist-card" key={player.name}>
       <span class="historical-assist-rank">{i+1}</span>
       <HistoricPlayerPortrait name={player.name}/>
       <div class="historical-assist-player">
         <strong>{player.name}</strong>
         <small><HistoricFlag country={player.country} compact/>{player.country}</small>
       </div>
       <span class="historical-assist-value">{player.assists}<small>asist.</small></span>
     </div>)}
   </div>
   <p class="updated">Fuente: <a href={board.source} target="_blank" rel="noopener noreferrer">
     {board.label} · estadísticas históricas oficiales ↗</a>.
     Los valores pueden cambiar cuando se actualizan jugadores activos.</p>
 </section>;
}
export function HistoricalRecords(){
 const cards=[
  {name:"Ryan Giggs",metric:"162 asistencias",desc:"Mayor registro histórico de asistencias en Premier League.",source:"https://www.premierleague.com/en/stats/records"},
  {name:"Lionel Messi",metric:"193 asistencias",desc:"Récord de LaLiga documentado por Guinness al 22/04/2021; no es su total de carrera.",source:"https://www.guinnessworldrecords.com/world-records/523379-most-assists-in-la-liga-by-a-football-soccer-player"},
  {name:"Petr Čech",metric:"202 arcos en cero",desc:"Máximo registro histórico de vallas invictas de arquero en Premier League.",source:"https://www.premierleague.com/en/stats/records"},
  {name:"Alan Shearer",metric:"260 goles",desc:"Máximo goleador histórico de Premier League.",source:"https://www.premierleague.com/en/stats/all-time"},
 ];
 return <section class="historical-records" id="records-historicos">
   <div class="view-heading"><div><span class="eyebrow">RÉCORDS MEMORABLES</span>
      <h2>Marcas que hicieron historia</h2></div></div>
   <div class="historical-record-grid">{cards.map(c=><article class="panel historical-record-card" key={c.name}>
     <span class="historical-record-metric">{c.metric}</span>
     <strong>{c.name}</strong>
     <p>{c.desc}</p><a href={c.source} target="_blank" rel="noopener noreferrer">Verificar marca ↗</a>
   </article>)}</div>
 </section>;
}
