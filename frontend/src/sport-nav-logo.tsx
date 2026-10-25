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
  boxing:{local:"/logos/wbc.png",remote:"https://wbcboxing.com/wp-content/uploads/wbclogo-1.png"},
  handball:{local:"/sports/ihf.png",remote:"https://www.ihf.info/themes/ihf_theme/assets/img/logo.png"},
  volleyball:{local:"/sports/fivb.svg",remote:"https://www.fivb.com/wp-content/uploads/2023/09/logotipo_FIVB.svg"},
  motogp:{local:"/sports/motogp.svg",remote:"https://commons.wikimedia.org/wiki/Special:FilePath/MotoGP_logo_%282024%29.svg"},
  tennis:{local:"/sports/world-tennis.svg",remote:"https://itftennis-ep.azureedge.net/media/assets/images/world_tennis_logo.svg"},
  golf:{local:"/logos/golf-igf.jpg",remote:"https://www.paralympic.org/sites/default/files/styles/large_original/public/images/151218142537909_IGF_RGB.jpg?itok=-uZtDZdy"},
};
export function SportNavLogo({slug,fallback}:{slug:string;fallback:string}) {
  const [failed,setFailed]=useState(false);
  const [mlsBackup,setMlsBackup]=useState(false);
  const [externalBackup,setExternalBackup]=useState(false);
  // Original, independent rugby ball: no World Rugby trademark or CDN.
  if(slug==="rugby")return <svg class="sport-nav-ball" xmlns="http://www.w3.org/2000/svg"
    width="28" height="22" viewBox="0 0 36 26" role="img" aria-label="Pelota de rugby">
    <path d="M3 21C4 11 15 3 33 4 32 16 20 25 3 21Z"
      fill="#bf7441" stroke="#52301d" stroke-width="1.6"/>
    <path d="M7 19C14 12 22 8 29 7" fill="none" stroke="#fff" stroke-width="1.9"/>
    <path d="M12 13l3.2 4m1.7-7l3.2 4m1.7-7l3 4" stroke="#fff"
      stroke-width="1.6" stroke-linecap="round"/>
  </svg>;
  // If both official image sources fail, keep a legible WBC wordmark.
  if(slug==="boxing"&&failed)return <span class="sport-boxing-logo" aria-label="World Boxing Council">WBC</span>;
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

