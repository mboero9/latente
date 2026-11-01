/** Local wordmarks for the Argentine broadcast directory.
 * All files are served by Latente, so no Google favicon/CSP dependency.
 * Unknown providers use a styled text mark, never a broken remote image.
 */
const SOURCE_LOGOS=[
  {test:/\btnt\s+sports\b/i,path:"/watch-logos/tnt-sports.svg"},
  {test:/\bespn\s+premium\b/i,path:"/watch-logos/espn-premium.svg"},
  {test:/\btyc\s+sports\s+play\b/i,path:"/watch-logos/tyc-sports-play.svg"},
  {test:/\blpf\s+play\b/i,path:"/watch-logos/lpf-play.svg"},
] as const;

export function localWatchLogo(name:string):string|null {
  return SOURCE_LOGOS.find(({test})=>test.test(name))?.path||null;
}

export function watchLogoInitials(name:string):string {
  const filtered=name.replace(/[^\p{L}\p{N}]+/gu," ").trim().split(/\s+/u);
  if(!filtered.length||!filtered[0]) return "TV";
  return (filtered.length===1 ? filtered[0].slice(0,3) :
    filtered.slice(0,2).map(word=>word[0]).join("")).toLocaleUpperCase("es");
}
