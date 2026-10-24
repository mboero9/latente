/**
 * Official viewing options, scoped to the named market and sport.
 * Local rights are only included where a league/operator source documents them;
 * no source here is proof of availability for an individual fixture.
 * Reviewed 2026-10-22. Do not use third-party unlicensed stream indexes.
 */
export type OfficialChannel = {
  name: string; url: string; coverage: string; logoDomain?: string;
  evidence?: string;
};
export type OfficialMarket = Record<string, OfficialChannel[]>;
const item=(name:string,url:string,coverage:string,logoDomain?:string,evidence?:string):OfficialChannel=>
  ({name,url,coverage,logoDomain,evidence});
const uefa="https://www.uefa.com/uefachampionsleague/news/0253-0d82037aaedd-f371c464f919-1000--where-to-watch-the-uefa-champions-league-tv-broadcast-partners-streams/";
const atp="https://www.atptour.com/en/tournaments/tv-schedule";
const nba="https://www.nba.com/news/how-to-watch-games-2026-27-season";
const argentina="https://www.ligaprofesional.ar/notas/primera/2026/10/19/dias-y-horarios-de-la-fecha-14/";
const brasil="https://www.cbf.com.br/futebol-brasileiro/noticias/supercopa-masculino/a/cbf-fecha-parceria-de-transmissao-com-o-uol";
const prem="https://www.premierleague.com/en/about/faq/broadcast";
const liga="https://www.dazn.com/es-ES/help/articles/38260730062621-laliga-2026-2027-en-dazn-todo-lo-que-necesitas-saber";
const bundes="https://www.bundesliga.com/de/bundesliga/info/tv-plan";
const france="https://ligue1.com/fr/articles/l1_article_5623-";
const lp=item("NBA League Pass","https://www.nba.com/watch/league-pass-stream/","Partidos sujetos a bloqueos locales y disponibilidad territorial","nba.com",nba);
const tv=item("Tennis TV · ATP","https://www.tennistv.com/","Streaming oficial del circuito ATP; no incluye todos los Grand Slam","tennistv.com",atp);
export const PRIORITY_OFFICIALS: Record<string,OfficialMarket> = {
 AR:{
  argentina:[
   item("TNT Sports Argentina","https://tntsports.com.ar/","Liga Profesional 2026 · partidos asignados a TNT Sports","tntsports.com.ar",argentina),
   item("ESPN Premium","https://www.espn.com.ar/","Liga Profesional 2026 · encuentros asignados a ESPN Premium","espn.com.ar",argentina),
   item("TyC Sports Play","https://play.tycsports.com/","Copa Argentina y torneos según programación","tycsports.com",argentina),
  ],
  champions:[item("ESPN · Disney+","https://www.disneyplus.com/es-ar","Socio oficial de la UEFA Champions League en Argentina","disneyplus.com",uefa)],
  tennis:[tv,item("ESPN · Disney+","https://www.disneyplus.com/es-ar","ATP Tour en Latinoamérica; revisar el cuadro y el torneo","disneyplus.com",atp)],
  nba:[item("ESPN · Disney+","https://www.disneyplus.com/es-ar","Partidos de NBA seleccionados en Argentina","disneyplus.com",nba),lp],
 },
 BR:{
  brasileirao:[
   item("Premiere / SporTV","https://globoplay.globo.com/","Série A 2026 · partidos de Globo y SporTV según jornada","globoplay.globo.com",brasil),
   item("Globo / GE TV","https://ge.globo.com/","Série A 2026 · transmisiones del grupo Globo","ge.globo.com",brasil),
   item("Record","https://record.r7.com/","Série A 2026 · partidos de televisión abierta","record.r7.com",brasil),
   item("CazéTV","https://www.youtube.com/@CazeTV","Partidos seleccionados de Série A 2026 en su canal oficial","youtube.com",brasil),
   item("Prime Video","https://www.primevideo.com/","Partidos de Série A 2026 con derechos propios","primevideo.com",brasil),
  ],
  nba:[lp],
 },
 US:{
  nba:[
   item("ESPN / ABC","https://www.espn.com/watch/","NBA 2026/27 · partidos nacionales ESPN y ABC","espn.com",nba),
   item("NBC / Peacock","https://www.peacocktv.com/sports/nba","NBA 2026/27 · encuentros de NBC/Peacock","peacocktv.com",nba),
   item("Prime Video","https://www.primevideo.com/","NBA 2026/27 · juegos exclusivos y playoffs seleccionados","primevideo.com",nba),
   lp,
  ],
  nfl:[
   item("NFL · Ways to Watch","https://www.nfl.com/ways-to-watch/","CBS, FOX, NBC, ESPN, Prime Video y otras señales según partido","nfl.com"),
   item("NFL+","https://www.nfl.com/plus/","Acceso oficial según modalidad y territorio","nfl.com"),
  ],
  mlb:[
   item("MLB.TV","https://www.mlb.com/live-stream-games/","Partidos fuera del mercado local; se aplican bloqueos","mlb.com"),
   item("Apple TV · Friday Night Baseball","https://tv.apple.com/","Partidos de viernes con derechos de Apple TV","tv.apple.com"),
   item("Peacock / NBC","https://www.peacocktv.com/sports/mlb","Encuentros seleccionados de MLB según calendario","peacocktv.com"),
  ],
  nhl:[item("NHL · Cómo mirar","https://www.nhl.com/info/how-to-watch-and-stream-nhl-games","ESPN/ABC, TNT y socios locales; consultar mercado de cada equipo","nhl.com")],
  tennis:[tv,item("Tennis Channel","https://www.tennischannel.com/","ATP Tour en Estados Unidos según calendario","tennischannel.com",atp)],
 },
 MX:{
  champions:[item("Max","https://www.max.com/mx/es","UEFA Champions League según calendario","max.com",uefa),
    item("FOX Sports","https://www.foxsports.com.mx/","UEFA Champions League según programación","foxsports.com.mx",uefa)],
  tennis:[tv,item("ESPN · Disney+","https://www.disneyplus.com/es-mx","ATP Tour Latinoamérica; ver horarios locales","disneyplus.com",atp)],
  nba:[lp],
  mlb:[item("MLB.TV","https://www.mlb.com/live-stream-games/","Servicio oficial con bloqueos según partido","mlb.com")],
 },
 ES:{
  laliga:[item("Movistar Plus+","https://www.movistarplus.es/","LaLiga EA Sports · encuentros según la jornada","movistarplus.es",liga),
    item("DAZN","https://www.dazn.com/es-ES/","LaLiga 2026/27 · partidos asignados a DAZN","dazn.com",liga)],
  tennis:[tv,item("Movistar Plus+","https://www.movistarplus.es/","ATP Tour · señal local según el torneo","movistarplus.es",atp)],
  nba:[lp],
  f1:[item("DAZN F1","https://www.dazn.com/es-ES/","Cobertura F1 en España según paquete","dazn.com")],
 },
 GB:{
  "premier-league":[
   item("Sky Sports","https://www.skysports.com/football","Premier League 2026/27 · partidos de Sky Sports","skysports.com",prem),
   item("TNT Sports","https://www.tntsports.co.uk/","Premier League 2026/27 · partidos de TNT","tntsports.co.uk",prem),
   item("BBC Sport","https://www.bbc.com/sport/football","Resúmenes oficiales, no todos los partidos en directo","bbc.com",prem),
  ],
  tennis:[tv,item("Sky Sports Tennis","https://www.skysports.com/tennis","ATP Tour y torneos contratados","skysports.com",atp)],
  nfl:[item("NFL Game Pass · DAZN","https://www.dazn.com/","Acceso internacional con restricciones locales","dazn.com")],
 },
 IT:{
  "serie-a":[item("Lega Serie A · broadcasters","https://www.legaseriea.it/","Consultar operador y programación de Serie A en Italia","legaseriea.it")],
  champions:[item("Sky Sport / NOW","https://www.sky.it/","Socio UEFA Champions League","sky.it",uefa),
   item("Prime Video","https://www.primevideo.com/","Encuentros seleccionados de Champions","primevideo.com",uefa)],
  tennis:[tv,item("Sky Sport Tennis","https://www.sky.it/","ATP Tour según calendario de Sky Italia","sky.it",atp)],
  f1:[item("Sky Sport F1","https://www.sky.it/sport/formula1","Transmisiones italianas contratadas","sky.it")],
 },
 FR:{
  ligue1:[item("Ligue 1+","https://ligue1.com/fr/offres-ligue1plus","Plataforma oficial con la Ligue 1 2026/27","ligue1.com",france)],
  champions:[item("Canal+","https://www.canalplus.com/","Titular UEFA Champions League para Francia","canalplus.com",uefa)],
  tennis:[tv,item("Eurosport France","https://www.eurosport.fr/","ATP Tour en Francia según torneo","eurosport.fr",atp)],
 },
 DE:{
  bundesliga:[
   item("Sky Sport / WOW","https://www.sky.de/","Bundesliga 2026/27 · encuentros de Sky según fecha","sky.de",bundes),
   item("DAZN","https://www.dazn.com/de-DE/","Bundesliga 2026/27 · encuentros de DAZN según fecha","dazn.com",bundes),
  ],
  champions:[item("DAZN","https://www.dazn.com/de-DE/","Socio UEFA Champions League","dazn.com",uefa),
    item("Prime Video","https://www.primevideo.com/","Partidos seleccionados Champions","primevideo.com",uefa)],
  tennis:[tv,item("Sky Sport Tennis","https://www.sky.de/","ATP Tour Alemania","sky.de",atp)],
 },
 CA:{
  tennis:[tv,item("TSN","https://www.tsn.ca/","ATP Tour · derechos en Canadá según torneo","tsn.ca",atp)],
  nba:[lp],
 },
 AU:{
  tennis:[tv,item("beIN SPORTS Australia","https://www.beinsports.com/en-au","ATP Tour según torneo","beinsports.com",atp)],
 },
};
export function priorityOfficialChannels(country:string,category:string):OfficialChannel[] {
  return PRIORITY_OFFICIALS[country]?.[category] || [];
}


