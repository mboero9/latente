import { useState } from "preact/hooks";
import { SportNavLogo } from "./sport-nav-logo";

const BWF = "https://bwfbadminton.com/";
const TOUR = "https://bwfworldtour.bwfbadminton.com/";
const sections = [
  { id:"ranking", label:"Ranking mundial", title:"Ranking mundial BWF", description:"Clasificación oficial de individuales masculinos y femeninos, dobles masculinos y femeninos y dobles mixtos.", href:BWF, link:"Consultar ranking mundial oficial ↗" },
  { id:"calendar", label:"Calendario", title:"Próximos torneos BWF", description:"Fechas, sedes y cuadros del circuito internacional. El calendario y los horarios oficiales pueden cambiar.", href:TOUR, link:"Consultar calendario del BWF World Tour ↗" },
  { id:"results", label:"Resultados", title:"Últimos resultados verificados", description:"Resultados y cuadros oficiales de los torneos finalizados y en curso. No mostramos marcadores en vivo sin una fuente conectada y verificada.", href:TOUR, link:"Ver resultados oficiales ↗" },
  { id:"history", label:"Histórico", title:"Campeones y archivo histórico", description:"Historial de torneos, campeones y actuaciones por edición. No se atribuyen títulos ni récords sin datos oficiales.", href:BWF, link:"Consultar archivo de la BWF ↗" },
] as const;
type SectionId = typeof sections[number]["id"];

export function BadmintonPage(){
  const [tab,setTab]=useState<SectionId>("ranking");
  const item=sections.find(section=>section.id===tab)!;
  return <section class="sport-landing badminton-hub">
    <div class="view-heading"><div>
      <span class="eyebrow">LATENTE · DEPORTES</span>
      <h1><SportNavLogo slug="badminton" fallback="🏸"/> Bádminton</h1>
      <p>Ranking mundial, torneos, últimos resultados y campeones históricos de la Federación Mundial de Bádminton (BWF).</p>
    </div></div>
    <nav class="sports-tabs" role="group" aria-label="Secciones de bádminton">
      {sections.map(section=><button type="button" key={section.id}
        class={tab===section.id?"active":""} aria-pressed={tab===section.id}
        onClick={()=>setTab(section.id)}>{section.label}</button>)}
    </nav>
    <article class="panel sport-intro">
      <span class="eyebrow">BWF · FUENTE OFICIAL</span>
      <h2>{item.title}</h2>
      <p>{item.description}</p>
      <a class="official-standings-link" href={item.href} target="_blank" rel="noopener noreferrer">{item.link}</a>
    </article>
    <article class="panel sport-intro">
      <h2>Competiciones internacionales</h2>
      <p>BWF World Tour, campeonatos mundiales y las cinco disciplinas: individuales masculinos, individuales femeninos, dobles masculinos, dobles femeninos y dobles mixtos.</p>
      <p class="coverage-notice">La sección enlaza fuentes oficiales. Para mostrar tablas, resultados y próximos torneos dentro de Latente hace falta integrar un proveedor con permiso de uso; no hay datos simulados ni una conexión BWF en vivo.</p>
    </article>
  </section>;
}
