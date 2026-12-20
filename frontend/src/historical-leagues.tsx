/** Historical national league records with explicitly different starting eras.
 * Dated per competition; data is not scraped or recomputed on visitors.
 * Always cite source/cutoff and distinguish league scoring from career totals.
 */
import {useState} from "preact/hooks";
import {HistoricClubCrest,HistoricPlayerPortrait} from "./historic-media";
import {HistoricFlag} from "./historic-flags";
type Club={name:string;count:number};
type Scorer={name:string;goals:number};
type Country="argentina"|"england"|"spain"|"italy"|"france"|"brazil";
type Archive={
 country:string; flag:string; competition:string;scope:string;cutoff:string;
 clubs:Club[];scorers:Scorer[];titlesSource:string;goalsSource:string;
 note:string;recent:{edition:string;winner:string}[];
};
const ARCHIVES:Record<Country,Archive>={
 argentina:{
  country:"Argentina",flag:"🇦🇷",competition:"Primera División · fútbol profesional",
  scope:"Campeonatos de liga desde 1931 (sin amateurismo ni copas nacionales)",
  cutoff:"Títulos al 20/12/2026 · goleadores al 18/10/2026",
  clubs:[{name:"River Plate",count:38},{name:"Boca Juniors",count:30},
    {name:"Independiente",count:14},{name:"San Lorenzo",count:12},
    {name:"Vélez Sarsfield",count:11},{name:"Racing Club",count:9},
    {name:"Estudiantes de La Plata",count:6},{name:"Newell's Old Boys",count:6}],
  scorers:[{name:"Ángel Labruna",goals:295},{name:"Arsenio Erico",goals:293},
    {name:"Herminio Masantonio",goals:256},
    {name:"Manuel Pelegrina",goals:231},{name:"Martín Palermo",goals:227},
    {name:"José Sanfilippo",goals:226},{name:"Bernabé Ferreyra",goals:220},
    {name:"Ricardo Infante",goals:217},{name:"Oscar Más",goals:215},
    {name:"Carlos Bianchi",goals:206}],
  titlesSource:"https://www.afa.com.ar/5847/pages/campeones-de-primera-division",
  goalsSource:"https://cihf.com.ar/maximos-goleadores-del-futbol-argentino-erico-o-labruna/",
  note:"Goles de la era profesional según revisión CIHF, con alcance de Primera División profesional (desde 1931), sin amateurismo ni copas. CIHF revisó los goles de Labruna (295) y Erico (293); los demás son recopilaciones históricas sujetas a variaciones entre fuentes. No existe un recuento histórico homogéneo de asistencias AFA; no se calculan G+A retroactivos.",
  recent:[{edition:"Clausura 2026",winner:"River Plate"},{edition:"Liga anual 2026",winner:"Boca Juniors"},{edition:"Apertura 2026",winner:"Belgrano (Córdoba)"},{edition:"Clausura 2025",winner:"Estudiantes de La Plata"},{edition:"Apertura 2025",winner:"Platense"}],
 },
 england:{
  country:"Inglaterra",flag:"🏴",competition:"Premier League",
  scope:"Títulos y goles desde la creación de Premier League (1992/93), no toda la First Division histórica",
  cutoff:"Temporada 2025/26 completada",
  clubs:[{name:"Manchester United",count:13},{name:"Manchester City",count:8},
    {name:"Chelsea",count:5},{name:"Arsenal",count:4},
    {name:"Liverpool",count:2}],
  scorers:[{name:"Alan Shearer",goals:260},{name:"Harry Kane",goals:213},
    {name:"Wayne Rooney",goals:208},{name:"Mohamed Salah",goals:193},
    {name:"Andrew Cole",goals:187}],
  titlesSource:"https://www.premierleague.com/en/news/4288492",
  goalsSource:"https://www.premierleague.com/en/stats/all-time",
  note:"La Premier League empezó en 1992; el palmarés previo de la máxima división inglesa no forma parte de este ranking. Cifras de goles del archivo PL 2025/26.",
  recent:[{edition:"2025/26",winner:"Arsenal"},{edition:"2024/25",winner:"Liverpool"},{edition:"2023/24",winner:"Manchester City"}],
 },
 spain:{
  country:"España",flag:"🇪🇸",competition:"Primera División · LaLiga",
  scope:"Títulos y goles de LaLiga desde 1929",
  cutoff:"Temporada 2025/26 completada",
  clubs:[{name:"Real Madrid",count:36},{name:"Barcelona",count:29},
    {name:"Atlético de Madrid",count:11},{name:"Athletic Club",count:8},
    {name:"Valencia",count:6}],
  scorers:[{name:"Lionel Messi",goals:474},{name:"Cristiano Ronaldo",goals:311},
    {name:"Telmo Zarra",goals:251},{name:"Karim Benzema",goals:238},
    {name:"Hugo Sánchez",goals:234}],
  titlesSource:"https://as.com/futbol/primera/palmares-de-laliga-campeon-ano-a-ano-cuantas-tienen-real-madrid-y-barca-y-quien-ha-ganado-mas-en-espana-f202605-n/",
  goalsSource:"https://www.laliga.com/en-GB/laliga-easports/historical",
  note:"474 son los goles de Messi exclusivamente en LaLiga, no sus goles oficiales de carrera (que se consultan en el ranking mundial).",
  recent:[{edition:"2025/26",winner:"Barcelona"},{edition:"2024/25",winner:"Barcelona"},{edition:"2023/24",winner:"Real Madrid"}],
 },
 italy:{
  country:"Italia",flag:"🇮🇹",competition:"Primera División italiana · Scudetti",
  scope:"Títulos de máxima división desde 1898; goles de Serie A a partido único desde 1929/30",
  cutoff:"Temporada 2025/26 completada",
  clubs:[{name:"Juventus",count:36},{name:"Inter",count:21},
    {name:"Milan",count:19},{name:"Genoa",count:9},
    {name:"Bologna",count:7}],
  scorers:[{name:"Silvio Piola",goals:274},{name:"Francesco Totti",goals:250},
    {name:"Gunnar Nordahl",goals:225},{name:"Giuseppe Meazza",goals:216},
    {name:"José Altafini",goals:216}],
  titlesSource:"https://www.inter.it/en/club/palmares/serie-a",
  goalsSource:"https://img.legaseriea.it/vimages/658467ee/Insights%20Giornata%2017%20Serie%20A%20TIM%202023-24%20%281%29.pdf",
  note:"Los títulos abarcan el campeonato italiano de primera desde 1898; la tabla de goleadores utiliza la era Serie A de grupo único. No son el mismo período.",
  recent:[{edition:"2025/26",winner:"Inter"},{edition:"2024/25",winner:"Napoli"},{edition:"2023/24",winner:"Inter"}],
 },
 france:{
  country:"Francia",flag:"🇫🇷",competition:"Ligue 1 · Primera División",
  scope:"Palmarés desde 1932/33; goles en Primera División francesa",
  cutoff:"Temporada 2025/26 completada",
  clubs:[{name:"Paris Saint-Germain",count:14},
    {name:"Saint-Étienne",count:10},
    {name:"Marseille",count:9},{name:"Monaco",count:8},
    {name:"Nantes",count:8}],
  scorers:[{name:"Delio Onnis",goals:299},{name:"Bernard Lacombe",goals:255},
    {name:"Hervé Revelli",goals:216},{name:"Roger Courtois",goals:210},
    {name:"Thadée Cisowski",goals:206}],
  titlesSource:"https://ligue1.com/fr/articles/l1_article_289-",
  goalsSource:"https://ligue1.com/en/articles/l1_article_2588-",
  note:"Ligue 1 reconoce el 14.º título del PSG en 2025/26. Los goles corresponden a la liga nacional, no a copas ni partidos internacionales.",
  recent:[{edition:"2025/26",winner:"Paris Saint-Germain"},{edition:"2024/25",winner:"Paris Saint-Germain"},{edition:"2023/24",winner:"Paris Saint-Germain"}],
 },
 brazil:{
  country:"Brasil",flag:"🇧🇷",competition:"Campeonato Brasileiro · Série A",
  scope:"Títulos brasileños reconocidos, incluidos formatos pre-1971; goleadores según recuento histórico de CBF",
  cutoff:"Títulos al 20/12/2026 · goleadores a agosto de 2026",
  clubs:[{name:"Palmeiras",count:12},{name:"Flamengo",count:10},
    {name:"Santos",count:8},{name:"Corinthians",count:7},
    {name:"São Paulo",count:6}],
  scorers:[{name:"Roberto Dinamite",goals:190},{name:"Fred",goals:158},
    {name:"Romário",goals:154},{name:"Edmundo",goals:153},
    {name:"Zico",goals:135}],
  titlesSource:"https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro/campeonato-brasileiro-serie-a/flamengo-levanta-a-taca-do-brasileirao-2026-diante-de-705-mil-pessoas-no-maracana",
  goalsSource:"https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro-serie-a/a/gabigol-sobe-para-a-8-posicao-na-artilharia-historia-do-brasileirao",
  note:"CBF incluye el historial unificado del Brasileirão; las cifras pueden diferir de la era de puntos corridos desde 2003.",
  recent:[{edition:"2026",winner:"Flamengo"},{edition:"2025",winner:"Flamengo"},{edition:"2024",winner:"Botafogo"},{edition:"2023",winner:"Palmeiras"}],
 }
};
const OPTIONS:{key:Country;name:string;flag:string}[]=[
 {key:"argentina",name:"Argentina",flag:"🇦🇷"},
 {key:"england",name:"Inglaterra",flag:"🏴"},
 {key:"spain",name:"España",flag:"🇪🇸"},
 {key:"italy",name:"Italia",flag:"🇮🇹"},
 {key:"france",name:"Francia",flag:"🇫🇷"},
 {key:"brazil",name:"Brasil",flag:"🇧🇷"},
];
export function HistoricalLeagueArchive(){
 const [country,setCountry]=useState<Country>("argentina");
 const info=ARCHIVES[country];
 return <section class="historic-national-leagues" id="historicos-ligas"
   aria-label="Títulos y goleadores históricos por país">
   <div class="view-heading"><div><span class="eyebrow">HISTÓRICO · GRANDES TORNEOS</span>
     <h2>Campeones y goleadores de las grandes ligas</h2></div></div>
   <nav class="historic-national-tabs" aria-label="Elegir país">
     {OPTIONS.map(x=><button type="button" key={x.key}
       aria-pressed={country===x.key} class={country===x.key?"active":""}
       onClick={()=>setCountry(x.key)}><HistoricFlag country={x.name} compact/> {x.name}</button>)}
   </nav>
   <div class="historic-national-intro">
     <h3><HistoricFlag country={info.country} compact/>{info.competition}</h3>
     <p>{info.scope}</p>
     <small>Actualización: {info.cutoff}</small>
     {info.recent[0] && <span class="historic-last-champ">Último campeón: {info.recent[0].edition} · {info.recent[0].winner}</span>}
   </div>
   <div class="historic-recent-champions" aria-label="Campeones de últimas ediciones concluidas">
     <h3>Últimos campeones del torneo</h3>
     <div class="historic-recent-grid">{info.recent.map(c=><div
       class="historic-recent-item" key={c.edition}>
       <span>{c.edition}</span><HistoricClubCrest name={c.winner}/>
       <strong>{c.winner}</strong>
     </div>)}</div>
   </div>
   {country==="argentina" && <ArgentinaHonours/>}
   <div class="historic-national-cols">
     <div class="historic-national-board panel">
       <h3>🏆 Más títulos de liga</h3>
       <div class="historic-national-list">{info.clubs.map((club,i)=>
         <div class="historic-national-item" key={club.name}>
           <span class="historic-national-rank">{i+1}</span>
           <HistoricClubCrest name={club.name}/>
           <strong><span data-no-translate>{club.name}</span></strong>
           <span class="historic-national-number">{club.count}<small>títulos</small></span>
         </div>)}</div>
       <a href={info.titlesSource} target="_blank" rel="noopener noreferrer">Fuente de campeonatos ↗</a>
       {country==="argentina" && <p><a href="https://www.afa.com.ar/es/posts/river-se-corono-campeon-del-torneo-clausura">Clausura 2026 ↗</a> · <a href="https://www.afa.com.ar/es/posts/boca-se-corono-campeon-de-la-liga-2026">Tabla anual 2026 ↗</a></p>}
     </div>
     <div class="historic-national-board panel">
       <h3>⚽ Máximos goleadores de liga</h3>
       <div class="historic-national-list">{info.scorers.map((p,i)=>
         <div class="historic-national-item" key={p.name}>
           <span class="historic-national-rank">{i+1}</span>
           <HistoricPlayerPortrait name={p.name}/>
           <strong><span data-no-translate>{p.name}</span></strong>
           <span class="historic-national-number">{p.goals}<small>goles</small></span>
         </div>)}</div>
       <a href={info.goalsSource} target="_blank" rel="noopener noreferrer">Fuente de goleadores ↗</a>
       {country==="argentina"&&<a href="https://www.dobleamarilla.com.ar/liga-/cuantos-goles-separan-a-martin-palermo-de-angel-labruna--goleadores-letales_a682d0c5bdce5202d3c083405" target="_blank" rel="noopener noreferrer">Otros goleadores · comparación de fuentes ↗</a>}
     </div>
   </div>
   <p class="coverage-notice">{info.note} Son fotografías históricas fechadas, no cifras en vivo. Cada torneo usa su propia definición estadística.</p>
 </section>;
}

