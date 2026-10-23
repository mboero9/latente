import { useState } from "preact/hooks";
import type { Match } from "./types";
import { MatchExtras } from "./match-extras";
import { MatchYoutubeHighlights } from "./match-youtube-highlights";

/** Game header sits above the two accessible tabs. Video and event timeline
 * share the summary; starting lineup, substitutes and ratings share Lineup.
 */
export function MatchMediaTabs({match}:{match:Match}) {
  const [tab,setTab]=useState<"summary"|"lineup">("summary");
  const teams={home:match.home,away:match.away};
  return <section class="match-media-tabs" aria-label="Resumen y alineación del partido">
    <div class="match-media-tab-bar" role="tablist" aria-label="Detalles del partido">
      <button type="button" role="tab" id="match-tab-summary"
        aria-controls="match-tab-panel" aria-selected={tab==="summary"}
        class={tab==="summary"?"active":""} onClick={()=>setTab("summary")}>Resumen</button>
      <button type="button" role="tab" id="match-tab-lineup"
        aria-controls="match-tab-panel" aria-selected={tab==="lineup"}
        class={tab==="lineup"?"active":""} onClick={()=>setTab("lineup")}>Alineación</button>
    </div>
    <div id="match-tab-panel" role="tabpanel"
      aria-labelledby={tab==="summary"?"match-tab-summary":"match-tab-lineup"}>
      {tab==="summary" ? <>
        <MatchYoutubeHighlights match={match}/>
        <MatchExtras id={match.id} teams={teams} mode="summary" stale={match.stale}/>
      </> : <MatchExtras id={match.id} teams={teams} mode="lineup" stale={match.stale}/>}
    </div>
  </section>;
}
