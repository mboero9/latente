import { useState } from "preact/hooks";
import { useApi } from "./api";

/** Match-scoped videos: the server has already matched both teams, the date,
 * finished status and the named official channel. No client search or guesses.
 */
type Highlight={video_id:string;title:string;channel:string;
 published_at:string;source_kind?:"organizer"|"broadcaster"};
const SAFE_VIDEO=/^[A-Za-z0-9_-]{11}$/;
export function SportMatchHighlights({sport,eventId,finished}:{
 sport:"nba"|"nhl"|"mlb"|"rugby";eventId:string;finished:boolean;
}){
 const [playing,setPlaying]=useState(false);
 const [posterFailed,setPosterFailed]=useState(false);
 const validId=/^[A-Za-z0-9_~-]{1,90}$/.test(eventId);
 const {result}=useApi<Highlight|null>(
  finished&&validId?`/api/highlights/${sport}/${encodeURIComponent(eventId)}`:null,
  600000
 );
 const clip=result?.data;
 if(!finished||!validId||!clip||!SAFE_VIDEO.test(clip.video_id))return null;
 const id=clip.video_id;
 return <section class="sport-match-highlights" aria-label="Resumen oficial del partido">
  <div class="sport-match-highlights-title">
    <strong>▶ Highlights</strong><small>{clip.channel} · resumen del encuentro</small>
  </div>
  <div class="sport-match-highlights-frame">
   {playing ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
     loading="lazy" allowFullScreen
     title={`Resumen: ${clip.title}`}
     referrerPolicy="strict-origin-when-cross-origin"
     allow="encrypted-media; picture-in-picture; web-share; fullscreen"/>
   : <button type="button" class="sport-highlights-play"
       onClick={()=>setPlaying(true)} aria-label={`Reproducir: ${clip.title}`}>
       {!posterFailed && <img
         src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
         loading="lazy" decoding="async" alt=""
         onError={()=>setPosterFailed(true)}/>}
       <span class="sport-highlights-play-icon" aria-hidden="true">▶</span>
     </button>}
  </div>
  <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank"
     rel="noopener noreferrer" class="sport-highlights-credit">
    Ver en YouTube ↗
  </a>
 </section>;
}
