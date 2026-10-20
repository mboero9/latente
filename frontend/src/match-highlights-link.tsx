import type { Match } from "./types";
import { fixtureHighlightsHref } from "./fixture-highlights";
import "./match-highlights.css";

/** Navigation only: the home never fetches a video or loads a YouTube player. */
export function MatchHighlightsLink({ match }: { match: Match }) {
  const href = fixtureHighlightsHref(match);
  if (!href) return null;
  return <div class="match-highlights-actions">
    <a class="match-highlights-link" href={href}
      aria-label={`Highlights del partido: ${match.home.name} contra ${match.away.name}`}
      title="Abrir los highlights del partido">
      <span aria-hidden="true">▶</span>
      <span>Highlights partido</span>
    </a>
  </div>;
}
