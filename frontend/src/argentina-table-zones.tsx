import type { League, Standing } from "./types";
export type Tone = "qualified"|"contending"|"risk"|"relegated"|"promotion"|"libertadores"|"sudamericana";
export type Zone = {tone:Tone; label:string; detail:string};
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
  .toLowerCase().replace(/\s+/g," ").trim();

/** Description from API-Football denotes a zone, not a guaranteed final
 * sporting outcome. Rule-based fallbacks are deliberately limited to 2026. */
export function argentinePositionZone(league:League,season:number,
  row:Standing,groupRows:Standing[],provisional:boolean):Zone|null {
  if(norm(league.country)!=="argentina") return null;
  const d=norm(row.description||"");
  if(/\b(descendido|descendidos|relegated|descenso confirmado)\b/.test(d))
    return provisional
      ? {tone:"risk",label:"Descenso sin confirmar",detail:"Tabla provisional: aún requiere confirmación oficial."}
      : {tone:"relegated",label:"Descendido (fuente)",detail:"Condición expresamente indicada por la fuente; consultar AFA."};
  if(/relegation|descenso|play.?out|permanencia/.test(d))
    return {tone:"risk",label:"Zona de descenso",detail:"Riesgo por posición, no descenso definitivo."};
  if(/\b(qualified|clasificado|clasificados|ascendido|promoted)\b/.test(d))
    return provisional
      ? {tone:"contending",label:"Zona de clasificación",detail:"Tabla provisional, aún no confirmada."}
      : {tone:"qualified",label:"Clasificado (fuente)",detail:"La fuente identifica explícitamente al equipo como clasificado."};
  if(season!==2026||!Number.isInteger(row.rank)||row.rank<1) return null;
  // LPF 2026: top eight of each 15-club zone reach last-16.
  // Relegation uses the annual/averages rules, not group rankings.
  if(league.id===128 && groupRows.length===15 && row.rank<=8)
    return {tone:"contending",label:"Zona de octavos",
      detail:"Entre los primeros ocho; no supone clasificación matemática."};
  const name=norm(league.name);
  // Primera Nacional AFA 2026: two zones of 18; two bottom places of each
  // zone go down at season end. Any sporting sanction/tiebreak is external.
  if(/^(primera nacional|primera b nacional)$/.test(name) && groupRows.length===18){
    if(row.rank>=17) return {tone:"risk",label:"Zona de descenso",
      detail:"Últimos dos de la zona (AFA 2026); el descenso aún no está confirmado."};
    if(row.rank===1) return {tone:"promotion",label:"Final por 1.er ascenso",
      detail:"Líder provisorio de zona. Debe disputar la final; todavía no ascendió."};
    if(row.rank<=8) return {tone:"contending",label:"Zona de Reducido",
      detail:"Puestos 2.º a 8.º de cada zona disputan el Reducido por el segundo ascenso."};
  }
  if(/^(primera b metropolitana|primera b|prim b metro)$/.test(name)
      && groupRows.length===22){
    if(row.rank>=21) return {tone:"risk",label:"Zona de descenso",
      detail:"Dos últimos de Primera B 2026. Requiere cierre oficial."};
    if(row.rank===1) return {tone:"promotion",label:"Zona de ascenso directo",
      detail:"El campeón de Primera B asciende a Nacional; esta posición aún es provisoria."};
    if(row.rank<=9) return {tone:"contending",label:"Zona de Reducido",
      detail:"Puestos 2.º a 9.º para segundo ascenso, sujetos al cierre reglamentario."};
  }
  if(/promotion|clasificacion|qualification|play.?off|reducido|octavos|libertadores|sudamericana/.test(d))
    return {tone:"contending",label:"Zona de clasificación",
      detail:"Puesto de acceso sugerido por proveedor; no garantiza clasificación ni ascenso."};
  return null;
}
/** LPF 2026 arts. 27–28: three Copa Libertadores places via annual ranking
 * plus six Copa Sudamericana places after excluding Libertadores teams.
 * Cup winners and duplicate qualifications shift the true ranks, so these
 * simple rank bands are ONLY an orientation, never confirmed berths. */
export function annualCupZone(rank:number,count:number):Zone|null{
  if(count<20||!Number.isInteger(rank)||rank<1) return null;
  if(rank<=3) return {tone:"libertadores",label:"Libertadores · referencia",
    detail:"Rango orientativo de tabla anual parcial, NO plaza confirmada. Los títulos y corrimientos alteran la lista."};
  if(rank<=9) return {tone:"sudamericana",label:"Sudamericana · referencia",
    detail:"Rango orientativo de tabla anual parcial, NO plaza confirmada. Se excluyen clubes con Libertadores y títulos."};
  return null;
}
export function lowPosition(rank:number,count:number,minCount:number):Zone|null{
  if(count<minCount||rank<=count-2) return null;
  return {tone:"risk",label:"Zona baja (parcial)",
    detail:"Solo comparación interna entre datos importados: no determina descensos oficiales."};
}
export function ZoneTag({zone}:{zone:Zone|null}){
  return zone?<span class={`table-zone-chip table-zone-chip--${zone.tone}`}
    title={zone.detail}>{zone.label}</span>:null;
}
export function ZoneLegend({note}:{note?:string}){
  return <div class="argentine-zone-legend" role="note" aria-label="Referencias de colores">
    <span class="table-zone-chip table-zone-chip--qualified">Verde: clasificado (fuente)</span>
    <span class="table-zone-chip table-zone-chip--promotion">Verde: zona de ascenso</span>
    <span class="table-zone-chip table-zone-chip--contending">Celeste: octavos o Reducido</span>
    <span class="table-zone-chip table-zone-chip--libertadores">Azul: Libertadores orientativo</span>
    <span class="table-zone-chip table-zone-chip--sudamericana">Violeta: Sudamericana orientativo</span>
    <span class="table-zone-chip table-zone-chip--risk">Ámbar: riesgo o zona baja</span>
    <span class="table-zone-chip table-zone-chip--relegated">Rojo: descendido según fuente</span>
    <small>{note||"Zonas de la clasificación actual, no resultados definitivos. AFA/LPF determinan sanciones, desempates y descensos."}</small>
  </div>;
}
