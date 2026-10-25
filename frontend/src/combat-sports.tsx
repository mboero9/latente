import {useState} from "preact/hooks";
import {useApi} from "./api";
import {SportNavLogo} from "./sport-nav-logo";
import "./combat-sports.css";

type Division={id:string;label:string};
type Fight={title:string;date:string;location?:string|null;weight?:string;status:string};
type CombatResponse={
 discipline:"mma"|"boxing";weight:string;weights:Division[];
 champion:string|null;rankings:{rank:number;name:string}[];
 rankings_source:string;rankings_as_of:string;rankings_url:string;
 upcoming:Fight[];schedule_source:string;schedule_note:string;
 statistics:{ranked_fighters:number;upcoming_events:number};stats_note:string;
};
const defaultWeights:Division[]=[
 {id:"heavyweight",label:"Peso pesado"},{id:"light-heavyweight",label:"Semipesado"},
 {id:"middleweight",label:"Mediano"},{id:"welterweight",label:"Wélter"},
 {id:"lightweight",label:"Ligero"},
];
const when=(iso:string)=>{
 // A date without a known timezone must not be displayed as an invented start time.
 if(/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
   const [y,m,d]=iso.split("-");
   return `${d}/${m}/${y} · horario a confirmar`;
 }
 const dt=new Date(iso);
 return Number.isNaN(dt.getTime())?"Fecha a confirmar":
   dt.toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",
     day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"})+" ARG";
};

/** One elevated card, switchable between combat sports and weight divisions.
 * Rankings have source/date: they are not presented as a live league table.
 */
export function CombatSportsPanel({initial="mma",compact=false}:{
 initial?:"mma"|"boxing";compact?:boolean
}){
 const [sport,setSport]=useState<"mma"|"boxing">(initial);
 const [weight,setWeight]=useState("heavyweight");
 const {result,loading,error,retry}=useApi<CombatResponse>(
  `/api/combat/overview?discipline=${sport}&weight=${weight}`,3600000);
 const data=result?.data;
 const divisions=data?.weights||defaultWeights;
 const changeSport=(next:"mma"|"boxing")=>{setSport(next);setWeight("heavyweight");};
 return <article class={"combat-card panel"+(compact?" combat-card--compact":"")}
  aria-label="MMA y Boxeo: divisiones, rankings y próximas peleas">
   <div class="combat-card-head">
     <span class="eyebrow">LATENTE · DEPORTES DE COMBATE</span>
     <h2>Rankings y próximas peleas</h2>
     <p>Seleccioná la disciplina y la categoría de peso.</p>
   </div>
   <div class="combat-disciplines" role="group" aria-label="Disciplina">
    <button class={sport==="mma"?"active":""} type="button" aria-pressed={sport==="mma"}
      onClick={()=>changeSport("mma")}><SportNavLogo slug="mma" fallback="🥋"/> MMA</button>
    <button class={sport==="boxing"?"active":""} type="button" aria-pressed={sport==="boxing"}
      onClick={()=>changeSport("boxing")}><SportNavLogo slug="boxing" fallback="🥊"/> Boxeo</button>
   </div>
   <div class="combat-weight-head">
    <label for="combat-weight">Categoría</label>
    <select id="combat-weight" value={weight} onChange={e=>setWeight(e.currentTarget.value)}>
      {divisions.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
    </select>
   </div>
   {loading&&!data&&<p class="combat-message">Cargando información verificada…</p>}
   {error&&<p role="alert" class="combat-message">No se pudo consultar la información.
     <button type="button" onClick={retry}>Reintentar</button></p>}
   {data&&<>
     <div class="combat-stats">
      <span><strong>{data.statistics.ranked_fighters}</strong> clasificados publicados</span>
      <span><strong>{data.statistics.upcoming_events}</strong> eventos próximos informados</span>
     </div>
     {data.champion&&<p class="combat-champion"><span>Campeón UFC</span>
       <strong data-no-translate>{data.champion}</strong></p>}
     <h3>Clasificación · {data.rankings_source}</h3>
     <div class="combat-ranking" role="table" aria-label={`Ranking ${sport}, ${weight}`}>
      {data.rankings.map(f=><div role="row" class="combat-rank-row" key={f.rank}>
        <strong role="cell">#{f.rank}</strong>
        <span role="cell" data-no-translate>{f.name}</span>
      </div>)}
     </div>
     <small class="combat-source">Corte: {data.rankings_as_of} · {data.rankings_source}.
       No es un ranking en tiempo real. <a href={data.rankings_url}
       target="_blank" rel="noopener noreferrer">Fuente oficial ↗</a></small>
     <h3>Próximas peleas</h3>
     {data.upcoming.length?<div class="combat-fights">
       {data.upcoming.slice(0,compact?3:6).map(f=><div class="combat-fight" key={f.title+f.date}>
         <strong data-no-translate>{f.title}</strong>
         <small>{when(f.date)}{f.location?` · ${f.location}`:""}{f.weight?` · ${f.weight}`:""}</small>
       </div>)}
     </div>:<p class="combat-message">Todavía no hay peleas próximas verificadas en esta fuente.</p>}
     <small class="combat-source">{data.schedule_note}
       {" "}<a href={data.schedule_source} target="_blank" rel="noopener noreferrer">
       Ver calendario ↗</a></small>
     <small class="combat-source">{data.stats_note}</small>
   </>}
   {compact&&<a class="combat-details-link" href={sport==="mma"?"#/sport/mma":"#/sport/boxing"}>
      Abrir sección {sport==="mma"?"MMA":"Boxeo"} ↗</a>}
 </article>;
}
