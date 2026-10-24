import { useState } from "preact/hooks";
import { useApi } from "./api";
import { F1CountryFlag, F1TeamLogo } from "./f1-media";

type Champion = {year:number;name:string;nationality?:string|null;
  points:number|null;wins:number|null;team?:string|null};
type History = {available:boolean;through?:number;message?:string;cached_archive?:boolean;source?:string;
  drivers:Champion[];constructors:Champion[];provider?:string};
const DEMONYMS:Record<string,string>={
  "british":"Reino Unido","german":"Alemania","argentine":"Argentina",
  "australian":"Australia","austrian":"Austria","brazilian":"Brasil",
  "dutch":"Países Bajos","french":"Francia","finnish":"Finlandia",
  "italian":"Italia","spanish":"España","american":"Estados Unidos",
  "canadian":"Canadá","monegasque":"Mónaco","new zealander":"Nueva Zelanda",
  "swedish":"Suecia","belgian":"Bélgica","south african":"Sudáfrica",
  "swiss":"Suiza","mexican":"México","japanese":"Japón",
};
type TitleLeader={name:string;nationality:string|null;titles:number;years:number[]};

/** Count completed World Drivers' Championships from the existing 1950-2025
 * archive, never from live driver standings or race victories.
 * Different accents from historical providers refer to the same person.
 */
export function countF1DriverTitles(rows:Champion[]):TitleLeader[] {
 const byDriver=new Map<string,TitleLeader>();
 const seenYears=new Set<number>();
 for(const row of rows) {
  if(!row.name || !Number.isInteger(row.year) || seenYears.has(row.year)) continue;
  seenYears.add(row.year);
  const key=row.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  const existing=byDriver.get(key);
  if(existing){existing.titles++;existing.years.push(row.year);
   if(!existing.nationality && row.nationality)existing.nationality=row.nationality;
  } else byDriver.set(key,{name:row.name,nationality:row.nationality||null,
   titles:1,years:[row.year]});
 }
 return Array.from(byDriver.values()).map(x=>({...x,years:x.years.sort((a,b)=>a-b)}))
  .sort((a,b)=>b.titles-a.titles||a.name.localeCompare(b.name,"es"));
}

function F1TitleRanking({drivers,through}:{drivers:Champion[];through?:number}){
 const [showAll,setShowAll]=useState(false);
 const leaders=countF1DriverTitles(drivers);
 const multiple=leaders.filter(item=>item.titles>=2);
 const visible=showAll?leaders:multiple;
 return <section class="f1-titles-ranking" aria-label="Pilotos con más títulos mundiales de Fórmula 1">
  <div class="f1-titles-ranking-heading">
   <h3>🏆 Pilotos con más campeonatos mundiales</h3>
   <p>Ranking histórico de títulos de pilotos · 1950–{through||2025}.
    Solo temporadas finalizadas, sin contar victorias en carreras como campeonatos.</p>
  </div>
  <div class="panel f1-title-table-wrap">
   <table class="f1-title-table">
    <thead><tr><th scope="col">#</th><th scope="col">Piloto y país</th>
     <th scope="col">Títulos</th><th scope="col" class="f1-title-years-heading">Años campeón</th></tr></thead>
    <tbody>{visible.map(item=>{
     const country=DEMONYMS[item.nationality?.toLowerCase()||""]||item.nationality||"—";
     const position=leaders.findIndex(x=>x.titles===item.titles)+1;
     return <tr key={item.name}>
      <td class="f1-title-position">{position}</td>
      <th scope="row"><span class="f1-title-driver">{item.name}
       <small><F1CountryFlag name={country}/>{country}</small></span></th>
      <td class="f1-title-count">{item.titles}</td>
      <td class="f1-title-years">{item.years.join(", ")}</td>
     </tr>;
    })}</tbody>
   </table>
  </div>
  {leaders.length>multiple.length&&<button class="f1-more-champions" type="button"
   aria-expanded={showAll} onClick={()=>setShowAll(!showAll)}>
    {showAll?"Ver pilotos con dos o más títulos":`Ver todos los campeones (${leaders.length})`}
   </button>}
  <small class="updated">Fuente: archivo de campeones por temporada de Latente y resultados históricos F1.
   La bandera corresponde a la nacionalidad deportiva del piloto.</small>
 </section>;
}

