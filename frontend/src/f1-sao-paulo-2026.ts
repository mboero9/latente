/** Datos publicados del GP de São Paulo 2026; no son un feed live.
 * Fuente: F1 (Q1/Q2/Q3) y grilla provisional tras sanciones, 07 Nov 2026.
 * Actualizar desde la FIA si hay penalizaciones o cambios posteriores.
 */
export const SAO_PAULO_QUALY_PUBLISHED_AT=Date.parse("2026-11-07T20:40:00Z");
export const SAO_PAULO_QUALY_SOURCE="https://www.formula1.com/en/latest/article/norris-beats-russell-to-pole-position-in-dramatic-rain-affected-sao-paolo-qualifying.2V60rhlQjdS5my1uFrOKUH";
export const SAO_PAULO_GRID_SOURCE="https://espanol.motorsport.com/f1/news/parrilla-salida-gp-sao-paulo-brasil-2026-colapinto-checo-perez/10872714/";
type DriverResult={rank:number;driver:string;team:string;lap_time:string|null;qualifying_position:number};
export const SAO_PAULO_QUALY:DriverResult[]=[
  [1,"Lando Norris","McLaren","1:27.470"],
  [2,"George Russell","Mercedes","1:27.674"],
  [3,"Kimi Antonelli","Mercedes","1:28.095"],
  [4,"Charles Leclerc","Ferrari","1:28.289"],
  [5,"Liam Lawson","Racing Bulls","1:28.321"],
  [6,"Nico Hulkenberg","Audi","1:28.668"],
  [7,"Isack Hadjar","Red Bull","1:28.763"],
  [8,"Oliver Bearman","Haas","1:29.831"],
  [9,"Fernando Alonso","Aston Martin","1:30.311"],
  [10,"Alex Albon","Williams","1:30.456"],
  [11,"Lewis Hamilton","Ferrari","1:30.001"],
  [12,"Oscar Piastri","McLaren","1:30.369"],
  [13,"Rafael Camara","Haas","1:31.515"],
  [14,"Arvid Lindblad","Racing Bulls","1:31.687"],
  [15,"Carlos Sainz","Williams","1:31.785"],
  [16,"Max Verstappen","Red Bull",null],
  [17,"Franco Colapinto","Alpine","1:33.327"],
  [18,"Pierre Gasly","Alpine","1:33.449"],
  [19,"Lance Stroll","Aston Martin","1:33.653"],
  [20,"Valtteri Bottas","Cadillac","1:33.774"],
  [21,"Sergio Perez","Cadillac","1:34.509"],
  [22,"Gabriel Bortoleto","Audi","1:41.564"],
].map(([rank,driver,team,lap_time])=>({
  rank:Number(rank),driver:String(driver),team:String(team),
  lap_time:lap_time===null?null:String(lap_time),qualifying_position:Number(rank),
}));
/** Grilla preliminar después de sanciones por cambios de unidades de potencia. */
const GRID_QUALY_ORDER=[1,3,5,6,7,8,2,9,10,12,13,14,15,4,17,18,19,20,22,16,21,11];
export const SAO_PAULO_GRID:DriverResult[]=GRID_QUALY_ORDER.map((qualyPosition,index)=>({
  ...SAO_PAULO_QUALY[qualyPosition-1],rank:index+1,
}));