/**
 * Map football fixtures to a rights category, not directly to a streaming brand.
 * League IDs are API-Football IDs; names only support renamed competitions.
 * Unknown tournaments intentionally remain unmapped.
 */
export function footballBroadcastCategory(
  fixture: { league_id:number; league?:{name?:string;country?:string}|null },
): string|null {
  const mapped:Record<number,string> = {
    128:"argentina", 129:"argentina", 130:"argentina",
    71:"brasileirao", 2:"champions", 3:"europa-league",
    11:"sudamericana", 13:"libertadores", 140:"laliga",
    39:"premier-league", 135:"serie-a", 78:"bundesliga", 61:"ligue1",
    253:"mls", 1:"mundial", 9:"copa-america", 848:"europa-league",
  };
  if (mapped[fixture.league_id]) return mapped[fixture.league_id];
  const name=(fixture.league?.name||"").toLowerCase();
  if (/copa argentina|primera nacional|liga profesional/.test(name)) return "argentina";
  if (/brasileir[aã]o|brasileiro s[eé]rie a/.test(name)) return "brasileirao";
  if (/sudamericana|recopa sudamericana/.test(name)) return "sudamericana";
  if (/libertadores/.test(name)) return "libertadores";
  if (/champions league/.test(name) && !/afc|concacaf|caf|ofc/.test(name)) return "champions";
  if (/europa league|conference league/.test(name)) return "europa-league";
  if (/premier league/.test(name) && /england|inglaterra/i.test(fixture.league?.country||"")) return "premier-league";
  if (/laliga|la liga|primera divisi[oó]n.*espa[nñ]a/.test(name)) return "laliga";
  if (/bundesliga/.test(name)) return "bundesliga";
  if (/ligue 1/.test(name)) return "ligue1";
  if (/serie a/.test(name) && /italy|italia/i.test(fixture.league?.country||"")) return "serie-a";
  if (/mls|major league soccer/.test(name)) return "mls";
  if (/copa am[eé]rica/.test(name)) return "copa-america";
  if (/world cup|copa mundial/.test(name)) return "mundial";
  return null;
}
