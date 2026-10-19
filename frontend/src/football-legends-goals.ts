/** Editorial selections with verified uploads by the rights holders.
 * No video files are copied or re-hosted by Latente.
 * Pelé's 1958 goal features within FIFA's official Top 5 compilation.
 */
export type GoalVideo={name:string;title:string;description:string;publisher:string;
 youtubeId:string;sourceUrl:string;shortClipUrl?:string;playback?:"external"};
export const LEGEND_GOALS:Record<string,GoalVideo>={
 messi:{
  name:"Lionel Messi",
  title:"Messi vs Getafe · Copa del Rey 2007",
  description:"La corrida desde mitad de cancha contra Getafe.",
  publisher:"FC Barcelona · canal oficial",
  youtubeId:"_OlTuc_t_BY",
  sourceUrl:"https://www.youtube.com/watch?v=_OlTuc_t_BY",
  shortClipUrl:"https://www.fcbarcelona.com/en/videos/975522/60-best-goal-ever-gol-leo-messi-barca-getafe-5-2-copa-del-rei-20062007",
 },
 maradona:{
  name:"Diego Maradona",
  playback:"external", // FIFA blocks this upload in embedded players.
  title:"Maradona vs Inglaterra · México 1986",
  description:"El Gol del Siglo. Cuartos de final del Mundial de 1986.",
  publisher:"FIFA · canal oficial",
  youtubeId:"Da_CDPRG2j0",
  sourceUrl:"https://www.youtube.com/watch?v=Da_CDPRG2j0",
 },
 cristiano:{
  name:"Cristiano Ronaldo",
  title:"La chilena ante Juventus · Champions 2018",
  description:"Real Madrid 3-0 Juventus, ida de cuartos de la Champions 2017/18.",
  publisher:"Real Madrid · canal oficial",
  youtubeId:"c_JlCriK3fY",
  sourceUrl:"https://www.youtube.com/watch?v=c_JlCriK3fY",
 },
 pele:{
  name:"Pelé",
  playback:"external", // FIFA blocks this upload in embedded players.
  title:"Pelé vs Suecia · final del Mundial 1958",
  description:"Sombrero y volea: uno de los mejores goles del Mundial. Incluido en Top 5 oficial FIFA.",
  publisher:"FIFA · canal oficial",
  youtubeId:"bUTRZGCiiFs",
  sourceUrl:"https://www.youtube.com/watch?v=bUTRZGCiiFs",
 },
};
