import { useApi } from "./api";
import { F1Portrait, F1TeamLogo } from "./f1-media";

type Driver={name:string;team:string;number:number|null;photo:string|null;colour?:string|null};
type Gallery={available:boolean;season:number;drivers:Driver[];source:string;message?:string};

/** Independent current-season gallery: no assumption that Jolpica has a
 * championship standing or that historical constructors have modern photos. */
export function F1DriverGallery({compact=false}:{compact?:boolean}){
 const {result,loading,error}=useApi<Gallery>("/api/f1/driver-media",86400000);
 const data=result?.data;
 return <section class={compact?"f1-driver-gallery f1-driver-gallery-compact":"f1-driver-gallery"}
   aria-label="Fotografías de pilotos de Fórmula 1">
   <div class="f1-gallery-heading">
     <h2>Fotos de los pilotos · {data?.season||2026}</h2>
     <small>Retratos publicados por OpenF1 / Fórmula 1</small>
   </div>
   {loading ? <p class="coverage-notice">Cargando retratos oficiales…</p>
    : error || !data?.available || !data.drivers.length
      ? <p class="coverage-notice">Las fotos no están disponibles en este momento.
        Podés consultar igualmente las clasificaciones.</p>
      : <div class="f1-gallery-grid">
       {(compact?data.drivers.slice(0,6):data.drivers).map(d=><article
         key={d.number||d.name} class="f1-gallery-driver">
         <div class="f1-gallery-picture">
           <F1Portrait name={d.name} photo={d.photo}/>
         </div>
         <div class="f1-gallery-info"><strong><span data-no-translate>{d.name}</span></strong>
           <span><F1TeamLogo name={d.team}/><span data-no-translate>{d.team}</span></span>
           <small>{d.number?"#"+d.number:"Piloto"}</small>
         </div>
       </article>)}
      </div>}
  </section>;
}
