import {useState} from "preact/hooks";
import {useApi} from "./api";
import {HistoricPlayerPortrait} from "./historic-media";
import {HistoricFlag} from "./historic-flags";

type Goals={name:string;country:string;goals:number};
type Scope={title:string;subtitle:string;asOf:string;source:string;
 methodology:string;rows:Goals[]};
type ScopeKey="national-men"|"national-women"|"world-cup"|"champions"|"libertadores";
const BOARDS:Record<ScopeKey,Scope>={
 "national-men":{
  title:"Goleadores de selecciones mayores · masculino",
  subtitle:"Solo goles con selecciones absolutas, no clubes",
  asOf:"UEFA 24/09/2026 · Messi actualizado por AFA",source:"https://es.uefa.com/european-qualifiers/news/026a-12975421dfa5-533eb97c2921-1000--cristiano-ronaldo-maximo-goleador-internacional-de-la-his/",
  methodology:"Tabla de UEFA con el cierre de Messi en AFA (126 goles en 207 partidos). Los jugadores activos pueden haber sumado tantos después.",
  rows:[
   {name:"Cristiano Ronaldo",country:"Portugal",goals:146},
   {name:"Lionel Messi",country:"Argentina",goals:126},
   {name:"Ali Daei",country:"Irán",goals:108},
   {name:"Sunil Chhetri",country:"India",goals:95},
   {name:"Romelu Lukaku",country:"Bélgica",goals:93},
   {name:"Mokhtar Dahari",country:"Malasia",goals:89},
   {name:"Robert Lewandowski",country:"Polonia",goals:89},
   {name:"Ali Mabkhout",country:"Emiratos Árabes Unidos",goals:85},
   {name:"Harry Kane",country:"Inglaterra",goals:85},
   {name:"Ferenc Puskás",country:"Hungría",goals:84},
  ]},
 "national-women":{
  title:"Goleadoras de selecciones mayores · femenino",
  subtitle:"Marcas históricas de selecciones femeninas absolutas",
  asOf:"Trayectorias finalizadas · archivo histórico",source:"https://inside.fifa.com/es/news/sinclair-distinguida-en-los-premios-the-best",
  methodology:"Incluye los registros históricos verificados de las tres líderes retiradas. No se presenta como un top diez actualizado.",
  rows:[
   {name:"Christine Sinclair",country:"Canadá",goals:190},
   {name:"Abby Wambach",country:"Estados Unidos",goals:184},
   {name:"Mia Hamm",country:"Estados Unidos",goals:158},
  ]},
 "world-cup":{
  title:"Goleadores históricos · Copa Mundial masculina",
  subtitle:"Solo fases finales del Mundial FIFA, no eliminatorias",
  asOf:"Después de Mundial 2026 · julio de 2026",
  source:"https://theanalyst.com/articles/most-world-cup-goals",
  methodology:"Corte de Opta tras la Copa Mundial de 2026; no se mezclan mundiales juveniles ni clasificatorias.",
  rows:[
   {name:"Kylian Mbappé",country:"Francia",goals:22},
   {name:"Lionel Messi",country:"Argentina",goals:21},
   {name:"Miroslav Klose",country:"Alemania",goals:16},
   {name:"Ronaldo Nazário",country:"Brasil",goals:15},
   {name:"Gerd Müller",country:"Alemania",goals:14},
   {name:"Harry Kane",country:"Inglaterra",goals:14},
   {name:"Just Fontaine",country:"Francia",goals:13},
   {name:"Pelé",country:"Brasil",goals:12},
  ]},
 "champions":{
  title:"Goleadores históricos · Champions League",
  subtitle:"Récords del torneo UEFA, no ligas domésticas",
  asOf:"Clasificación histórica UEFA · octubre de 2026",
  source:"https://www.uefa.com/uefachampionsleague/history/rankings/players/goals_scored/",
  methodology:"Estadísticas de la UEFA. Los totales varían entre rankings de fase principal y Copa de Europa completa; se utiliza la tabla histórica enlazada.",
  rows:[
   {name:"Cristiano Ronaldo",country:"Portugal",goals:141},
   {name:"Lionel Messi",country:"Argentina",goals:129},
   {name:"Robert Lewandowski",country:"Polonia",goals:109},
   {name:"Karim Benzema",country:"Francia",goals:90},
   {name:"Raúl González",country:"España",goals:71},
   {name:"Kylian Mbappé",country:"Francia",goals:71},
  ]},
 "libertadores":{
  title:"Goleadores históricos · Copa Libertadores",
  subtitle:"Goles en CONMEBOL Libertadores, no Sudamericana",
  asOf:"Publicación CONMEBOL de septiembre de 2026",
  source:"https://gol.conmebol.com/libertadores/es/news/los-maximos-goleadores-de-la-historia-de-la-conmebol-libertadores",
  methodology:"Ranking publicado por CONMEBOL. Los empates se muestran con igual cantidad de goles.",
  rows:[
   {name:"Alberto Spencer",country:"Ecuador",goals:54},
   {name:"Fernando Morena",country:"Uruguay",goals:37},
   {name:"Pedro Rocha",country:"Uruguay",goals:37},
   {name:"Gabriel Barbosa",country:"Brasil",goals:31},
   {name:"Miguel Borja",country:"Colombia",goals:31},
   {name:"Daniel Onega",country:"Argentina",goals:31},
   {name:"Lucas Pratto",country:"Argentina",goals:30},
  ]},
};
const TABS:{id:ScopeKey;label:string}[]=[
{id:"national-men",label:"Selecciones ♂"},
{id:"national-women",label:"Selecciones ♀"},
{id:"world-cup",label:"Mundiales"},
{id:"champions",label:"Champions"},
{id:"libertadores",label:"Libertadores"},
];
export function InternationalHistoricGoals(){
 const [tab,setTab]=useState<ScopeKey>("national-men");
 const data=BOARDS[tab];
 return <section class="historical-international" id="selecciones-goleadores">
  <div class="view-heading"><div><span class="eyebrow">GOLES · SELECCIONES Y COPAS</span>
   <h2>Máximos goleadores internacionales</h2></div></div>
  <nav class="historic-international-tabs" aria-label="Elegir competición o selecciones">
   {TABS.map(item=><button key={item.id} type="button"
     aria-pressed={tab===item.id} class={tab===item.id?"active":""}
     onClick={()=>setTab(item.id)}>{item.label}</button>)}
  </nav>
  <div class="historic-national-intro"><h3>{data.title}</h3>
   <p>{data.subtitle}</p><small>{data.asOf}</small></div>
  <div class="historic-national-board panel">
   <div class="historic-national-list">{data.rows.map((r,i)=>
    <div class="historic-national-item" key={r.name}>
     <span class="historic-national-rank">{i+1}</span>
     <HistoricPlayerPortrait name={r.name}/>
     <div class="historic-goals-person"><strong><span data-no-translate>{r.name}</span></strong>
       <small><HistoricFlag country={r.country} compact/>{r.country}</small></div>
     <span class="historic-national-number">{r.goals}<small>goles</small></span>
    </div>)}
   </div>
  </div>
  <p class="coverage-notice">{data.methodology}</p>
  {tab==="national-men" && <a class="historic-official-link" href="https://www.afa.com.ar/es/posts/messi-207-partidos-126-goles-y-una-historia-para-siempre-con-la-seleccion">AFA · Messi ↗</a>}
  <a class="historic-official-link" href={data.source} target="_blank"
    rel="noopener noreferrer">Consultar registro y fecha de la fuente ↗</a>
 </section>;
}
type Available={id:number;name:string;country:string;seasons:number;players_seen:number};
type Loaded={league_id:number;league:string;country:string;seasons:number[];
 rows:{player:string;goals:number;seasons_recorded:number}[];
 partial:boolean;methodology:string;source:string};
