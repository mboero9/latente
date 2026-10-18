import { useState } from "preact/hooks";
import { useApi } from "./api";
import type { Match } from "./types";
type Video={video_id:string;title:string;channel:string;published_at:string};
const FINISHED=new Set(["FT","AET","PEN"]);
const VIDEO_ID=/^[a-zA-Z0-9_-]{11}$/;

/** Privacy-enhanced YouTube embed, created only when the visitor clicks. */
export function MatchYoutubeHighlights({match}:{match:Match}){
 const [playing,setPlaying]=useState(false);
 const completed=FINISHED.has(match.status);
 const {result,loading}=useApi<Video|null>(
   completed?`/api/fixtures/${match.id}/highlights`:null,60000);
 if(!completed)return null;
 const video=result?.data;
 const id=video&&VIDEO_ID.test(video.video_id)?video.video_id:null;
 return <article class="panel match-youtube-highlights" aria-label="Resumen de goles de YouTube">
   <h2>▶ Resumen de goles</h2>
   {id && video ? <>
     <p class="updated">{video.title} · Fuente: {video.channel}</p>
     {playing ? <div class="match-youtube-player"><iframe
       title={`Resumen: ${match.home.name} vs. ${match.away.name}`}
       src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
       allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
       allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"/>
       </div> : <button type="button" class="youtube-play"
       onClick={()=>setPlaying(true)}>▶ Reproducir resumen</button>}
     <a class="youtube-source-link" href={`https://www.youtube.com/watch?v=${id}`}
       target="_blank" rel="noopener noreferrer">Abrir en YouTube ↗</a>
   </> : <p class="updated">{loading?"Comprobando si hay resumen…":
     "Aún no se encontró un resumen que coincida con este partido. Se revisan los canales disponibles cada 10 minutos."}</p>}
   <small class="updated">El video aparece solo si coinciden ambos clubes y la fecha.
     Su disponibilidad y reproducción dependen del canal de YouTube.</small>
 </article>;
}
