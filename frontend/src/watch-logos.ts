/**
 * Curated channel marks: self-hosted SVG first, then the provider's own site
 * favicon, then initials. Never use Google favicon services or pretend a
 * directory partner is confirmed as a broadcaster for a particular match.
 */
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
  return SOURCE_LOGOS.find(({test})=>test.test(name))?.path||null;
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
