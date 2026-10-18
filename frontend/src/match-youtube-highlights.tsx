import { useState } from "preact/hooks";
import { useApi } from "./api";
import type { Match } from "./types";
type Video={
  video_id:string;title:string;channel:string;published_at:string;
  source_kind?:"organizer"|"broadcaster";
};
const FINISHED=new Set(["FT","AET","PEN"]);
const VIDEO_ID=/^[a-zA-Z0-9_-]{11}$/;

/** User-initiated, privacy-enhanced YouTube video in a responsive 16:9 card.
 * We only ever receive verified, match-specific IDs from PostgreSQL.
 */
export function MatchYoutubeHighlights({match}:{match:Match}){
 const [playing,setPlaying]=useState(false);
 const completed=FINISHED.has(match.status);
 const {result,loading,error}=useApi<Video|null>(
   completed?`/api/fixtures/${match.id}/highlights`:null,60000);
 if(!completed)return null;
 const video=result?.data;
 const id=video&&VIDEO_ID.test(video.video_id)?video.video_id:null;
 // Helpful fallback, never presented as a verified or embedded video.
 // The visitor chooses to inspect YouTube results independently.
 const fixtureDay=match.kickoff ? new Date(match.kickoff).toISOString().slice(0,10) : "";
 const query=[match.home.name,match.away.name,match.league.name,fixtureDay,
              "resumen goles highlights"].filter(Boolean).join(" ");
 const youtubeSearch=`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
 return <article class="panel match-youtube-highlights" aria-label="Resumen de goles">
   <h2>▶ Resumen de goles</h2>
   {id && video ? <>
     <p class="updated">{video.title}</p>
     <small class="updated">Fuente: {video.channel}
       {video.source_kind==="organizer"?" · canal del organizador"
        : " · canal o medio autorizado en la selección de Latente"}</small>
     <div class="match-youtube-player">
       {playing ? <iframe
         title={`Resumen: ${match.home.name} vs. ${match.away.name}`}
         src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
         allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
         allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"/>
       : <button type="button" class="youtube-poster" onClick={()=>setPlaying(true)}
           aria-label={`Reproducir resumen de ${match.home.name} y ${match.away.name}`}>
         <img loading="lazy" decoding="async"
           src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt=""/>
         <span class="youtube-poster-play" aria-hidden="true">▶</span>
       </button>}
     </div>
     <a class="youtube-source-link" href={`https://www.youtube.com/watch?v=${id}`}
       target="_blank" rel="noopener noreferrer">Ver video original en YouTube ↗</a>
   </> : <p class="updated">{loading?"Comprobando si se publicó el resumen…" :
     error?"No pudimos consultar los resúmenes en este momento." :
     "Todavía no hay un resumen verificado para este partido. Conservamos el minuto a minuto y revisamos los canales disponibles con el cron de 10 minutos."}</p>}
   {!id && <a class="youtube-source-link" href={youtubeSearch}
       target="_blank" rel="noopener noreferrer">
       Buscar resumen de este partido en YouTube ↗
     </a>}
   <small class="updated">Solo se asocian videos que coincidan con ambos equipos, la competición
     y la fecha del encuentro. La reproducción depende de los derechos del canal y YouTube.</small>
 </article>;
}