export function F1Champions({compact=false}:{compact?:boolean}) {
 const [type,setType]=useState<"drivers"|"constructors">("drivers");
 const [all,setAll]=useState(false);
 const {result,loading,error,retry}=useApi<History>("/api/f1/champions",86400000);
 const data=result?.data;
 const entries=type==="drivers"?data?.drivers||[]:data?.constructors||[];
 const limit=compact?8:15;
 const visible=all?entries:entries.slice(0,limit);
 return <section id={compact?"f1-home-historicos":"f1-historicos"}
  class={compact?"f1-champions f1-champions-compact panel":"f1-champions"}>
  <div class="view-heading">
   <div><span class="eyebrow">ARCHIVO · FÓRMULA 1</span>
    <h2>🏆 Campeones históricos de F1</h2>
    <p>Campeones mundiales oficiales al finalizar cada temporada. El líder de
    la temporada actual no se presenta como campeón.</p></div>
  </div>
  {!compact&&data?.available&&<F1TitleRanking drivers={data.drivers} through={data.through}/>}
  <div class="sports-tabs" role="group" aria-label="Tipo de campeonato histórico">
   <button class={type==="drivers"?"active":""} onClick={()=>{setType("drivers");setAll(false);}}>Pilotos</button>
   <button class={type==="constructors"?"active":""} onClick={()=>{setType("constructors");setAll(false);}}>Constructores</button>
  </div>
  {loading?<p class="coverage-notice">Cargando campeones verificados…</p>:
   error?<p class="coverage-notice">No se pudo consultar el archivo.
    <button onClick={retry}>Reintentar</button></p>:
   !data?.available?<p class="coverage-notice">
      {data?.message||"No hay archivo histórico verificado disponible."}
    </p>:<>
    <p class="updated">Campeones mundiales hasta {data.through} ·
      {data.provider||"Archivo contrastado"}. Constructores desde 1958.
      {data.cached_archive&&" El archivo permanece disponible durante caídas del proveedor."}</p>
    <div class="panel table-scroll f1-champions-table"><table>
      <thead><tr><th>Año</th><th>{type==="drivers"?"Piloto campeón":"Escudería campeona"}</th>
       <th>País</th><th>Puntos</th><th>Victorias</th></tr></thead>
      <tbody>{visible.map(row=>{
       const country=DEMONYMS[row.nationality?.toLowerCase()||""]||row.nationality||"—";
       return <tr key={row.year}>
        <td class="f1-champ-year">{row.year}</td>
        <th scope="row"><span class="f1-identity">
         {type==="constructors"?<F1TeamLogo name={row.name}/>:null}
         <span><span data-no-translate>{row.name}</span>{type==="drivers"&&row.team&&<small><span data-no-translate>{row.team}</span></small>}</span>
        </span></th>
        <td><span class="f1-nationality"><F1CountryFlag name={country}/>{country}</span></td>
        <td>{row.points??"—"}</td><td>{row.wins??"—"}</td>
       </tr>;
      })}</tbody>
    </table></div>
    <div class="f1-history-mobile-rows" aria-label="Campeones mundiales para celulares">
      {visible.map(row=>{
       const country=DEMONYMS[row.nationality?.toLowerCase()||""]||row.nationality||"—";
       return <article class="f1-history-mobile-row" key={`${type}-${row.year}`}>
         <span class="f1-champ-year">{row.year}</span>
         {type==="constructors"&&<F1TeamLogo name={row.name}/>}
         <div class="f1-history-mobile-copy">
           <strong><span data-no-translate>{row.name}</span></strong>
           <small><F1CountryFlag name={country}/>{country}
             {type==="drivers"&&row.team ? ` · ${row.team}` : ""}</small>
         </div>
         <span class="f1-history-mobile-points">{row.wins!=null?`${row.wins} vict.`:"Campeón"}</span>
       </article>;
      })}
    </div>
    {entries.length>limit&&<button class="f1-more-champions" type="button"
      onClick={()=>setAll(!all)}>{all?`Mostrar los últimos ${limit}`:
      `Ver todos los campeones (${entries.length})`}</button>}
   </>}
  <p class="updated">Los logotipos actuales solo se muestran cuando existe una
   imagen verificada. Los equipos históricos pueden tener identidades de otra época. Los guiones indican estadísticas no disponibles, no cero.</p>
  <a class="official-standings-link" href="https://www.formula1.com/en/results.html"
    target="_blank" rel="noopener noreferrer">Archivo oficial de Fórmula 1 ↗</a>
 </section>;
}
