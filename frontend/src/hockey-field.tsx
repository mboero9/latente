import { useState } from "preact/hooks";
import "./hockey-field.css";

/** Hockey sobre césped argentino. Instantánea documental de 2026, no resultados en vivo.
 * API-Hockey de API-Sports cubre hockey sobre hielo: no mezclar esos datos con CAH.
 * Etapa de grupos: Sinté/CAH. Clasificación final: nota oficial CAH del 19/10/2026.
 */
/** Logos institucionales contrastados con la identidad del club.
 * Cada equipo sin imagen contrastada conserva monograma neutro, no un escudo inventado.
 * La federación CAH identifica ambas competiciones organizadas por ella.
 */
export const CAH_HOCKEY_CREST = "https://media.giphy.com/avatars/argfieldhockey/Nwkbm0bsBVqg.png";
const VERIFIED_TEAM_CRESTS: Record<string,string> = {
  "Buenos Aires": "https://static.wixstatic.com/media/97ef38_24192eb49ba842d7aafe9aeca596b988~mv2.png/v1/fill/w_600%2Ch_600%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/logo-AHBA.png",
  "Marista": "https://maristatienda.com/wp-content/uploads/2025/01/cropped-Logo-Maristas.png",
  "Alemán": "https://clubalemandemendoza.com.ar/multimedia/clubAleman_logoWeb.webp",
  "Jockey Club Rosario": "https://salidade22.com/wp-content/uploads/2025/03/Jockey-Rosario.png",
  "Universitario de Córdoba": "https://pbs.twimg.com/profile_images/502990730181091329/bqDfm3AL_400x400.jpeg",
};
const crestName = (name:string) => name.replace(/ \(AHBA\)$/,"").trim();
function HockeyIdentity({name,competition=false}:{name:string;competition?:boolean}) {
  const [failed,setFailed]=useState(false);
  const src=competition?CAH_HOCKEY_CREST:VERIFIED_TEAM_CRESTS[crestName(name)];
  const short=competition?"CAH":name.replace(/\([^)]*\)/g,"").trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join("");
  return <span class={"field-hockey-identity "+(competition?"field-hockey-identity-tournament":"")} aria-label={src&&!failed?undefined:(competition?"CAH":name)} title={competition?"Confederación Argentina de Hockey":name}>
    {src&&!failed?<img src={src} alt={competition?"Escudo de la Confederación Argentina de Hockey":`Escudo de ${name}`} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:
      <span class="field-hockey-monogram" aria-hidden="true">{short||"🏑"}</span>}
  </span>;
}
function HockeyTeam({name,align}:{name:string;align?:"right"}) {
  return <span class={"field-hockey-team "+(align==="right"?"field-hockey-team--right":"")}><HockeyIdentity name={name}/><span>{name}</span></span>;
}

type Branch = "damas" | "caballeros";
type Tournament = "selecciones" | "superliga";
type Row = { team: string; pts: number; pj: number; g: number; e: number; p: number; gf: number; gc: number };
type Game = { date: string; home: string; score: string; away: string; stage?: string };
type Edition = { table: Row[]; matches: Game[]; finalOrder?: string[]; finalMatch?: Game; source: string };

