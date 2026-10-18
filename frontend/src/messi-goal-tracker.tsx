import { useApi, DISPLAY_REFRESH_MS } from "./api";
import type { Match } from "./types";

type MessiGoals={
  season:number;
  competition:string;
  official_goals:number|null;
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
    {data?.official_goals!=null
      ? <span class="messi-live-number">{data.official_goals}
        <small>Goles del ranking MLS importado
          {data.official_updated_at
            ? ` · ${new Date(data.official_updated_at).toLocaleString("es-AR")}`
            : " · actualización pendiente"}</small>
      </span>
      : <span>Goles de la temporada MLS: ranking aún no sincronizado</span>}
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