// AFA's four registers in order: amateur and professional leagues, then cups.
// Keep the independent all-competitions ranking separate from these subtotals.
const afaRegister: [string,number,number,number,number][] = [
  ["River Plate", 1, 38, 1, 16],
  ["Boca Juniors", 6, 30, 6, 12],
  ["Racing Club", 9, 9, 9, 6],
  ["Independiente", 2, 14, 6, 3],
  ["Alumni", 10, 0, 8, 0],
  ["San Lorenzo", 3, 12, 0, 2],
  ["Estudiantes de La Plata", 1, 6, 0, 7],
  ["Vélez Sarsfield", 0, 11, 0, 3],
  ["Huracán", 4, 1, 3, 5],
  ["Rosario Central", 0, 5, 5, 3],
  ["Newell's Old Boys", 0, 6, 2, 1],
  ["Lomas Athletic", 5, 0, 0, 0],
  ["Belgrano Athletic", 3, 0, 2, 0],
  ["Lanús", 0, 2, 0, 3],
  ["Porteño", 2, 0, 2, 0],
  ["Club Atlético San Isidro", 0, 0, 4, 0],
  ["Quilmes", 1, 1, 1, 0],
  ["Argentinos Juniors", 0, 3, 0, 0],
  ["Arsenal", 0, 1, 0, 2],
  ["Rosario Athletic", 0, 0, 3, 0],
  ["Gimnasia y Esgrima La Plata", 1, 0, 0, 1],
  ["Estudiantil Porteño", 2, 0, 0, 0],
  ["Sportivo Barracas", 1, 0, 1, 0],
  ["Ferro Carril Oeste", 0, 2, 0, 0],
  ["Banfield", 0, 1, 1, 0],
  ["Saint Andrew's", 1, 0, 0, 0],
  ["Lomas Academy", 1, 0, 0, 0],
  ["Dock Sud", 1, 0, 0, 0],
  ["Chacarita Juniors", 0, 1, 0, 0],
  ["Platense", 0, 1, 0, 0],
  ["Belgrano (Córdoba)", 0, 1, 0, 0],
  ["Estudiantes de Buenos Aires", 0, 0, 1, 0],
  ["Tiro Federal de Rosario", 0, 0, 1, 0],
  ["Sportivo Balcarce", 0, 0, 1, 0],
  ["Nueva Chicago", 0, 0, 1, 0],
  ["Central Córdoba (R)", 0, 0, 0, 1],
  ["San Martín de Tucumán", 0, 0, 0, 1],
  ["Atlanta", 0, 0, 0, 1],
  ["Atlético Tucumán", 0, 0, 0, 1],
  ["Tigre", 0, 0, 0, 1],
  ["Colón", 0, 0, 0, 1],
  ["Patronato", 0, 0, 0, 1],
  ["Central Córdoba (Santiago del Estero)", 0, 0, 0, 1],
  ["Talleres (Córdoba)", 0, 0, 0, 1],
  ["Independiente Rivadavia de Mendoza", 0, 0, 0, 1],
];
const overall: Record<string,number> = {
  "Boca Juniors":77,"River Plate":74,"Independiente":45,"Racing Club":41,
  "San Lorenzo":22,"Alumni":22,"Vélez Sarsfield":19,"Estudiantes de La Plata":19,
  "Rosario Central":13,"Huracán":13,"Newell's Old Boys":9,"Lanús":9,
  "Belgrano Athletic":6,"Arsenal":5,"Argentinos Juniors":5,"Lomas Athletic":5,
  "Club Atlético San Isidro":5,"Porteño":4,"Quilmes":3,"Rosario Athletic":3,
  "Belgrano (Córdoba)":1
};
function ArgentinaHonours(){
  const [all,setAll]=useState(false);
  return <section class="historic-national-board panel" id="palmares-argentina">
    <h3>Palmarés argentino · 20/12/2026</h3>
    <p><strong>Trofeo de Campeones 2026 · River Plate 4–0 Belgrano</strong> · 19 de diciembre · Finalizado</p>
    <p>Copa Argentina 2026 · Boca Juniors &nbsp;·&nbsp; Supercopa Argentina 2026 · Estudiantes de La Plata</p>
    <p>Supercopa Internacional 2025 · Rosario Central</p>
    <div style={{overflowX:"auto"}}>
      <table style={{width:"100%",fontSize:"0.88rem",textAlign:"right",borderSpacing:"6px"}}>
        <thead><tr><th style={{textAlign:"left"}}>Club</th><th>Ligas</th><th>Copas</th><th>Nacional</th><th>General</th></tr></thead>
        <tbody>{afaRegister.slice(0,all?afaRegister.length:8).map(([name,a,b,c,d])=>
          <tr key={name}><th scope="row" style={{textAlign:"left"}}><span data-no-translate>{name}</span></th>
          <td>{a+b}</td><td>{c+d}</td><td><strong>{a+b+c+d}</strong></td><td>{overall[name]??"—"}</td></tr>)}</tbody>
      </table>
    </div>
    <button type="button" aria-expanded={all} onClick={()=>setAll(!all)}>{all?"Ver primeros 8":"Ver los "+afaRegister.length+" clubes"}</button>
    <p class="coverage-notice">Orden por títulos nacionales de Primera, incluidas ambas eras. Alumni incluye English High School. El total general incluye torneos internacionales según el recuento de C5N. El guion indica que la fuente no informa el total.</p>
    <a href="https://www.afa.com.ar/11584/pages/campeones-de-primera-division">Registro AFA ↗</a>{" · "}
    <a href="https://www.afa.com.ar/es/posts/river-vencio-4-0-a-belgrano-y-se-consagro-con-el-titulo-del-trofeo-de-campeones-2026">Final ↗</a>{" · "}
    <a href="https://www.c5n.com/deportes/como-quedo-la-tabla-titulos-total-del-futbol-argentino-luego-del-campeonato-river-n257443">Totales generales ↗</a>
  </section>;
}
