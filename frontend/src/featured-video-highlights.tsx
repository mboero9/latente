import { useApi } from "./api";

export type FeaturedVideo = {
  fixture_id: number;
  league: string;
  home: string;
  away: string;
  home_goals: number | null;
  away_goals: number | null;
  kickoff: string;
  video_id: string;
  title: string;
  channel: string;
  source_kind: "organizer" | "broadcaster";
  published_at: string;
};
const SAFE_VIDEO = /^[A-Za-z0-9_-]{11}$/;

/** A video-news style list, but only for recent major games with an actual
 * verified and persisted post-match highlight. Never add fake placeholders.
 * The click opens the original channel rather than autoplaying iframe embeds.
 */
export function FeaturedVideoHighlights() {
  const { result } = useApi<FeaturedVideo[]>("/api/highlights/featured", 120000);
  const videos = (result?.data || []).filter(video =>
    SAFE_VIDEO.test(video.video_id) &&
    Number.isInteger(video.fixture_id) && video.fixture_id > 0 &&
    video.title && video.channel
  ).slice(0, 3);
  if (!videos.length) return null;

  return <section class="featured-video-highlights" aria-label="Resúmenes en video de partidos importantes">
    <header class="featured-video-heading">
      <div>
        <span class="eyebrow">PARTIDOS IMPORTANTES</span>
        <h2>▶ Resúmenes destacados</h2>
      </div>
      <small>Videos verificados de canales oficiales y medios deportivos</small>
    </header>
    <div class="featured-video-list">
      {videos.map(video => {
        const youtube = `https://www.youtube.com/watch?v=${video.video_id}`;
        const score = video.home_goals == null || video.away_goals == null
          ? null : `${video.home_goals} – ${video.away_goals}`;
        return <article class="featured-video-card" key={video.fixture_id}>
          <a class="featured-video-poster" href={youtube} target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ver resumen de ${video.home} y ${video.away} en YouTube`}>
            <img src={`https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`}
              loading="lazy" decoding="async"
              alt={`Miniatura del resumen: ${video.home} contra ${video.away}`}/>
            <span class="featured-video-sticker">RESUMEN</span>
            <span class="featured-video-play" aria-hidden="true">▶</span>
            {score && <strong class="featured-video-score" aria-label="Resultado final">{score}</strong>}
          </a>
          <div class="featured-video-info">
            <span class="featured-video-league">{video.league}</span>
            <a href={youtube} target="_blank" rel="noopener noreferrer"
              class="featured-video-title" data-no-translate>
              {video.title}
            </a>
            <strong class="featured-video-fixture">{video.home} – {video.away}</strong>
            <span class="featured-video-credit">{video.channel} · YouTube</span>
            <a class="featured-video-match-link" href={`#/match/${video.fixture_id}`}>
              Ver partido y estadísticas ↗
            </a>
          </div>
        </article>;
      })}
    </div>
  </section>;
}
