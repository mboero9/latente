import { useState } from "preact/hooks";
import { SportNavLogo } from "./sport-nav-logo";

const races = [
  { name:"Gran Premio de Indonesia", from:"2026-10-09", to:"2026-10-11", circuit:"Mandalika" },
  { name:"Gran Premio de Australia", from:"2026-10-23", to:"2026-10-25", circuit:"Phillip Island" },
  { name:"Gran Premio de Malasia", from:"2026-10-30", to:"2026-11-01", circuit:"Sepang" },
  { name:"Gran Premio de Qatar", from:"2026-11-06", to:"2026-11-08", circuit:"Lusail" },
  { name:"Gran Premio de Portugal", from:"2026-11-20", to:"2026-11-22", circuit:"Portimão" },
  { name:"Gran Premio de Valencia", from:"2026-11-27", to:"2026-11-29", circuit:"Ricardo Tormo" },
] as const;
const calendar = "https://www.motogp.com/es/calendar/2026";
const standings = "https://stats.motogp.com/en/world-standing";
const historical = "https://stats.motogp.com/";
const date = (value:string) => new Date(value+"T12:00:00Z").toLocaleDateString("es-AR",{day:"numeric",month:"short",timeZone:"UTC"});
export function MotoGPPage(){
  const [history,setHistory]=useState(false);
  const today=new Date().toLocaleDateString("en-CA",{timeZone:"America/Argentina/Buenos_Aires"});
  const next=races.find(r=>r.to>=today);
  const last=[...races].reverse().find(r=>r.to<today);
  return <section class="sport-landing">
    <div class="view-heading"><div><span class="eyebrow">LATENTE · MOTOCICLISMO</span>
      <h1><SportNavLogo slug="motogp" fallback="🏍️"/> MotoGP</h1>
      <p>La máxima categoría del motociclismo de velocidad. Calendario, clasificación y archivo oficial.</p>
    </div></div>
    <div class="individual-event-highlights">
      <article class="panel sport-intro"><span class="eyebrow">PRÓXIMO GRAN PREMIO / FIN DE SEMANA EN CURSO</span>
        <h2>{next?.name||"Temporada 2026 finalizada"}</h2>
        {next&&<p>{date(next.from)} – {date(next.to)} · {next.circuit}</p>}
        <a href={calendar} target="_blank" rel="noopener noreferrer">Horarios oficiales de prácticas, clasificación, sprint y carrera ↗</a>
      </article>
      <article class="panel sport-intro"><span class="eyebrow">ÚLTIMA CARRERA DEL CALENDARIO</span>
        <h2>{last?.name||"Resultados de la temporada"}</h2>
        {last&&<p>{date(last.from)} – {date(last.to)} · {last.circuit}</p>}
        <a href={calendar} target="_blank" rel="noopener noreferrer">Ver resultados oficiales ↗</a>
      </article>
    </div>
    <article class="panel sport-intro"><span class="eyebrow">MUNDIAL DE PILOTOS Y EQUIPOS · 2026</span>
      <h2>Posiciones oficiales de MotoGP</h2>
      <p>Para evitar clasificaciones desactualizadas, el ranking se consulta en la fuente oficial; no se muestra una tabla estática como si estuviera en vivo.</p>
      <a href={standings} target="_blank" rel="noopener noreferrer">Ver posiciones de pilotos y equipos ↗</a>
    </article>
    <article class="panel sport-intro"><span class="eyebrow">CALENDARIO RESTANTE · 2026</span><h2>Próximas fechas</h2>
      <div class="sports-games">{races.filter(r=>r.to>=today).map(r=>
        <div key={r.name} class="sport-game"><strong>{r.name}</strong>
          <span> · {date(r.from)} – {date(r.to)} · {r.circuit}</span></div>)}</div>
      <p class="updated">Fechas del calendario oficial, sujetas a modificación. Horarios y estados de sesión se consultan en la fuente.</p>
    </article>
    <article class="panel sport-intro"><span class="eyebrow">HISTÓRICO</span>
      <h2>Campeones, temporadas y estadísticas</h2>
      <button type="button" class="f1-more-champions" onClick={()=>setHistory(!history)}>{history?"Ocultar histórico":"Ver histórico"}</button>
      {history&&<p>Consultá campeones mundiales, resultados de cada temporada y récords de MotoGP en el archivo oficial. <a href={historical} target="_blank" rel="noopener noreferrer">Abrir archivo histórico ↗</a></p>}
    </article>
  </section>;
}
