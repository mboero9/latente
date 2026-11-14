import "./poker-hub.css";
import { useState } from "preact/hooks";

const tours = [
  {name:"World Series of Poker (WSOP)", kind:"Circuito y campeonato mundial",url:"https://www.wsop.com/tournaments/"},
  {name:"World Poker Tour (WPT)",kind:"Circuito internacional",url:"https://www.wpt.com/"},
  {name:"European Poker Tour (EPT)",kind:"Circuito europeo",url:"https://www.pokerstarslive.com/ept/"},
  {name:"Triton Poker Series",kind:"Torneos de altas apuestas",url:"https://triton-series.com/"},
  {name:"PokerGO Tour (PGT)",kind:"Circuito de torneos",url:"https://www.pgt.com/"},
];
const legends = [
  {name:"Phil Hellmuth",highlight:"Récord histórico de brazaletes WSOP",source:"https://www.wsop.com/"},
  {name:"Phil Ivey",highlight:"Múltiple campeón WSOP y referente del circuito",source:"https://www.wsop.com/"},
  {name:"Daniel Negreanu",highlight:"Campeón WSOP y referente de premios de torneos",source:"https://www.wsop.com/"},
  {name:"Erik Seidel",highlight:"Múltiple campeón WSOP",source:"https://www.wsop.com/"},
  {name:"Bryn Kenney",highlight:"Referente de ganancias en torneos en vivo",source:"https://www.thehendonmob.com/"},
];
export function PokerPage() {
  const [tab,setTab]=useState<"torneos"|"jugadores"|"historia">("torneos");
  return <section class="poker-hub" aria-label="Póker">
    <div class="poker-hero"><span class="poker-eyebrow">LATENTE · COMPETICIÓN</span><h1>♠ PÓKER</h1>
      <p>Los grandes circuitos, jugadores destacados y récords históricos del póker competitivo.</p>
      <small>Información editorial. No ofrecemos apuestas, mesas con dinero ni enlaces para apostar.</small>
    </div>
    <nav class="poker-tabs" aria-label="Secciones de póker">
      {([["torneos","Torneos"],["jugadores","Jugadores"],["historia","Históricos"]] as const).map(([id,label])=>
        <button key={id} class={tab===id?"selected":""} onClick={()=>setTab(id)} aria-pressed={tab===id}>{label}</button>)}
    </nav>
    {tab==="torneos"&&<><h2>Principales circuitos y calendario</h2>
      <p>Consultá en cada fuente oficial los torneos en juego, las próximas fechas, sedes, inscripciones y resultados. No se indican fechas ni estados en vivo sin una fuente verificada.</p>
      <div class="poker-grid">{tours.map(t=><article class="poker-tile" key={t.name}><h3>{t.name}</h3><p>{t.kind}</p><a href={t.url} target="_blank" rel="noopener noreferrer">Calendario y resultados oficiales ↗</a></article>)}</div>
    </>}
    {tab==="jugadores"&&<><h2>Jugadores destacados</h2><p>Selección editorial, no un ranking actual por ganancias. Para tablas cuantitativas se requiere una fuente actualizada y fecha de corte.</p>
      <div class="poker-grid">{legends.map(p=><article class="poker-tile" key={p.name}><h3>{p.name}</h3><p>{p.highlight}</p><a href={p.source} target="_blank" rel="noopener noreferrer">Consultar estadísticas ↗</a></article>)}</div>
      <p>Estadísticas previstas: premios en vivo (USD), cobros, mesas finales, títulos y brazaletes WSOP. No se publican cifras no verificadas.</p>
    </>}
    {tab==="historia"&&<><h2>Historia y récords</h2><div class="poker-grid">
      <article class="poker-tile"><h3>Brazaletes WSOP</h3><p>Palmarés histórico por jugador y año.</p><a href="https://www.wsop.com/" target="_blank" rel="noopener noreferrer">Fuente oficial WSOP ↗</a></article>
      <article class="poker-tile"><h3>Premios acumulados</h3><p>Ganancias de torneos en vivo, separadas de beneficios netos.</p><a href="https://www.thehendonmob.com/" target="_blank" rel="noopener noreferrer">Base histórica Hendon Mob ↗</a></article>
      <article class="poker-tile"><h3>Campeones del Main Event</h3><p>Historial de campeones del torneo principal WSOP.</p><a href="https://www.wsop.com/" target="_blank" rel="noopener noreferrer">Archivo WSOP ↗</a></article>
    </div></>}
  </section>;
}