const EDITIONS: Record<Tournament, Record<Branch, Edition>> = {
  selecciones: {
    damas: {
      source: "https://www.sinte.ar/cah/torneo/damas/mayores/argentino-de-selecciones-campeonato",
      table: [
        {team:"Litoral (AHL)",pts:7,pj:3,g:2,e:1,p:0,gf:7,gc:2},
        {team:"Buenos Aires (AHBA)",pts:6,pj:3,g:2,e:0,p:1,gf:9,gc:2},
        {team:"Bahía Blanca",pts:4,pj:3,g:1,e:1,p:1,gf:4,gc:6},
        {team:"Mar del Plata",pts:0,pj:3,g:0,e:0,p:3,gf:1,gc:11},
      ],
      matches: [
        {date:"16 OCT",home:"Buenos Aires",score:"4–0",away:"Mar del Plata"},
        {date:"16 OCT",home:"Bahía Blanca",score:"1–1",away:"Litoral"},
        {date:"15 OCT",home:"Buenos Aires",score:"4–0",away:"Bahía Blanca"},
        {date:"15 OCT",home:"Litoral",score:"4–0",away:"Mar del Plata"},
        {date:"14 OCT",home:"Buenos Aires",score:"1–2",away:"Litoral"},
        {date:"14 OCT",home:"Bahía Blanca",score:"3–1",away:"Mar del Plata"},
      ],
      finalMatch: {date:"18 OCT",home:"Buenos Aires",score:"1–0",away:"Litoral",stage:"Final · CAH"},
      finalOrder: ["Buenos Aires","Litoral","Mendoza","Córdoba","Bahía Blanca","Mar del Plata","Salta","San Juan","Sudoeste de Buenos Aires","Entre Ríos","Tandil","Santa Fe","Tucumán","Santiago del Estero","Chaco","Catamarca"],
    },
    caballeros: {
      source: "https://www.sinte.ar/cah/torneo/caballeros/mayores/argentino-de-selecciones-campeonato",
      table: [
        {team:"Buenos Aires (AHBA)",pts:9,pj:3,g:3,e:0,p:0,gf:9,gc:1},
        {team:"Litoral (AHL)",pts:4,pj:3,g:1,e:1,p:1,gf:4,gc:2},
        {team:"Tandil",pts:4,pj:3,g:1,e:1,p:1,gf:3,gc:5},
        {team:"Tucumán",pts:0,pj:3,g:0,e:0,p:3,gf:2,gc:10},
      ],
      matches: [
        {date:"16 OCT",home:"Buenos Aires",score:"3–0",away:"Tandil"},
        {date:"16 OCT",home:"Litoral",score:"3–0",away:"Tucumán"},
        {date:"15 OCT",home:"Buenos Aires",score:"1–0",away:"Litoral"},
        {date:"15 OCT",home:"Tucumán",score:"1–2",away:"Tandil"},
        {date:"14 OCT",home:"Buenos Aires",score:"5–1",away:"Tucumán"},
        {date:"14 OCT",home:"Litoral",score:"1–1",away:"Tandil"},
      ],
      finalMatch: {date:"18 OCT",home:"Buenos Aires",score:"2–2",away:"Córdoba",stage:"Final · Buenos Aires ganó por penales"},
      finalOrder: ["Buenos Aires","Córdoba","Mendoza","Litoral","Tandil","Tucumán","San Juan","Entre Ríos","Salta","Santa Fe","Bahía Blanca","Santiago del Estero","Chaco","Centro de Buenos Aires","Neuquén","Chubut"],
    },
  },
  superliga: {
    damas: {
      source: "https://www.sinte.ar/cah/torneo/damas/mayores/super-liga-fase-final",
      table: [
        {team:"Marista",pts:7,pj:3,g:2,e:1,p:0,gf:7,gc:3},
        {team:"Duendes",pts:4,pj:3,g:1,e:1,p:1,gf:8,gc:7},
        {team:"UNSJ",pts:4,pj:3,g:1,e:1,p:1,gf:4,gc:5},
        {team:"La Salle H.C.",pts:1,pj:3,g:0,e:1,p:2,gf:4,gc:8},
      ],
      matches: [
        {date:"19 JUN",home:"Duendes",score:"1–3",away:"UNSJ"},
        {date:"19 JUN",home:"La Salle H.C.",score:"1–2",away:"Marista"},
        {date:"18 JUN",home:"La Salle H.C.",score:"2–5",away:"Duendes"},
        {date:"18 JUN",home:"UNSJ",score:"0–3",away:"Marista"},
        {date:"17 JUN",home:"La Salle H.C.",score:"1–1",away:"UNSJ"},
        {date:"17 JUN",home:"Duendes",score:"2–2",away:"Marista"},
      ],
    },
    caballeros: {
      source: "https://www.sinte.ar/cah/torneo/caballeros/mayores/super-liga-fase-final",
      table: [
        {team:"Alemán",pts:7,pj:3,g:2,e:1,p:0,gf:8,gc:4},
        {team:"Universitario de Rosario",pts:6,pj:3,g:2,e:0,p:1,gf:11,gc:6},
        {team:"Jockey Club Rosario",pts:4,pj:3,g:1,e:1,p:1,gf:4,gc:3},
        {team:"Universitario de Córdoba",pts:0,pj:3,g:0,e:0,p:3,gf:3,gc:13},
      ],
      matches: [
        {date:"19 JUN",home:"Universitario de Rosario",score:"2–1",away:"Jockey Club Rosario"},
        {date:"19 JUN",home:"Alemán",score:"4–1",away:"Universitario de Córdoba"},
        {date:"18 JUN",home:"Jockey Club Rosario",score:"3–1",away:"Universitario de Córdoba"},
        {date:"18 JUN",home:"Alemán",score:"4–3",away:"Universitario de Rosario"},
        {date:"17 JUN",home:"Universitario de Rosario",score:"6–1",away:"Universitario de Córdoba"},
        {date:"17 JUN",home:"Alemán",score:"0–0",away:"Jockey Club Rosario"},
      ],
    },
  },
};

