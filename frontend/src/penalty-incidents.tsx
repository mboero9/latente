import type { Match } from "./types";

export type PenaltyEvent = {
  kind: "scored" | "missed";
  minute: number | null;
  extra: number | null;
  team_id: number;
  player: string;
};
export type PenaltySnapshot = {
  fixture_id: number;
  checked_at: string | null;
  penalties: PenaltyEvent[];
};

/** Single compact penalty-only note; not another goals/cards panel. */
export function PenaltyIncidentLine({match,snapshot}:{
  match: Match;
  snapshot: PenaltySnapshot;
}) {
  if (!snapshot.penalties?.length) return null;
  return <div class="home-penalty-incidents" aria-label="Penales confirmados del partido">
    {snapshot.penalties.map((event,index)=>{
      const team = event.team_id===match.home.id?match.home.name:
        event.team_id===match.away.id?match.away.name:"Equipo";
      const minute = event.minute==null?"":event.minute+
        (event.extra?"+"+event.extra:"")+"′ · ";
      const state = event.kind==="scored"?"convertido":"no convertido";
      return <span class="home-penalty-event"
        key={String(event.team_id)+"-"+String(event.minute)+"-"+index}
        title={"Penal "+state+": "+(event.player||team)+" ("+team+")"}>
        {event.kind==="scored"?"⚽":"❌"} {minute}{event.player||team}
        {" · penal "+state}
      </span>;
    })}
  </div>;
}
