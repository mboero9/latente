/**
 * Country-specific, legal watch information for one football fixture.
 * The match feed has no per-fixture TV-rights data, so a league-wide
 * operator is a lead to verify, never a claim of live availability.
 */
import { useEffect, useState } from "preact/hooks";
import { useApi } from "./api";
import { footballBroadcastCategory } from "./official-broadcasters";
import { WATCH_COUNTRIES, officialViewingForMatch } from "./watch-guide";
import type { Match } from "./types";
import { WatchPlatformCard } from "./watch-platform-card";
import { useFreeTvChannels } from "./free-tv-directory";
import { ARGENTINA_URUGUAY_FIXTURE_ID, TELEFE_ARGENTINA_URUGUAY } from "./confirmed-match-transmissions";

type Country = (typeof WATCH_COUNTRIES)[number]["code"];

export function WatchView({ id }: { id:number }) {
  const { result, loading, error, retry } = useApi<Match>(`/api/fixtures/${id}`, 60_000);
  const { result:visitor } = useApi<{country:string|null}>("/api/visitor/country", 0);
  const [country, setCountry] = useState<Country>("AR");
  const [manualCountry, setManualCountry] = useState(false);
  useEffect(() => {
    const detected=visitor?.data?.country;
    if (!manualCountry && detected && WATCH_COUNTRIES.some(c=>c.code===detected))
      setCountry(detected as Country);
  }, [visitor?.data?.country,manualCountry]);

  const match=result?.data;
  const category=match ? footballBroadcastCategory(match) : null;
  const sources=category
    ? officialViewingForMatch(country,category)
    : {local:[],directory:[]};
  const telefe = match && id === ARGENTINA_URUGUAY_FIXTURE_ID && country === "AR"
    ? TELEFE_ARGENTINA_URUGUAY : null;
  const countryName=WATCH_COUNTRIES.find(c=>c.code===country)?.name || country;
  const freeChannels=useFreeTvChannels(country);
  const combined=[
    ...freeChannels.map(c=>({name:c.name,url:c.url,coverage:c.note,accessLabel:`GRATIS · ${c.kind.toUpperCase()}`})),
    ...sources.local.map(c=>({...c,accessLabel:"OPERADOR / CONSULTAR PLAN"})),
    ...sources.directory.map(c=>({...c,accessLabel:"GUÍA DE DERECHOS"})),
  ].filter((c,i,items)=>items.findIndex(other=>
    other.url===c.url || other.name.toLowerCase()===c.name.toLowerCase())===i);
  return <section class="watch-view">
    <a class="back-link" href={`#/match/${id}`}>← Volver al partido</a>
    <div class="view-heading watch-match-heading"><div>
      <span class="eyebrow">LATENTE.AR · GUÍA DE TRANSMISIÓN POR PAÍS</span>
      <h1>📺 Dónde ver el partido</h1>
      {match && <p><span data-no-translate>{match.home.name}</span> vs. <span data-no-translate>{match.away.name}</span> · <span data-no-translate>{match.league.name}</span></p>}
    </div></div>
    {loading ? <article class="panel watch-panel">Cargando partido…</article>
      : error ? <article class="panel watch-panel">{error} <button onClick={retry}>Reintentar</button></article>
      : <article class="panel watch-panel">
        <h2>✅ Plataformas oficiales para consultar</h2>
        <p class="watch-match-subtitle">Canales por país, logos renovados y enlaces a sus aplicaciones verificadas en Google Play.</p>
        <div class="watch-selectors">
          <label>País desde el que querés mirar
            <select value={country} aria-label="País para consultar transmisiones"
              onChange={e=>{setCountry(e.currentTarget.value as Country);setManualCountry(true);}}>
              {WATCH_COUNTRIES.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
          </label>
        </div>
        {telefe && <>
          <h3>Transmisión confirmada en {countryName}</h3>
          <div class="watch-services watch-platform-grid">
            <WatchPlatformCard source={telefe} accessLabel="GRATIS · PARTIDO CONFIRMADO" />
          </div>
          <p><a href={telefe.evidence} target="_blank" rel="noopener noreferrer">Confirmación de Telefe Noticias ↗</a></p>
        </>}
        <h3>📺 Canales abiertos, gratuitos y plataformas de pago · {countryName}</h3>
        <p>Los canales abiertos aparecen junto a las opciones oficiales de la competición.
          <strong> La inclusión de una señal gratuita no confirma que transmita este partido.</strong>
          Revisá programación, país y condiciones de acceso.</p>
        {combined.length ? <div class="watch-services watch-platform-grid">
          {combined.map(source=><WatchPlatformCard source={source} accessLabel={source.accessLabel} key={source.name+source.url}/>)}
        </div> : <p class="coverage-notice">Sin fuentes documentadas para esta combinación.</p>}
        {!category && <p>No hay una guía verificada para los derechos de esta liga. No asignamos un operador por defecto.</p>}
        <p class="updated">Los canales y plataformas se muestran como opciones para consultar.
          Latente no aloja transmisiones ni enlaza emisiones no autorizadas.</p>
        <a class="back-link" href="#/tv">Ver guía general de transmisiones por país ↗</a>
      </article>}
  </section>;
}
