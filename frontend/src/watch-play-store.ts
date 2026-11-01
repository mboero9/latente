/**
 * Enlaces comprobados en Google Play (noviembre de 2026). Un vínculo a
 * la tienda no demuestra derechos de transmisión de un evento.
 */
type StoreApp = { label: string; url: string };
const app=(label:string,id:string):StoreApp=>({
  label,url:`https://play.google.com/store/apps/details?id=${id}`
});
const TYC=app("TyC Sports Play","com.tycsportsplay.app");
const DAZN=app("DAZN","com.dazn");
const NBA=app("NBA","com.nbaimd.gametime.nba2011");
const F1=app("F1 TV","com.formulaone.production");
const DISNEY=app("Disney+","com.disney.disneyplus");
const DGO=app("DGO","com.directv.dtvlatam");
const ESPN=app("ESPN","com.espn.score_center");

export function playStoreForOperator(name:string,url:string):StoreApp|null {
  const n=name.toLowerCase(),u=url.toLowerCase();
  if (/tyc sports/.test(n)) return TYC;
  if (/disney/.test(n) || /disneyplus\.com/.test(u)) return DISNEY;
  if (/dazn/.test(n)) return DAZN;
  if (/nba league pass|nba · where to watch/.test(n) || /nba\.com\/watch/.test(u)) return NBA;
  if (/f1 tv|formula 1 · where to watch/.test(n) || /f1tv\.formula1\.com/.test(u)) return F1;
  if (/dgo|dsports|directv/.test(n) || /directvgo\.com/.test(u)) return DGO;
  if (/^espn\b/.test(n)) return ESPN;
  return null;
}

export const LUNA_SOCCER_PLAY={
  label:"Luna Soccer · resultados y estadísticas",
  url:"https://play.google.com/store/apps/details?id=com.lunasoccer.score",
} as const;

/** Búsqueda, NO una ficha de app identificada o avalada. */
export function playStoreSearch(name:string):string {
  return "https://play.google.com/store/search?q="+encodeURIComponent(name)+"&c=apps";
}
