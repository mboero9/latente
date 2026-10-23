import {useState} from "preact/hooks";
import {useApi} from "./api";
import type {Match} from "./types";

type Rule = {
  sport:string; sport_name:string; format:string; model:"official"|"unified_3210";
  tiebreak_method:string; points_policy:string; points_example:Record<string,number>|null;
  standings_policy:string; tiebreakers:string[]; note:string;
};
const tiebreakLabels:Record<string,string>={
  points:"Puntos",head_to_head_if_balanced:"Enfrentamiento directo (solo con calendario comparable)",
  goal_difference:"Diferencia de goles",goals_for:"Goles a favor",
  regular_wins:"Victorias en tiempo reglamentario",
  competition_regulation:"Criterios oficiales de cada torneo",
};
const methods:Record<string,string>={
  regulation:"Victoria en tiempo reglamentario",
  extra_time:"Victoria tras la prórroga",
  shootout:"Definido por penales",
  draw:"Empate en el partido",unconfirmed:"Definición sin verificar",pending:"Partido en curso o pendiente",
};
const validExperimental=new Set(["football","nhl","hockey","field_hockey","handball"]);

export function CompetitionRulesPanel({sport,format="league",season,leagueId}:{
  sport:string;format?:"league"|"groups"|"knockout";season?:number;leagueId?:number;
}){
  const [experimental,setExperimental]=useState(false);
  const canCompare=validExperimental.has(sport)&&format!=="knockout";
  const model=canCompare&&experimental?"unified_3210":"official";
  const query="/api/competition-rules/"+encodeURIComponent(sport)+"?format="+format+
    "&model="+model+(season?"&season="+season:"")+(leagueId?"&league_id="+leagueId:"");
  const {result,error}=useApi<Rule>(query,0);
  const rule=result?.data;
  return <details class="competition-rules-panel">
    <summary>Reglamento de desempates y clasificación</summary>
    {canCompare&&<div class="rule-mode-switch" role="group" aria-label="Modo de puntos">
      <button type="button" aria-pressed={!experimental}
        class={!experimental?"selected":""} onClick={()=>setExperimental(false)}>
        Reglamento vigente
      </button>
      <button type="button" aria-pressed={experimental}
        class={experimental?"selected":""} onClick={()=>setExperimental(true)}>
        Simulación 3-2-1-0
      </button>
    </div>}
    {error?<p class="updated">Reglamento no disponible; consultar fuente oficial.</p>
    : !rule?<p class="updated">Consultando perfil de competición…</p>:
    <div class="rule-content">
      {rule.model==="unified_3210"&&<p class="rule-warning" role="note">
        SIMULACIÓN: esta distribución no modifica la tabla oficial, los promedios,
        los descensos ni las plazas internacionales.
      </p>}
      <p><strong>{rule.sport_name}</strong> · {format==="knockout"?
        "Eliminación directa":format==="groups"?"Fase de grupos":"Liga"}</p>
      <p><strong>Cómo se define:</strong> {rule.tiebreak_method}.</p>
      {rule.points_example&&<p><strong>Referencia de puntos:</strong> {
        Object.entries(rule.points_example).map(([name,pts])=>name.replaceAll("_"," ")+": "+pts).join(" · ")
      }.</p>}
      {!rule.points_example&&<p>Los puntos y bonificaciones se obtienen del
        reglamento y clasificación del proveedor; no se recalculan.</p>}
      <p><strong>Desempates:</strong> {rule.tiebreakers.map(x=>tiebreakLabels[x]||x).join(" → ")}.</p>
      <small>{rule.note}</small>
    </div>}
  </details>;
}

export function MatchDecisionNote({match}:{match:Match}){
  const decision=match.resolution;
  if(!decision || !decision.completed)return null;
  const via=methods[decision.decision_method]||"Sin definición confirmada";
  const winner=decision.winner_id===match.home.id?match.home.name:
    decision.winner_id===match.away.id?match.away.name:null;
  const {regulation_score,extra_time_score}=decision;
  return <section class="match-decision-note" aria-label="Resultado y definición">
    <strong>Cómo se definió</strong>
    <span>{via}{winner?" · "+winner:""}</span>
    {regulation_score&&<small>90 minutos: {regulation_score.home}–{regulation_score.away}</small>}
    {extra_time_score&&<small>Prórroga informada: {extra_time_score.home}–{extra_time_score.away}</small>}
    {decision.points_awarded&&<small>Referencia 3-1-0, no clasificación oficial:
      {" "}{decision.points_awarded.home} / {decision.points_awarded.away} puntos
    </small>}
    {decision.standings_effect==="none"&&
      <small>La definición de copa no suma puntos a la liga ni modifica promedios.</small>}
    {decision.decision_method==="shootout"&&
      <small>Los penales no se agregan al resultado de goles.</small>}
  </section>;
}
