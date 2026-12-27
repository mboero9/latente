import { useState } from "preact/hooks";
import { nbaTeamByName, nbaTeamHref } from "./nba-team-links";
import { liveTeamLogos } from "./live-team-logos";
import "./team-mark.css";

const providers: Record<string,string> = {
  football: "football",
  nhl: "hockey", mlb: "baseball", nfl: "american-football",
  nba: "basketball", wnba: "basketball",
  basketball: "basketball", handball: "handball",
  volleyball: "volleyball", rugby: "rugby",
};
const allowed = new Set([
  "media.api-sports.io", "api.urba.org.ar", "a.espncdn.com", "a1.espncdn.com",
  "a2.espncdn.com", "cdn.espn.com", "cdn.nba.com",
  "upload.wikimedia.org", "static.flashscore.com",
  "www.thesportsdb.com", "r2.thesportsdb.com", "thesportsdb.com",
  "dle22gvyr6oyt.cloudfront.net",
]);

// The official URBA 2026 Top 14 file names are independently listed by
// backend/app/rugby_clubs.py. This name lookup also covers tables whose provider
// omits a logo or returns an unrelated numerical team_id.
// Keep exact names (including known short forms), never fuzzy guesses.
const URBA_CRESTS: Record<string,string> = {
  "hindu":"hindu", "los tilos":"lostilos",
  "la plata rugby club":"laplata", "la plata rc":"laplata",
  "sic":"sic", "san isidro club":"sic",
  "belgrano ac":"belgrano", "belgrano athletic":"belgrano",
  "belgrano athletic club":"belgrano",
  "casi":"casi", "club atletico san isidro":"casi",
  "cuba":"cuba", "club universitario de buenos aires":"cuba",
  "newman":"newman", "newman rc":"newman",
  "alumni":"alumni", "alumni rc":"alumni",
  "los matreros":"losmatreros", "los matreros rc":"losmatreros",
  "b a c r c":"bacrc", "bacrc":"bacrc",
  "buenos aires cricket rugby club":"bacrc",
  "buenos aires cricket and rugby club":"bacrc",
  "regatas bella vista":"regatasbellavista", "club regatas bella vista":"regatasbellavista",
  "champagnat":"champagnat", "club champagnat":"champagnat",
  "club atletico del rosario":"rosario", "atletico del rosario":"rosario",
  "atletico rosario":"rosario",
};
function normalizeRugbyName(name:string):string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
}
function urbaLogo(name:string):string|undefined {
  const file=URBA_CRESTS[normalizeRugbyName(name)];
  return file ? `https://api.urba.org.ar/img/clubs/${file}.png` : undefined;
}
// Direct assets verified on the eight 2026 teams' official competition page,
// NOT hand-drawn substitutes or lookalike crests.
// https://www.superrugbyamericas.com/equipos-3
const SUPER_RUGBY_AMERICAS_CRESTS: Record<string,string> = {
  "tarucas": "tarucas_-original-1.png",
  "dogos xv": "img_4804-1.png",
  "yacare xv": "yacarexv-1-1.png",
  "cobras brasil rugby": "155_logo-cobras-2024_cobras-amarelo-v.png",
  "selknam": "selknam-1.png",
  "pampas": "pampas_xv_logo-1.png",
  "penarol rugby": "l_af25ccf9-c195-42b1-906f-29fe2a174509_20250306033543830.png",
  "capibaras xv": "capibaras_xv_logo.png",
};
const EXTRA_VERIFIED_RUGBY_LOGOS: Record<string,string> = {
  // Commons identifies Club Universitario de Córdoba explicitly,
  // not Universitario de San Juan or football-only clubs.
  "universitario de cordoba": "https://commons.wikimedia.org/wiki/Special:FilePath/Universitario_cba_logo.svg",
  "club universitario de cordoba": "https://commons.wikimedia.org/wiki/Special:FilePath/Universitario_cba_logo.svg",
  // The French Wikipedia's club infobox links to the actual SVG image.
  // Avoid mistaking football teams for similarly named rugby clubs.
  "tucuman rugby": "https://upload.wikimedia.org/wikipedia/fr/thumb/8/80/Logo_Tucuman_Rugby_Club.svg/langfr-250px-Logo_Tucuman_Rugby_Club.svg.png",
  "tucuman rugby club": "https://upload.wikimedia.org/wikipedia/fr/thumb/8/80/Logo_Tucuman_Rugby_Club.svg/langfr-250px-Logo_Tucuman_Rugby_Club.svg.png",
};
function rugbyVerifiedLogo(name:string):string|undefined {
  const key=normalizeRugbyName(name);
  const sra=SUPER_RUGBY_AMERICAS_CRESTS[key];
  return sra ? `https://dle22gvyr6oyt.cloudfront.net/images/${sra}` :
    EXTRA_VERIFIED_RUGBY_LOGOS[key] || urbaLogo(name);
}

/** Use an official logo when available; initials are only the final fallback. */
export function TeamMark({name,logo,sport,teamId,fallback}:{
  name:string; logo?:string|null; sport?:string;
  teamId?:number|string|null; fallback?:string;
}) {
  const [failed,setFailed]=useState<{key:string;index:number}>({key:"",index:0});
  const nbaTeam=sport==="nba"?nbaTeamByName(name):undefined;
  // Prefer the verified URBA club crest to opaque provider URLs/IDs.
  let url: string|undefined = sport==="rugby" ? rugbyVerifiedLogo(name) : undefined;
  const verified=url;
  if (logo) {
    try {
      const parsed = new URL(logo);
      if (parsed.protocol === "https:" && allowed.has(parsed.hostname)) url=logo;
    } catch { /* malformed provider image */ }
  }
  const candidates=[verified,url,nbaTeam?.logo,...liveTeamLogos(sport||'',name)];
  // API-Sports documents stable numeric team IDs and hosted team image URLs.
  // These may still return 404; never show a broken-image symbol.
  if (sport && providers[sport] && teamId != null && /^\d+$/.test(String(teamId)))
    candidates.push(`https://media.api-sports.io/${providers[sport]}/teams/${teamId}.png`);
  const urls=[...new Set(candidates.filter(Boolean))];
  const key=JSON.stringify([sport,name,urls]);
  const index=failed.key===key ? failed.index : 0;
  url=urls[index];
  const initials=name.trim().split(/\s+/).slice(0,2).map(w=>w[0]?.toUpperCase()||"").join("") || "?";
  const visual=url?<img key={url} src={url} alt="" loading="lazy" referrerPolicy="no-referrer"
      onError={()=>setFailed({key,index:index+1})}/>:<span class="team-mark-placeholder" aria-hidden="true">{fallback||initials}</span>;
  if(nbaTeam)return <a class="team-mark nba-team-link" href={nbaTeamHref(nbaTeam.id)}
    aria-label={`Ver ficha completa de ${name}`} title={`Ver ficha completa de ${name}`}>{visual}</a>;
  return <span class="team-mark" title={url?name:`Identificador de ${name}; escudo no disponible`}>
    {visual}
  </span>;
}
