import { useState } from "preact/hooks";

/** Editorial identification of the competition or its governing body.
 * These are verified Wikimedia Commons file names; logos are trademarks,
 * not claims of sponsorship or commercial licensing. Generic sport categories
 * without a universal brand fall back to their familiar sport pictogram.
 * When the external asset is unavailable, the label remains accessible.
 */
const SPORT_LOGOS: Record<string,{file:string;kind:"shield"|"wide"|"tall";label:string}> = {
  nba: {file:"National Basketball Association logo 2017-present.svg",kind:"tall",label:"NBA"},
  mls: {file:"Major League Soccer logo.svg",kind:"shield",label:"Major League Soccer"},
  f1: {file:"Formula One logo.svg",kind:"wide",label:"Fórmula 1"},
  motogp: {file:"MotoGP logo (2024).svg",kind:"wide",label:"MotoGP"},
  tennis: {file:"World tennis logo.svg",kind:"wide",label:"World Tennis (ex ITF)"},
  golf: {file:"International Golf Federation logo.svg",kind:"wide",label:"Federación Internacional de Golf (IGF)"},
  badminton: {file:"2012 BWF logo.svg",kind:"wide",label:"Badminton World Federation (BWF)"},
  nfl: {file:"NFL wordmark logo 2008.svg",kind:"shield",label:"NFL"},
  nhl: {file:"National Hockey League shield.svg",kind:"shield",label:"NHL"},
  mma: {file:"UFC logo",kind:"wide",label:"UFC · MMA"},
  boxing: {file:"",kind:"shield",label:"World Boxing Council (WBC)"},
  mlb: {file:"Major League Baseball logo.svg",kind:"wide",label:"MLB"},
  wnba: {file:"WNBA logo.png",kind:"wide",label:"WNBA"},
  cricket: {file:"ICC logo (2026).svg",kind:"wide",label:"Consejo Internacional de Cricket"},
  handball: {file:"Internationalen Handballföderation.png",kind:"shield",label:"Federación Internacional de Handball"},
  volleyball: {file:"Fédération Internationale de Volleyball logo.svg",kind:"wide",label:"Federación Internacional de Vóley"},
};

/** Current primary brands are copied to /public/logos during the production build.
 * Remote originals are fallbacks if an asset could not be cached.
 */
const PREFERRED_LOGOS: Record<string,{local:string;remote:string}> = {
  badminton:{local:"/sports/bwf.svg",remote:"https://bwfbadminton.com/wp-content/plugins/bwf-menu-system/images/logo-bwf-rgb.svg"},
  handball:{local:"/sports/ihf.png",remote:"https://www.ihf.info/themes/ihf_theme/assets/img/logo.png"},
  volleyball:{local:"/sports/fivb.svg",remote:"https://www.fivb.com/wp-content/uploads/2023/09/logotipo_FIVB.svg"},
  motogp:{local:"/sports/motogp.svg",remote:"https://commons.wikimedia.org/wiki/Special:FilePath/MotoGP_logo_%282024%29.svg"},
  tennis:{local:"/sports/world-tennis.svg",remote:"https://itftennis-ep.azureedge.net/media/assets/images/world_tennis_logo.svg"},
  golf:{local:"/logos/golf-igf.jpg",remote:"https://www.paralympic.org/sites/default/files/styles/large_original/public/images/151218142537909_IGF_RGB.jpg?itok=-uZtDZdy"},
};
// Compact rendering of the WBC-inspired badge approved for Latente's navigation.
const WBC_BADGE_PNG = "data:image/png;base64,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";

export function SportNavLogo({slug,fallback}:{slug:string;fallback:string}) {
  const [failed,setFailed]=useState(false);
  const [mlsBackup,setMlsBackup]=useState(false);
  const [externalBackup,setExternalBackup]=useState(false);
  // CAH: emblema institucional de hockey sobre césped, no el de NHL.
  if(slug==="hockey")return failed
    ? <span class="sport-nav-pictogram" aria-hidden="true">{fallback}</span>
    : <img class="sport-nav-logo sport-nav-logo--hockey" src="https://media.giphy.com/avatars/argfieldhockey/Nwkbm0bsBVqg.png"
        alt="Escudo CAH" title="Confederación Argentina de Hockey" width="25" height="25"
        loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>;
  // Clear rugby-ball silhouette designed for Latente; locally served, no external CDN.
  if(slug==="rugby")return <img class="sport-nav-logo sport-nav-logo--rugby" src="/sports/rugby-ball-latente.svg" alt="Pelota de rugby" width="28" height="24" loading="lazy" decoding="async"/>;
  // Pala y pelota dibujadas para Latente: el logo de la FIP necesita su permiso escrito.
  if(slug==="padel")return <img class="sport-nav-logo sport-nav-logo--padel" src="/sports/padel-latente.svg" alt="" title="Pádel" width="26" height="26" loading="lazy" decoding="async"/>;
  // The locally bundled, transparent WBC editorial badge never depends on a CDN.
  if(slug==="boxing")return failed
    ? <span class="sport-boxing-logo" aria-label="World Boxing Council">WBC</span>
    : <img class="sport-nav-logo sport-nav-logo--boxing" src={WBC_BADGE_PNG}
        alt="WBC" title="World Boxing Council (WBC)" width="32" height="28"
        loading="lazy" decoding="async" onError={()=>setFailed(true)}/>;
  const item=SPORT_LOGOS[slug];
  if(!item||failed) return <span class="sport-nav-pictogram" aria-hidden="true">{fallback}</span>;
  // Same MLS crest as the provider's league table, with verified Commons fallback.
  const commons=`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(item.file)}`;
  const preferred=PREFERRED_LOGOS[slug];
  const url=preferred ? (externalBackup ? preferred.remote : preferred.local)
    : slug==="mma" ? "https://a.espncdn.com/i/teamlogos/leagues/500/ufc.png"
    : slug==="mls"&&!mlsBackup
      ? "https://media.api-sports.io/football/leagues/253.png" : commons;
  return <img class={`sport-nav-logo sport-nav-logo--${item.kind} sport-nav-logo--${slug}${preferred?" sport-nav-logo--local":""}`}
    src={url} alt="" title={item.label} width="26" height="24"
    loading="lazy" decoding="async" referrerPolicy="no-referrer"
    onError={()=>{if(preferred&&!externalBackup)setExternalBackup(true);else if(slug==="mls"&&!mlsBackup)setMlsBackup(true);else setFailed(true);}}/>;
}