const OFFICIAL_FINAL = "https://www.cahockey.org.ar/noticia/buenos-aires-campe%C3%93n-por-partida-doble/3964";
const CAH_TOURNAMENTS = "https://sicah.cahockey.org.ar/?pub=torneos";
const ALL_TOURNAMENTS = "https://www.sinte.ar/cah/torneos";
const news = [
  {date:"19 OCT 2026",title:"Buenos Aires, campeón nacional en damas y caballeros",source:"CAH",url:OFFICIAL_FINAL},
  {date:"18 OCT 2026",title:"Finales del Argentino de Selecciones: los cruces y protagonistas",source:"CAH",url:"https://www.cahockey.org.ar/noticia/finales-confirmadas-en-el-argentino-de-selecciones/3963"},
  {date:"NOV 2026",title:"Calendario 2027 y novedades de torneos nacionales",source:"Circulares CAH",url:"https://www.cahockey.org.ar/circulares/buscar/?q=calendario"},
];

export function HockeyFieldPage() {
  const [branch,setBranch]=useState<Branch>("damas");
  const [tournament,setTournament]=useState<Tournament>("selecciones");
  const [showAll,setShowAll]=useState(false);
  const edition=EDITIONS[tournament][branch];
  const isSelections=tournament==="selecciones";
  const goals=edition.table.reduce((total,row)=>total+row.gf,0);
  const winner=edition.finalOrder?.[0];
  return <section class="field-hockey">
    <div class="view-heading field-hockey-heading">
      <div><span class="eyebrow">LATENTE · HOCKEY SOBRE CÉSPED · ARGENTINA</span>
        <h1><HockeyIdentity name="CAH" competition/> Torneos nacionales</h1>
        <p>Mayores · temporada 2026 · resultados y estadísticas documentadas, sin marcadores inventados.</p>
      </div>
      <a class="field-hockey-official-link" href={CAH_TOURNAMENTS} target="_blank" rel="noopener noreferrer">Torneos oficiales CAH ↗</a>
    </div>

    <div class="field-hockey-controls" aria-label="Filtrar torneos de hockey">
      <div class="field-hockey-control" role="group" aria-label="Rama">
        <button type="button" class={branch==="damas"?"selected":""} aria-pressed={branch==="damas"} onClick={()=>{setBranch("damas");setShowAll(false);}}>Damas</button>
        <button type="button" class={branch==="caballeros"?"selected":""} aria-pressed={branch==="caballeros"} onClick={()=>{setBranch("caballeros");setShowAll(false);}}>Caballeros</button>
      </div>
      <div class="field-hockey-control" role="group" aria-label="Competencia">
        <button type="button" class={isSelections?"selected":""} aria-pressed={isSelections} onClick={()=>{setTournament("selecciones");setShowAll(false);}}><HockeyIdentity name="CAH" competition/> Argentino de Selecciones</button>
        <button type="button" class={!isSelections?"selected":""} aria-pressed={!isSelections} onClick={()=>{setTournament("superliga");setShowAll(false);}}><HockeyIdentity name="CAH" competition/> Súper Liga</button>
      </div>
    </div>

    <div class="field-hockey-kpis">
      <article class="panel"><small>Participantes · fase publicada</small><strong>{edition.table.length}</strong><span>equipos del grupo mostrado</span></article>
      <article class="panel"><small>Partidos · fase publicada</small><strong>{edition.matches.length}/6</strong><span>resultados confirmados</span></article>
      <article class="panel"><small>Goles · fase publicada</small><strong>{goals}</strong><span>sumatoria de goles a favor</span></article>
      <article class="panel"><small>{winner?"Campeón argentino 2026":"Líder de fase de grupos"}</small><strong class="field-hockey-kpi-name"><HockeyTeam name={winner||edition.table[0].team}/></strong><span>{winner?"clasificación final CAH":"no implica campeonato"}</span></article>
    </div>

    <div class="field-hockey-columns">
      <div class="field-hockey-primary">
        {edition.finalOrder&&<article class="panel field-hockey-panel">
          <div class="field-hockey-section-top"><div><span class="eyebrow">CAH · DEFINICIÓN DEL TÍTULO</span><h2 class="field-hockey-heading-inline"><HockeyIdentity name="CAH" competition/> Campeonato Argentino 2026</h2></div><span class="field-hockey-tag">FINALIZADO</span></div>
          {edition.finalMatch&&<div class="field-hockey-result field-hockey-final">
            <span class="field-hockey-date">{edition.finalMatch.date}</span>
            <strong><HockeyTeam name={edition.finalMatch.home}/></strong><b>{edition.finalMatch.score}</b><strong><HockeyTeam name={edition.finalMatch.away} align="right"/></strong>
            <small>{edition.finalMatch.stage}</small>
          </div>}
          <h3>Clasificación final nacional</h3>
          <ol class="field-hockey-final-order">{(showAll?edition.finalOrder:edition.finalOrder.slice(0,8)).map((team,i)=><li key={team}><span class="field-hockey-final-pos">{i+1}</span><HockeyTeam name={team}/></li>)}</ol>
          <button class="field-hockey-more" type="button" onClick={()=>setShowAll(!showAll)}>{showAll?"Ver principales puestos":"Ver los 16 puestos"} ↗</button>
          <p class="field-hockey-footnote">Esta es la <b>clasificación final</b>, distinta de las posiciones de la primera fase.</p>
          <a href={OFFICIAL_FINAL} target="_blank" rel="noopener noreferrer">Fuente: informe oficial CAH · 19/10/2026 ↗</a>
        </article>}
        <article class="panel field-hockey-panel">
          <div class="field-hockey-section-top"><div><span class="eyebrow">TEMPORADA 2026 · DATOS DE LA FASE PUBLICADA</span><h2>Tabla de posiciones</h2></div><span class="field-hockey-tag">6/6 PARTIDOS</span></div>
          <div class="field-hockey-table-scroll">
            <table class="field-hockey-table">
              <thead><tr><th scope="col">#</th><th scope="col">Equipo</th><th scope="col">Pts</th><th scope="col">PJ</th><th scope="col">G</th><th scope="col">E</th><th scope="col">P</th><th scope="col">GF</th><th scope="col">GC</th><th scope="col">DG</th></tr></thead>
              <tbody>{edition.table.map((row,i)=><tr key={row.team}><td>{i+1}</td><th scope="row"><HockeyTeam name={row.team}/></th><td><b>{row.pts}</b></td><td>{row.pj}</td><td>{row.g}</td><td>{row.e}</td><td>{row.p}</td><td>{row.gf}</td><td>{row.gc}</td><td>{row.gf-row.gc>0?"+":""}{row.gf-row.gc}</td></tr>)}</tbody>
            </table>
          </div>
          <p class="field-hockey-footnote">Tabla de primera fase. No representa las posiciones definitivas tras playoffs o finales.</p>
          <a href={edition.source} target="_blank" rel="noopener noreferrer">Ver tabla completa y partidos en Sinté (datos CAH) ↗</a>
        </article>
        <article class="panel field-hockey-panel">
          <div class="field-hockey-section-top"><div><span class="eyebrow">FIXTURE / RESULTADOS</span><h2>Últimos partidos</h2></div><span class="field-hockey-tag">2026</span></div>
          <div class="field-hockey-results">{edition.matches.map((match,i)=><div class="field-hockey-result" key={i}><span class="field-hockey-date">{match.date}</span><strong><HockeyTeam name={match.home}/></strong><b>{match.score}</b><strong><HockeyTeam name={match.away} align="right"/></strong></div>)}</div>
          <p class="field-hockey-footnote">Resultados del grupo mostrado; el calendario completo y las llaves de eliminación están en la fuente.</p>
        </article>
      </div>
      <aside class="field-hockey-side">
        <article class="panel field-hockey-panel field-hockey-next">
          <span class="eyebrow">AGENDA · PRÓXIMOS PARTIDOS</span><h2>Próximos encuentros</h2>
          <p>Los torneos de Mayores aquí seleccionados ya finalizaron. No hay próximos cruces verificados para mostrar en estas competencias.</p>
          <div class="field-hockey-future"><b>19–22 NOV 2026</b><span>Campeonatos nacionales de hockey pista juvenil: revisá la programación oficial antes de publicar enfrentamientos.</span></div>
          <a href={CAH_TOURNAMENTS} target="_blank" rel="noopener noreferrer">Consultar agenda nacional CAH ↗</a>
        </article>
        <article class="panel field-hockey-panel field-hockey-news">
          <span class="eyebrow">ACTUALIDAD · HOCKEY ARGENTINO</span><h2>Noticias</h2>
          {news.map(item=><a class="field-hockey-news-item" key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">
            <small>{item.date} · {item.source}</small><strong>{item.title}</strong><span aria-hidden="true">↗</span>
          </a>)}
          <a class="field-hockey-news-all" href="https://www.cahockey.org.ar/" target="_blank" rel="noopener noreferrer">Más noticias oficiales de la CAH ↗</a>
        </article>
        <article class="panel field-hockey-panel">
          <span class="eyebrow">MÁS TORNEOS</span><h2>Federaciones y categorías</h2>
          <p>Explorá los Argentinos de Clubes, Sub 14, Sub 16, Sub 19, selecciones, ascensos, regionales y Súper Liga.</p>
          <a href={ALL_TOURNAMENTS} target="_blank" rel="noopener noreferrer">264 torneos CAH de 2026 en Sinté ↗</a>
          <a href={CAH_TOURNAMENTS} target="_blank" rel="noopener noreferrer">Resultados oficiales en SICAH ↗</a>
        </article>
      </aside>
    </div>
    <p class="field-hockey-disclaimer">Los escudos son identificaciones institucionales editoriales; cuando no hay imagen verificada se muestran iniciales neutras. Corte editorial: 16/11/2026. Los marcadores no son en vivo. Sinté es un visualizador independiente de datos publicados por la CAH; Latente no presenta esta instantánea como una conexión API en tiempo real. La API-Hockey de API-Sports corresponde a hockey sobre hielo (NHL y otras ligas), que se mantiene separado en Latente.</p>
  </section>;
}
