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
         <span>{row.name}{type==="drivers"&&row.team&&<small>{row.team}</small>}</span>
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
           <strong>{row.name}</strong>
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
