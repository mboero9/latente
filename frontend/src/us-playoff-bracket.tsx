import { TeamMark } from "./team-mark";
import { US_PLAYOFF_2026, type USPlayoffSeries, type USPlayoffSport } from "./us-playoff-data";
import "./us-playoff-bracket.css";

type LogoRow={name:string;logo?:string|null};
const normalized=(name:string)=>name.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
  .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();

function PlayoffTie({series,sport,logos}:{series:USPlayoffSeries;sport:USPlayoffSport;logos:LogoRow[]}) {
  const logoFor=(name:string)=>logos.find(row=>normalized(row.name)===normalized(name))?.logo;
  return <article class="us-playoff-tie"
    aria-label={series.winner+" eliminó a "+series.loser+" "+series.wins+" a "+series.losses}>
    <div class="us-playoff-team is-winner">
      <TeamMark name={series.winner} logo={logoFor(series.winner)} sport={sport}/>
      <strong data-no-translate>{series.winner}</strong>
      <b>{series.wins}</b>
    </div>
    <div class="us-playoff-team">
      <TeamMark name={series.loser} logo={logoFor(series.loser)} sport={sport}/>
      <span data-no-translate>{series.loser}</span>
      <span>{series.losses}</span>
    </div>
  </article>;
}

export function USPlayoffBracket({sport,logos=[]}:{sport:USPlayoffSport;logos?:LogoRow[]}) {
  const edition=US_PLAYOFF_2026[sport];
  const logoFor=(name:string)=>logos.find(row=>normalized(row.name)===normalized(name))?.logo;
  return <section class="us-playoff-bracket" id={sport+"-playoffs"}
    aria-labelledby={sport+"-playoffs-title"}>
    <header class="us-playoff-heading">
      <div>
        <span class="eyebrow">POSTEMPORADA COMPLETA · RESULTADOS OFICIALES</span>
        <h2 id={sport+"-playoffs-title"}>🏆 {edition.trophy} · {edition.edition}</h2>
        <p>Del primer cruce a la final. Las cifras indican victorias en cada serie, no carreras ni goles de un partido.</p>
      </div>
    </header>
    <article class="us-playoff-champion">
      <div class="us-playoff-champion-identity">
        <TeamMark name={edition.champion} sport={sport} logo={logoFor(edition.champion)}/>
        <div>
          <small>Campeón {edition.edition}</small>
          <h3 data-no-translate>{edition.champion}</h3>
          <span>Derrotó a <span data-no-translate>{edition.runnerUp}</span> en la final</span>
        </div>
      </div>
      <strong class="us-playoff-final-score">{edition.final.wins}–{edition.final.losses}</strong>
    </article>
    {edition.sides.map(side=><section class="us-playoff-conference" key={side.label}>
      <h3>{side.label}</h3>
      <div class="us-playoff-scroll" role="region" tabIndex={0}
        aria-label={"Llave de "+side.label+". Desplazamiento horizontal disponible."}>
        <div class="us-playoff-rounds">
          {side.rounds.map((round,i)=><div class="us-playoff-round" key={round.label}>
            <div class="us-playoff-round-head">
              <h4>{round.label}</h4>
              {i<side.rounds.length-1&&<span aria-hidden="true">→</span>}
            </div>
            <div class="us-playoff-ties">{round.series.map(series=>
              <PlayoffTie key={series.winner+":"+series.loser} series={series}
                sport={sport} logos={logos}/>)}</div>
          </div>)}
        </div>
      </div>
    </section>)}
    <div class="us-playoff-cup">
      <h3>🏆 Final · {edition.trophy}</h3>
      <PlayoffTie series={edition.final} sport={sport} logos={logos}/>
    </div>
    <p class="updated">Última edición concluida: {edition.edition}. En celulares desplazá cada llave horizontalmente.
      {" "}<a href={edition.source} target="_blank" rel="noopener noreferrer">
        Consultar resultados oficiales ↗</a>
    </p>
  </section>;
}
