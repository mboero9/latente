import "./poker-hub.css";
import { useState } from "preact/hooks";
const circuitLogos = {
  WPT: "wpt",
  EPT: "ept",
  Triton: "triton",
  CAP: "cap",
  "PokerStars Open": "pokerstars-open",
} as const;

type Circuit = keyof typeof circuitLogos;

function CircuitLogo({ circuit }: { circuit: Circuit }) {
  return <img class="poker-circuit-logo" src={`/sports/poker/${circuitLogos[circuit]}.webp`}
    alt="" width="120" height="52" decoding="async" />;
}

function playerCircuit(event: string): Circuit | undefined {
  return (Object.keys(circuitLogos) as Circuit[]).find(circuit =>
    event === circuit || event.startsWith(circuit + " "));
}

type Tournament={circuit:Circuit|"Argentina";name:string;dates:string;place:string;buyin:string;pool:string;winner:string;prize:string;status:string;source:string};
const tournaments:Tournament[]=[
{circuit:"CAP",name:"Bariloche · Fecha 1",dates:"4–9 feb 2026",place:"Bariloche, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://capoker.com.ar/calendario-2026/"},
{circuit:"CAP",name:"Buenos Aires · Fecha 2",dates:"7–15 mar 2026",place:"Buenos Aires, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://capoker.com.ar/calendario-2026/"},
{circuit:"CAP",name:"Santa Rosa · Fecha 3",dates:"22–27 abr 2026",place:"Santa Rosa, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://capoker.com.ar/calendario-2026/"},
{circuit:"CAP",name:"Rosario · Fecha 4",dates:"9–17 may 2026",place:"Rosario, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://capoker.com.ar/calendario-2026/"},
{circuit:"CAP",name:"Santa Rosa · Fecha 5",dates:"19–24 ago 2026",place:"Santa Rosa, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://capoker.com.ar/calendario-2026/"},
{circuit:"CAP",name:"Iguazú · Fecha 6",dates:"16–21 sep 2026",place:"Puerto Iguazú, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://capoker.com.ar/calendario-2026/"},
{circuit:"CAP",name:"Buenos Aires · Fecha 7",dates:"3–11 oct 2026",place:"Buenos Aires, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://capoker.com.ar/calendario-2026/"},
{circuit:"CAP",name:"Rosario · Final 2026",dates:"12–20 dic 2026",place:"Rosario, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Próximo",source:"https://capoker.com.ar/calendario-2026/"},
{circuit:"Argentina",name:"KSOP Argentina",dates:"3–9 jun 2026",place:"Puerto Iguazú, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"Mega Marathon Madero",dates:"1–7 jun 2026",place:"Buenos Aires, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"Madero Master Cup 3",dates:"13–18 abr 2026",place:"Buenos Aires, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"City Poker Tour",dates:"22–25 oct 2026",place:"Rosario, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"TTP Internacional",dates:"10–13 sep 2026",place:"Corrientes, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"Liga Patagónica",dates:"7–11 may 2026",place:"Trelew, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Finalizado",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"Grand X Poker Championship",dates:"12–15 nov 2026",place:"Santa Fe, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"En curso",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"Litoral Poker Series",dates:"19–22 nov 2026",place:"Corrientes, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Próximo",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"Póker del Imperio",dates:"20–23 nov 2026",place:"Río Cuarto, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Próximo",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"Liga Patagónica · Santa Rosa",dates:"19–23 nov 2026",place:"Santa Rosa, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Próximo",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"Argentina",name:"KK Live Iguazú · Etapa 3",dates:"1 dic 2026",place:"Puerto Iguazú, Argentina",buyin:"Por confirmar",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Próximo",source:"https://pokerdb.thehendonmob.com/festival.php?a=l&c=ARG&m=all&r=1&y=2026"},
{circuit:"WPT",name:"World Championship 2026",dates:"13–20 dic 2026",place:"Las Vegas, EE. UU.",buyin:"USD 10.400",pool:"Por confirmar",winner:"—",prize:"Por confirmar",status:"Próximo",source:"https://www.cardplayer.com/poker-tournaments/wpt"},
{circuit:"WPT",name:"Venetian Las Vegas Fall Festival",dates:"5–10 nov 2026",place:"Las Vegas, EE. UU.",buyin:"USD 5.000",pool:"USD 2.346.000",winner:"Craig Mason",prize:"USD 358.800",status:"Finalizado",source:"https://www.cardplayer.com/poker-tournaments/wpt"},
{circuit:"WPT",name:"WPT Australia",dates:"24–30 sep 2026",place:"Sídney, Australia",buyin:"USD 3.490",pool:"USD 1.693.745",winner:"Alex Thompson",prize:"USD 326.130",status:"Finalizado",source:"https://www.cardplayer.com/poker-tournaments/wpt"},
{circuit:"EPT",name:"Barcelona Main Event",dates:"22 ago 2026",place:"Barcelona, España",buyin:"EUR 5.300",pool:"EUR 8.841.550",winner:"Manuel Ferrari",prize:"EUR 1.002.488",status:"Finalizado",source:"https://www.wsop.com/tournaments/result/20115/"},
{circuit:"Triton",name:"Jeju · Main Event",dates:"14 sep 2026",place:"Jeju, Corea del Sur",buyin:"USD 106.000",pool:"USD 19.600.000",winner:"Nick Schulman",prize:"USD 7.709.776",status:"Finalizado",source:"https://www.wsop.com/tournaments/result/20102/"},
{circuit:"Triton",name:"Jeju · 8-Handed #2",dates:"5 sep 2026",place:"Jeju, Corea del Sur",buyin:"USD 21.200",pool:"USD 3.480.000",winner:"Klemens Roiter",prize:"USD 1.542.000",status:"Finalizado",source:"https://www.wsop.com/tournaments/result/20101/"},
{circuit:"CAP",name:"Rosario · Monster Stack #1",dates:"9–11 may 2026",place:"Rosario, Argentina",buyin:"USD 250",pool:"No confirmado",winner:"No confirmado",prize:"No confirmado",status:"Finalizado",source:"https://pokerdb.thehendonmob.com/player.php?a=r&n=465239"}
];
const players=[
{name:"Klemens Roiter",circuit:"Triton Jeju #2",place:"1.º",earn:"USD 1.542.000"},
{name:"Alejandro Lococo",circuit:"Triton Jeju #2",place:"2.º",earn:"USD 1.040.000"},
{name:"Justin Saliba",circuit:"Triton Jeju #2",place:"3.º",earn:"USD 716.000"},
{name:"Mehdi Chaoui",circuit:"Triton Jeju #2",place:"4.º",earn:"USD 584.000"},
{name:"Justin Chi Jen Chu",circuit:"Triton Jeju #2",place:"5.º",earn:"USD 466.000"},
{name:"Chinwei Lim",circuit:"Triton Jeju #2",place:"6.º",earn:"USD 358.000"},
{name:"Yu Zhang",circuit:"Triton Jeju #2",place:"7.º",earn:"USD 260.000"},
{name:"Nick Schulman",circuit:"Triton Jeju Main Event",place:"1.º",earn:"USD 7.709.776"},
{name:"Bernhard Binder",circuit:"Triton Jeju Main Event",place:"2.º",earn:"USD 6.160.224"},
{name:"Yang Xu",circuit:"Triton Jeju Main Event",place:"4.º",earn:"USD 3.192.000"},
{name:"Ryuta Nakai",circuit:"Triton Jeju Main Event",place:"5.º",earn:"USD 2.526.000"},
{name:"Isaac Haxton",circuit:"Triton Jeju Main Event",place:"6.º",earn:"USD 1.916.000"},
{name:"Danilo Velasevic",circuit:"Triton Jeju Main Event",place:"7.º",earn:"USD 1.400.000"},
{name:"Wenzhi Fei",circuit:"Triton Jeju Main Event",place:"8.º",earn:"USD 1.024.000"},
{name:"Manuel Ferrari",circuit:"EPT Barcelona",place:"1.º",earn:"EUR 1.002.488"},
{name:"Lukas van Eeden",circuit:"EPT Barcelona",place:"2.º",earn:"EUR 927.420"},
{name:"Jose Roman",circuit:"EPT Barcelona",place:"3.º",earn:"EUR 910.642"},
{name:"Diego Aime",circuit:"CAP Rosario · Monster Stack",place:"57.º",earn:"USD 350"},
{name:"Jason Wheeler",circuit:"PokerStars Open Barcelona",place:"1.º",earn:"EUR 731.000"},
{name:"Alexander Ivarsson",circuit:"PokerStars Open Barcelona",place:"2.º",earn:"EUR 457.000"},
{name:"Darko Svesko",circuit:"PokerStars Open Barcelona",place:"3.º",earn:"EUR 326.200"},
{name:"Bogdan Petrascu",circuit:"PokerStars Open Barcelona",place:"4.º",earn:"EUR 251.120"},
{name:"Selvakumaran Mahersh",circuit:"PokerStars Open Barcelona",place:"5.º",earn:"EUR 193.190"},
{name:"Han Feng",circuit:"PokerStars Open Barcelona",place:"6.º",earn:"EUR 148.610"},
{name:"Gregoire Jarry",circuit:"PokerStars Open Barcelona",place:"7.º",earn:"EUR 114.290"},
{name:"Felipe Boianovsky",circuit:"PokerStars Open Barcelona",place:"8.º",earn:"EUR 87.910"},
{name:"Iwan Molina",circuit:"PokerStars Open Barcelona",place:"9.º",earn:"EUR 67.630"},
{name:"Axel Hilmisson",circuit:"PokerStars Open Barcelona",place:"10.º",earn:"EUR 52.010"},
{name:"Craig Mason",circuit:"WPT Venetian",place:"1.º",earn:"USD 358.800"},
{name:"Alex Thompson",circuit:"WPT Australia",place:"1.º",earn:"USD 326.130"}
];
const allTimeWorldwide=[{"name":"Bryn Kenney","earnings":90849210},{"name":"Stephen Chidwick","earnings":79927052},{"name":"Jason Koon","earnings":77032156},{"name":"Adrián Mateos","earnings":70688953},{"name":"Mikita Badziakouski","earnings":69466521},{"name":"Isaac Haxton","earnings":66813452},{"name":"Justin Bonomo","earnings":65611097},{"name":"Dan Smith","earnings":61356629},{"name":"Daniel Negreanu","earnings":60974367},{"name":"Alex Foxen","earnings":60032863},{"name":"Phil Ivey","earnings":56074163},{"name":"Daniel Dvoress","earnings":55680885},{"name":"David Peters","earnings":50948797},{"name":"Fedor Holz","earnings":50681510},{"name":"Seth Davies","earnings":49921615},{"name":"Erik Seidel","earnings":49303841},{"name":"Christoph Vogelsang","earnings":47381847},{"name":"Steve O'Dwyer","earnings":47031130},{"name":"Nick Petrangelo","earnings":46230972},{"name":"Daniel Chi Tang","earnings":45289735},{"name":"Cary Katz","earnings":43386818},{"name":"Aleksejs Ponakovs","earnings":42771607},{"name":"Sean Winter","earnings":42247687},{"name":"Punnat Punsri","earnings":39593714},{"name":"Sam Greenwood","earnings":39409853},{"name":"Ben Heath","earnings":39237318},{"name":"Benjamin Tollerene","earnings":38882118},{"name":"Paul Phua","earnings":38879290},{"name":"Michael Watson","earnings":38780706},{"name":"Jake Schindler","earnings":36817582}];
const wptHistorical=[
{name:"Carlos Mortensen",winnings:"USD 6.738.670",titles:"—",cashes:"—",finals:"—"},
{name:"Daniel Negreanu",winnings:"USD 5.973.158",titles:"—",cashes:"—",finals:"—"},
{name:"Daniel Sepiol",winnings:"USD 5.473.254",titles:"—",cashes:"—",finals:"—"},
{name:"Michael Mizrachi",winnings:"USD 5.135.478",titles:"—",cashes:"—",finals:"—"},
{name:"Darren Elias",winnings:"USD 4.758.081",titles:"4",cashes:"48",finals:"13"},
{name:"Tuan Le",winnings:"USD 4.508.943",titles:"—",cashes:"—",finals:"—"},
{name:"Chris Moorman",winnings:"USD 4.424.785",titles:"—",cashes:"—",finals:"—"},
{name:"Andrew Lichtenberger",winnings:"USD 4.317.725",titles:"—",cashes:"—",finals:"—"},
{name:"Eliot Hudon",winnings:"USD 4.225.780",titles:"—",cashes:"—",finals:"—"},
{name:"Georgios Sotiropoulos",winnings:"USD 4.186.846",titles:"—",cashes:"—",finals:"—"}
];
export function PokerPage(){
 const [tab,setTab]=useState<"torneos"|"jugadores"|"historia">("torneos");
 const [circuit,setCircuit]=useState<Circuit | "Argentina" | "Todos">("Todos");
 const visible=tournaments.filter(t=>circuit==="Todos"||t.circuit===circuit).sort((a,b)=>a.status==="En curso"?-1:b.status==="En curso"?1:a.status==="Próximo"?-1:b.status==="Próximo"?1:0);
 return <section class="poker-hub" aria-label="Póker">
 <div class="poker-hero"><span class="poker-eyebrow">LATENTE · CIRCUITOS INTERNACIONALES</span><h1>♠ PÓKER</h1><p>Torneos, resultados, jugadores y estadísticas históricas, en tablas propias de Latente.</p><small>Datos documentados al 14/11/2026. Sin apuestas ni mesas con dinero.</small></div>
 <nav class="poker-tabs" aria-label="Secciones de póker">{([["torneos","Torneos"],["jugadores","Jugadores"],["historia","Históricos"]] as const).map(([id,label])=><button key={id} class={tab===id?"selected":""} onClick={()=>setTab(id)} aria-pressed={tab===id}>{label}</button>)}</nav>
 {tab==="torneos"&&<><h2>Calendario y resultados</h2><p>Próximos y finalizados verificados. No se marca ningún torneo «en vivo» sin datos actualizados de la organización.</p><div class="poker-filter">{(["Todos","Argentina","CAP","WPT","EPT","Triton"] as const).map(c=><button type="button" class={c===circuit?"selected":""} aria-pressed={c===circuit} onClick={()=>setCircuit(c)} key={c}>
   {c!=="Todos"&&c!=="Argentina"&&<CircuitLogo circuit={c}/>}<span>{c}</span>
 </button>)}</div>
 <div class="poker-table-wrap"><table class="poker-table"><thead><tr><th>Circuito / torneo</th><th>Fecha</th><th>Sede</th><th>Entrada</th><th>Bolsa</th><th>Ganador</th><th>Premio 1.º</th><th>Estado</th></tr></thead><tbody>{visible.map(t=><tr key={t.name}><td><div class="poker-circuit-cell">{t.circuit!=="Argentina"&&<CircuitLogo circuit={t.circuit}/>}
   <span><strong>{t.circuit}</strong> · {t.name}</span></div></td><td>{t.dates}</td><td>{t.place}</td><td>{t.buyin}</td><td>{t.pool}</td><td>{t.winner}</td><td>{t.prize}</td><td>{t.status}</td></tr>)}</tbody></table></div>
 <p class="poker-footnote">Fuentes: Hendon Mob, calendario CAP y registros de WPT, EPT y Triton. Torneos sin cifras confirmadas muestran «No confirmado». La inscripción no implica disponibilidad de cupos.</p></>}
 {tab==="jugadores"&&<><h2>Resultados de jugadores · distintos circuitos</h2><p>Posiciones y premios de eventos concretos, no un ranking mundial combinado. Monedas y circuitos se mantienen separados.</p><div class="poker-table-wrap"><table class="poker-table"><thead><tr><th>Jugador</th><th>Torneo</th><th>Posición</th><th>Premio</th></tr></thead><tbody>{players.map(p=>{
   const brand=playerCircuit(p.circuit);
   return <tr key={`${p.name}|${p.circuit}`}><td>{p.name}</td>
     <td><div class="poker-circuit-cell">{brand&&<CircuitLogo circuit={brand}/>}<span>{p.circuit}</span></div></td>
     <td>{p.place}</td><td>{p.earn}</td></tr>;
 })}</tbody></table></div><p class="poker-footnote">Resultados de Triton Jeju, PokerStars Open Barcelona, WPT y CAP; fecha de corte 14/11/2026. Los importes son premios brutos informados.</p></>}
 {tab==="historia"&&<><h2>Histórico mundial · todos los circuitos</h2><p>Premios acumulados en torneos presenciales de todos los circuitos, ordenados por ganancias brutas (USD). Clasificación Hendon Mob del 13/11/2026. Los títulos no forman parte de este ranking: no se infieren de los premios.</p><div class="poker-table-wrap"><table class="poker-table"><thead><tr><th>#</th><th>Jugador</th><th>Ganancias acumuladas</th><th>Triunfos verificados</th></tr></thead><tbody>{allTimeWorldwide.map((p,i)=><tr key={p.name}><td>{i+1}</td><td>{p.name}</td><td>USD {Number(p.earnings).toLocaleString("es-AR")}</td><td>—</td></tr>)}</tbody></table></div><p class="poker-footnote">Fuente: Hendon Mob · All-Time Money List (13/11/2026). «—» indica que no se dispone de un total de títulos homogéneo y verificado entre todos los circuitos; no equivale a cero. No se mezclan ganancias online ni partidas cash.</p></>}

 </section>;
}
