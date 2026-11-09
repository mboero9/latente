import { IdentityImage } from "./identity-image";
import { CLUBS_IMAGES, PLAYERS_IMAGES } from "./media-catalog";
import { HISTORIC_CUP_CRESTS, HISTORIC_EXTRA_PORTRAITS } from "./historic-extra-media";

/** Local portraits cover retired players as well as the modern API catalog. */
export function HistoricPlayerPortrait({name,playerId}:{
  name:string; playerId?:number;
}) {
  const initials=name.split(/\s+/).slice(0,2).map(part=>part[0] || "")
    .join("").toUpperCase();
  return <span class="historic-player-portrait" title={name}>
    <IdentityImage sources={[PLAYERS_IMAGES[name],HISTORIC_EXTRA_PORTRAITS[name],playerId?
      `https://media.api-sports.io/football/players/${playerId}.png`:undefined]}
      alt={`Foto de ${name}`} width={34} height={34}
      fallback={<span aria-hidden="true">{initials}</span>}/>
  </span>;
}

export function HistoricClubCrest({name,verifiedId,fallbackId}:{
  name:string; verifiedId?:number; fallbackId?:number;
}) {
  const id=verifiedId || fallbackId;
  const initials=name.trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase();
  return <span class="historic-club-crest" title={name}>
    <span class="team-mark">
      <IdentityImage sources={[CLUBS_IMAGES[name],HISTORIC_CUP_CRESTS[name],id?
        `https://media.api-sports.io/football/teams/${id}.png`:undefined]}
        width={29} height={29}
        fallback={<span class="team-mark-placeholder" aria-hidden="true">{initials}</span>}/>
    </span>
  </span>;
}
