/**
 * Editorial broadcaster marks: prefer verified full-size SVG and large PNG originals,
 * then existing self-hosted SVG. Unknown providers show initials until an
 * appropriate brand asset is sourced, not a tiny favicon stretched to 60px.
 */
// Verified broadcaster marks with scalable originals (Wikimedia Commons).
// Use these rather than upscaling 16–32 px favicon.ico files.
// SVG originals retain sharp edges at every DPR; large PNGs are 709–2453px.
const VERIFIED_HIGH_RES_LOGOS: {test:RegExp;path:string}[] = [
  {test:/\btelefe\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/f/f7/Televisi%C3%B3n_Federal_Logo.svg"},
  {test:/\btv\s+p[úu]blica\b|\bcanal\s*7\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/a/a5/TVP_-_Televisi%C3%B3n_P%C3%BAblica_%282021%29.svg"},
  {test:/\bdepor\s*tv\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/0/0c/Deportv.svg"},
  {test:/\beltrece\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/4/45/Eltrece_logotipo_2018.png"},
  {test:/\bel\s+nueve\b|\belnueve\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/archive/3/3a/20220427200017%21Canal_9_2015.png"},
  {test:/\bam[ée]rica\s*tv\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/c/c8/Am%C3%A9rica_TV_%28Nuevo_logo_Junio_2020%29.png"},
  {test:/\btv\s+brasil\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/b/b9/TV_Brasil_logo_2023.svg"},
  {test:/\bse[ñn]al\s+colombia\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/e/e0/Se%C3%B1al_Colombia_logo.svg"},
  {test:/\bcanal\s+once\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/a/a6/Logo_Canal_Once_M%C3%A9xico.svg"},
  {test:/\brtve\b|\btve\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/e/e7/TVE.svg"},
  {test:/\brtp\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/8/81/RTP_2026.svg"},
  {test:/\brai\s*sport\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/1/1c/Rai_Sport_HD_-_Logo_2023.svg"},
  {test:/\braiplay\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/6/6d/RaiPlay_2023_logo.svg"},
  {test:/\bpbs\b/i,path:"https://upload.wikimedia.org/wikipedia/commons/b/bb/PBS_%282025%29.svg"},
];
const SOURCE_LOGOS: {test:RegExp;path:string}[] = [
  {test:/\btelefe\b/i,path:"/watch-logos/telefe.svg"},
  {test:/\btnt\s+sports\b/i,path:"/watch-logos/tnt-sports.svg"},
  {test:/\bespn\s+premium\b/i,path:"/watch-logos/espn-premium.svg"},
  {test:/\btyc\s+sports\s+play\b/i,path:"/watch-logos/tyc-sports-play.svg"},
  {test:/\blpf\s+play\b/i,path:"/watch-logos/lpf-play.svg"},
  {test:/\bdazn\b/i,path:"/watch-logos/dazn.svg"},
  {test:/\bhbo\s*max\b/i,path:"/watch-logos/hbomax.svg"},
  {test:/\bmax\b/i,path:"/watch-logos/max.svg"},
  {test:/\bapple\s*tv\b|\bseason pass\b/i,path:"/watch-logos/appletv.svg"},
  {test:/\bparamount\s*\+/i,path:"/watch-logos/paramountplus.svg"},
    {test:/\bnba\b|\bleague pass\b/i,path:"/watch-logos/nba.svg"},
  {test:/\bnhl\b/i,path:"/watch-logos/nhl.svg"},
  {test:/\bmlb\b/i,path:"/watch-logos/mlb.svg"},
  {test:/\bsky\b|\bnow\b/i,path:"/watch-logos/sky.svg"},
  {test:/\bfifa\s*\+/i,path:"/watch-logos/fifa.svg"},
  {test:/\bufc\b/i,path:"/watch-logos/ufc.svg"},
  {test:/\bviaplay\b/i,path:"/watch-logos/viaplay.svg"},
  {test:/\bfox\b/i,path:"/watch-logos/fox.svg"},
  {test:/\bf1\s+tv\b|\bformula\s*1\b/i,path:"/sports/formula-one-logo.svg"},
];
// Generic media logos should not be substituted for specific broadcasters.
// For example a YouTube icon is not the logo of CazéTV.
export function localWatchLogo(name:string):string|null {
  return VERIFIED_HIGH_RES_LOGOS.find(({test})=>test.test(name))?.path ||
    SOURCE_LOGOS.find(({test})=>test.test(name))?.path || null;
}
export function officialWatchFavicon(url:string):string|null {
  try {
    const link = new URL(url);
    if (link.protocol!=="https:") return null;
    const host=link.hostname.toLowerCase();
    if (!host || /^(www\.)?(youtube\.com|youtu\.be|google\.com|google\.com\.ar)$/.test(host)) return null;
    return link.origin+"/favicon.ico";
  } catch { return null; }
}
export function watchLogoInitials(name:string):string {
  const filtered=name.replace(/[^\p{L}\p{N}]+/gu," ").trim().split(/\s+/u);
  if(!filtered.length||!filtered[0]) return "TV";
  return (filtered.length===1 ? filtered[0].slice(0,3) :
    filtered.slice(0,2).map(word=>word[0]).join("")).toLocaleUpperCase("es");
}