export function ImportedLeagueScorers(){
 const {result:catalog,loading,error}=useApi<Available[]>("/api/history/scorer-leagues",3600000);
 const [chosen,setChosen]=useState(0);
 const available=(catalog?.data||[]).slice().sort((a,b)=>a.country.localeCompare(b.country,"es")||
   a.name.localeCompare(b.name,"es"));
 const leagueId=chosen||available[0]?.id||0;
 const {result:stats,loading:fetching}=useApi<Loaded>(
   leagueId?`/api/history/scorer-leagues/${leagueId}`:null,3600000);
 const rows=stats?.data?.rows||[];
 return <section class="historical-international" id="ligas-goleadores-disponibles">
   <div class="view-heading"><div><span class="eyebrow">ARCHIVO DE LATENTE</span>
    <h2>Goleadores de otras ligas disponibles</h2></div></div>
   <p class="coverage-notice"><strong>Historial parcial del proveedor.</strong>
     Acá podés elegir cualquier liga con temporadas importadas. El total suma
     únicamente los años indicados: no es un récord histórico absoluto cuando
     faltan temporadas. Los récords completos de Argentina, Inglaterra, España,
     Italia, Francia y Brasil están en la sección anterior.</p>
   {loading?<p>Cargando ligas con goleadores…</p>:
    error?<p class="coverage-notice">No fue posible consultar las ligas importadas.</p>:
    available.length===0?<p class="coverage-notice">Todavía no hay
      temporadas de goleadores importadas.</p>:
    <label class="historic-league-picker">Elegí una liga
      <select value={leagueId} onChange={e=>setChosen(Number(e.currentTarget.value))}>
       {available.map(l=><option value={l.id} key={l.id}>
        {l.country} · {l.name} ({l.seasons} temporadas)</option>)}
      </select>
    </label>}
   {fetching&&leagueId>0?<p>Cargando registros de esta liga…</p>:
     rows.length>0&&<div class="historic-national-board panel">
       <h3>{stats?.data?.league} · años cargados: {stats?.data?.seasons.join(", ")}</h3>
       <div class="historic-national-list">
        {rows.map((r,i)=><div class="historic-national-item" key={r.player+"-"+i}>
          <span class="historic-national-rank">{i+1}</span>
          <HistoricPlayerPortrait name={r.player}/>
          <strong>{r.player}</strong>
          <span class="historic-national-number">{r.goals}<small>parcial</small></span>
        </div>)}
       </div>
       <p class="updated">{stats?.data?.methodology}</p>
     </div>}
 </section>;
}
