import { useEffect, useRef, useState } from "preact/hooks";
import { useApi } from "./api";
import type { Match } from "./types";
import { availableRecap, VIDEO_ID, type RecapVideo } from "./recap-candidates";
import { observeYoutubePlayback } from "./youtube-playback";
const FINISHED = new Set(["FT","AET","PEN"]);

/** Match-detail-only YouTube recap. Only verified, fixture-specific videos
 * persisted in PostgreSQL can render an actual poster and player.
 * The highlights link opens the embedded player directly. Other match visits
 * keep the poster until Play; neither path enables autoplay.
 */
export function MatchYoutubeHighlights({match}:{match:Match}) {
  // Visiting a finished match through "Highlights partido" opens the
  // verified iframe immediately, but never auto-plays copyrighted content.
  const requested = location.hash === `#/match/${match.id}/highlights`;
  const [playing,setPlaying] = useState(false);
  const [posterFailed,setPosterFailed] = useState(false);
  const [rejectedVideos,setRejectedVideos] = useState<string[]>([]);
  const completed = FINISHED.has(match.status);
  const player = useRef<HTMLIFrameElement|null>(null);
  const recap = useRef<HTMLElement|null>(null);
  const scrolled = useRef<number|null>(null);
  const {result,loading,error} = useApi<RecapVideo|null>(
    completed ? `/api/fixtures/${match.id}/highlights` : null,60000
  );
  useEffect(() => {
    if (!completed || loading || !requested || scrolled.current === match.id) return;
    const frame = requestAnimationFrame(() => {
      const target = recap.current;
      if (!target) return;
      target.scrollIntoView({block:"start", behavior:"auto"});
      scrolled.current = match.id;
    });
    return () => cancelAnimationFrame(frame);
  }, [match.id, completed, loading, requested]);
  const video = availableRecap(result?.data,rejectedVideos);
  const id = video && VIDEO_ID.test(video.video_id) ? video.video_id : null;
  const showPlayer = completed && !!id && (requested || playing);
  // YouTube's regional rights vary by viewer: keep a verified backup handy.
  const alternative = id ? availableRecap(result?.data,[...rejectedVideos,id]) : null;
  const tryNextRecap = () => {
    if (!id) return;
    setRejectedVideos(previous => previous.includes(id) ? previous : [...previous,id]);
    setPlaying(false);
    setPosterFailed(false);
  };
  useEffect(() => {
    if (!showPlayer || !id || !player.current) return;
    return observeYoutubePlayback(player.current,id,(code) => {
      // The iframe API reports removed, region-blocked and non-embeddable
      // videos via these error codes. Never leave a failed player on screen.
      if ([2,5,100,101,150,153].includes(code)) tryNextRecap();
    });
  }, [id,showPlayer]);
  if (!completed) return null;

  const rejected = !!result?.data && !video && rejectedVideos.length > 0;
  const originalId = result?.data && VIDEO_ID.test(result.data.video_id)
    ? result.data.video_id : null;
  const score = match.home_goals !== null && match.away_goals !== null
    ? `${match.home_goals} – ${match.away_goals}` : null;
  // This external search is clearly distinct from a verified clip.
  const fixtureDay = match.kickoff ? new Date(match.kickoff).toISOString().slice(0,10) : "";
  const query = [match.home.name,match.away.name,match.league.name,fixtureDay,
    "resumen goles highlights"].filter(Boolean).join(" ");
  const youtubeSearch = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

  return <article id="match-highlights" ref={recap} class="panel match-youtube-highlights" aria-label="Resumen de goles">
    <h2>▶ Resumen de goles</h2>
    {id && video ? <div class="match-youtube-verified">
      <div class="match-youtube-player">
        {showPlayer ? <iframe key={id} ref={player}
          title={`Resumen: ${match.home.name} vs. ${match.away.name}`}
          src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`}
          allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"/>
        : <button type="button" class="youtube-poster" onClick={()=>setPlaying(true)}
            aria-label={`Reproducir resumen de ${match.home.name} y ${match.away.name}`}>
          {!posterFailed && <img loading="lazy" decoding="async"
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            onError={()=>setPosterFailed(true)}
            alt={`Miniatura de ${match.home.name} contra ${match.away.name}`}/>}
          <span class="match-youtube-poster-badge">RESUMEN</span>
          <span class="youtube-poster-play" aria-hidden="true">▶</span>
          {score && <strong class="match-youtube-score">{score}</strong>}
        </button>}
      </div>
      <div class="match-youtube-video-copy">
        <strong class="match-youtube-video-title" data-no-translate>{video.title}</strong>
        <span class="match-youtube-fixture">
          <span data-no-translate>{match.home.name}</span> – <span data-no-translate>{match.away.name}</span> · {match.league.name}
        </span>
        <small class="updated"><span>Fuente:</span> {video.channel}
          {video.source_kind==="organizer" ? <span> · canal del organizador</span>
            : <span> · medio deportivo verificado</span>}
        </small>
        <div class="match-youtube-backups">
          <button type="button" class="match-youtube-next" onClick={tryNextRecap}>
            {alternative ? "▶ No se ve: probar otro video" : "⚠️ Este video no se ve"}
          </button>
          <a class="youtube-source-link" href={`https://www.youtube.com/watch?v=${id}`}
            target="_blank" rel="noopener noreferrer">Ver video original en YouTube ↗</a>
          <a class="youtube-source-link" href={youtubeSearch}
            target="_blank" rel="noopener noreferrer">Buscar más resúmenes ↗</a>
        </div>
        {rejectedVideos.length>0 && <small class="updated" role="status">
          El video anterior no pudo reproducirse aquí; se mostró otra opción si había una verificada.
        </small>}
        {showPlayer && <small class="updated" role="status">
          Si YouTube indica que el video está bloqueado en tu país,
          usá “No se ve” para cambiarlo u obtener una búsqueda alternativa.
        </small>}
      </div>
    </div> : <div class="match-youtube-unavailable">
      <p class="updated">{loading ? "Comprobando si se publicó el resumen…" :
        error ? "No pudimos consultar los resúmenes en este momento." :
        rejected ? "YouTube no permite reproducir aquí los resúmenes disponibles para este partido. Puede haber restricciones de país o de reproducción en otras páginas." :
        "Todavía no hay un resumen verificado para este partido. Aparecerá cuando encontremos un video del encuentro en los canales disponibles."}</p>
      {rejected && originalId && <a class="youtube-source-link"
        href={`https://www.youtube.com/watch?v=${originalId}`}
        target="_blank" rel="noopener noreferrer">Abrir el video original en YouTube ↗</a>}
      <a class="match-youtube-search-action" href={youtubeSearch}
        target="_blank" rel="noopener noreferrer">
        ▶ Buscar resumen de este partido en YouTube ↗
      </a>
    </div>}
    <small class="updated match-youtube-disclaimer">
      Solo se asocian videos que coincidan con ambos equipos, la competición
      y la fecha del encuentro. La reproducción depende de los derechos del canal y YouTube.
    </small>
  </article>;
}
