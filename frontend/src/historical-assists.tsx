import {CAREER_CUTOFF,CURRENT_STATS} from "./football-legends-data";
/** Official all-time assists are *competition-scoped*. No globally uniform
 * career assist archive exists across eras, leagues and statistical providers.
 * Sources accessed 18 Oct 2026: UEFA and Premier League official rankings.
 */
import {useState} from "preact/hooks";
import {HistoricPlayerPortrait} from "./historic-media";
import {HistoricFlag} from "./historic-flags";

type Assist={name:string;assists:number;country:string};
type RecordSet={label:string;scope:string;source:string;data:Assist[];
  period:string;official:boolean;methodology:string};
type AssistTab="world"|"national"|"champions"|"premier";
const RECORDS:Record<AssistTab,RecordSet>={
 world:{
  label:"Carrera mundial · compilación histórica",
  scope:"Más asistencias en clubes y selecciones · partidos oficiales",
  period:"Messi al "+CAREER_CUTOFF+" · resto al 15/10/2026 · jugadores con al menos 300 asistencias documentadas",
  official:false,
  methodology:"Compilación retrospectiva de partidos oficiales, con criterios cercanos a Opta. Las asistencias de épocas anteriores a su registro sistemático se reconstruyen y no existe un ranking oficial homologado por FIFA. No es exhaustivo ni una actualización en vivo.",
  source:"https://en.wikipedia.org/wiki/Assist_(association_football)#Players_with_most_assists_in_all_competitions_(all-time)",
  data:[
    {name:"Lionel Messi",assists:CURRENT_STATS.messi.assists,country:"Argentina"},
    {name:"Ferenc Puskás",assists:374,country:"Hungría"},
    {name:"Pelé",assists:366,country:"Brasil"},
    {name:"Johan Cruyff",assists:358,country:"Países Bajos"},
    {name:"Dušan Tadić",assists:327,country:"Serbia"},
    {name:"Stanley Matthews",assists:320,country:"Inglaterra"},
    {name:"Alex de Souza",assists:307,country:"Brasil"},
    {name:"Kevin De Bruyne",assists:300,country:"Bélgica"},
  ],
 },
 national:{
  label:"Selecciones · compilación histórica",
  scope:"Asistencias históricas con selecciones mayores",
  period:"Corte orientativo: octubre de 2026",
  official:false,
  methodology:"Recopilación de estadísticas de selecciones de distintas épocas. Los criterios y coberturas históricas no son totalmente uniformes. No incluye asistencias de clubes.",
  source:"https://en.wikipedia.org/wiki/Assist_(association_football)#Players_with_most_assists_in_international_football_(all-time)",
  data:[
    {name:"Lionel Messi",assists:67,country:"Argentina"},
    {name:"Neymar",assists:59,country:"Brasil"},
    {name:"Landon Donovan",assists:58,country:"Estados Unidos"},
    {name:"Ferenc Puskás",assists:53,country:"Hungría"},
    {name:"Sándor Kocsis",assists:51,country:"Hungría"},
    {name:"Kevin De Bruyne",assists:50,country:"Bélgica"},
    {name:"Akram Afif",assists:49,country:"Catar"},
    {name:"Pelé",assists:47,country:"Brasil"},
    {name:"Thomas Müller",assists:41,country:"Alemania"},
    {name:"Luis Suárez",assists:39,country:"Uruguay"},
  ],
 },
 champions:{
  label:"UEFA Champions League",scope:"Asistencias históricas · UEFA Champions League",
  period:"Estadísticas históricas de la UEFA · consultadas el 18/10/2026",
  official:true,methodology:"Estadística oficial de la UEFA para esta competición, no total de carrera.",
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
  period:"Temporadas desde 1992/93 · consultadas el 18/10/2026",
  official:true,methodology:"Ranking oficial de la Premier League a partir de 1992. No incluye otras ligas inglesas.",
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
 const [tab,setTab]=useState<AssistTab>("world");
 const board=RECORDS[tab];
 return <section class="historical-assists" id="asistencias-historicas">
   <div class="view-heading"><div><span class="eyebrow">HISTORIA · ASISTENCIAS</span>
      <h2>Máximos asistidores históricos</h2></div></div>
   <p class="coverage-notice">Ahora podés consultar <strong>toda la carrera mundial</strong>,
     las <strong>selecciones</strong>, la Champions y la Premier League.
     La historia anterior a los noventa es una reconstrucción; no hay un
     registro oficial único de asistencias para todas las épocas.</p>
   <div class="sports-tabs historical-assist-tabs" role="group" aria-label="Alcance del récord de asistencias">
     <button type="button" class={tab==="world"?"active":""}
       aria-pressed={tab==="world"} aria-label="Carrera mundial, clubes y selecciones"
       onClick={()=>setTab("world")}><span aria-hidden="true">🌍</span><span class="assist-tab-label">Carrera mundial</span></button>
     <button type="button" class={tab==="national"?"active":""}
       aria-pressed={tab==="national"} onClick={()=>setTab("national")}><span class="assist-tab-label">Selecciones</span></button>
     <button type="button" class={tab==="champions"?"active":""}
       aria-pressed={tab==="champions"} onClick={()=>setTab("champions")}><span class="assist-tab-label">Champions</span></button>
     <button type="button" class={tab==="premier"?"active":""}
       aria-pressed={tab==="premier"} onClick={()=>setTab("premier")}><span class="assist-tab-label">Premier League</span></button>
   </div>
   <h3 class="historical-assists-heading">{board.scope}</h3>
   <p class="historical-assists-period">{board.period}{tab==="world" && <a href="https://messivsronaldo17.com/assists"> · Fuente de Messi ↗</a>}</p>
   <p class="historical-assists-methodology">{board.methodology}</p>
   <div class="panel table-scroll historical-assists-desktop" role="region" tabIndex={0}
     aria-label={board.scope}>
     <table><thead><tr><th>#</th><th>Jugador</th><th>Nacionalidad</th><th>Asistencias</th></tr></thead>
     <tbody>{board.data.map((player,i)=><tr key={player.name}>
       <td class="rank">{i+1}</td>
       <th scope="row"><span class="historic-scorer-name">
         <HistoricPlayerPortrait name={player.name}/><span data-no-translate>{player.name}</span></span></th>
       <td><span class="historic-country-cell"><HistoricFlag country={player.country}/>{player.country}</span></td>
       <td class="points"><strong>{player.assists}</strong></td>
     </tr>)}</tbody></table>
   </div>
   <div class="historical-assists-mobile" aria-label={board.scope}>
     {board.data.map((player,i)=><div class="historical-assist-card" key={player.name}>
       <span class="historical-assist-rank">{i+1}</span>
       <HistoricPlayerPortrait name={player.name}/>
       <div class="historical-assist-player">
         <strong><span data-no-translate>{player.name}</span></strong>
         <small><HistoricFlag country={player.country} compact/>{player.country}</small>
       </div>
       <span class="historical-assist-value">{player.assists}<small>asist.</small></span>
     </div>)}
   </div>
   <p class="updated">Fuente: <a href={board.source} target="_blank" rel="noopener noreferrer">
     {board.label} · {board.official?"ranking oficial":"compilación orientativa, no homologada por FIFA"} ↗</a>.
     Fecha de corte indicada arriba; jugadores activos pueden sumar más asistencias.</p>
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
     <strong class="historic-scorer-name"><HistoricPlayerPortrait name={c.name}/>{c.name}</strong>
     <p>{c.desc}</p><a href={c.source} target="_blank" rel="noopener noreferrer">Verificar marca ↗</a>
   </article>)}</div>
 </section>;
}
