import { useApi, DISPLAY_REFRESH_MS } from "./api";
import type { Match } from "./types";

type MessiGoals={
  season:number;
  competition:string;
  official_goals:number|null;
  best_known_goals:number|null;
  reported_goals:number|null;
  reported_as_of:string|null;
  reported_source:string|null;
  career_best_known:number|null;
  official_updated_at:string|null;
  verified_event_goals:number|null;
  fixtures_checked:number;
  complete:boolean;
  data_source:string;
};

/** League scorer total and verified match events must NEVER be added together:
 * otherwise the same goals would be counted twice. Neither is a career total.
 */
export function MessiGoalTracker({match}:{match:Match}) {
  const {result,error}=useApi<MessiGoals>(
    `/api/players/messi/goals?season=${match.season}`,DISPLAY_REFRESH_MS);
  const data=result?.data;
  return <div class="messi-live-tally" aria-live="polite">
    <strong>⚽ Lionel Messi · MLS {match.season}</strong>
    {data?.best_known_goals!=null
      ? <span class="messi-live-number">{data.best_known_goals}
        <small>MLS 2026 · mejor recuento verificado. API-Football:
          {data.official_goals??" pendiente"}.
          {data.reported_goals!=null && data.reported_goals>(data.official_goals??-1)
            ? " Incluye el doblete del 17/10 aún no reflejado por la API." : ""}
          {data.reported_source && <a href={data.reported_source} target="_blank"
            rel="noopener noreferrer">Fuente del recuento ↗</a>}</small>
      </span>
      : <span>Goles MLS pendientes de sincronización</span>}
    {data?.verified_event_goals!=null
      ? <small>{data.verified_event_goals} goles de Messi identificados en
        {data.fixtures_checked} encuentros con eventos importados. Es un
        subtotal parcial y no se suma al ranking oficial.</small>
      : <small>Eventos de gol individuales todavía no disponibles.</small>}
    <small>La pantalla consulta Latente cada 5 segundos; el origen deportivo
      puede demorar 15 segundos o más. Estas cifras no representan toda su carrera.</small>
    {error && <small>No se pudo actualizar en este momento.</small>}
  </div>;
}
