/**
 * Información editorial, no directorio de emisiones ni recomendación de APK.
 * Los símbolos son diseños ilustrativos basados en las referencias aportadas,
 * sin dar a entender que una marca o su identidad ha sido autenticada.
 */
import { LUNA_SOCCER_PLAY, playStoreSearch } from "./watch-play-store";

type Mention={
  name:string; slug:string; status:string;
  playSearch:string; kind:"search"|"scores";
  note:string;
};
const REPORTED_BY_COUNTRY:Record<string,Mention[]>={
  AR:[
    {
      name:"Magis TV",slug:"magis-tv",
      status:"Nombre asociado a servicios de retransmisión señalados como no autorizados. No encontramos una ficha de Google Play inequívoca del servicio de la imagen.",
      playSearch:"Magis TV",kind:"search",
      note:"Resultados de búsqueda, no una aplicación avalada ni una transmisión verificada.",
    },
    {
      name:"Bix Plus",slug:"bix-plus",
      status:"Aparecen aplicaciones homónimas de catálogos de películas. No hay evidencia de que sean la plataforma de televisión de la imagen.",
      playSearch:"Bix Plus",kind:"search",
      note:"La coincidencia del nombre no verifica identidad ni derechos.",
    },
    {
      name:"Luna Soccer",slug:"luna-soccer",
      status:"Ficha identificada en Google Play para resultados, calendarios y estadísticas deportivas. No ofrece ver los partidos en directo.",
      playSearch:"Luna Soccer",kind:"scores",
      note:"App de marcadores; no es una opción de video en vivo.",
    },
    {
      name:"Xuper TV / Zuper TV",slug:"xuper-tv",
      status:"Hay varias fichas de Google Play con el nombre Xuper TV, descritas como guías de películas y series. No comprobamos que correspondan al servicio de la imagen.",
      playSearch:"Xuper TV",kind:"search",
      note:"Buscador de Play Store; ninguna ficha equivale a licencia de transmisión.",
    },
  ],
};

export function UnverifiedWatchInfo({country}:{country:string}){
  const mentioned=REPORTED_BY_COUNTRY[country] || [];
  return <section class="watch-source-section watch-independent-section"
      aria-label="Servicios informales y sin derechos verificados">
    <div class="watch-section-heading">
      <div>
        <span class="watch-section-overline">INFORMACIÓN, NO RETRANSMISIONES</span>
        <h3>Aplicaciones de terceros · identidad por verificar</h3>
      </div>
      <span class="watch-info-tag watch-tag-neutral">Sin derechos acreditados</span>
    </div>
    <p class="watch-source-explain">Estas tarjetas sirven para identificar nombres que circulan en internet.
      No implican que la aplicación sea una emisora autorizada ni que transmita
      el partido elegido. Los enlaces de búsqueda nunca garantizan identidad.</p>
    {mentioned.length ? <div class="watch-links watch-uncertified-list">
      {mentioned.map(item=><article class="watch-3d-mention-card" key={item.slug}>
        <div class="watch-platform-main">
          <a class="watch-3d-app-icon watch-unverified-app-icon"
            href={item.kind==="scores" ? LUNA_SOCCER_PLAY.url : playStoreSearch(item.playSearch)}
            target="_blank" rel="noopener noreferrer"
            aria-label={item.kind==="scores" ? `Abrir ficha de resultados ${item.name} en Google Play` : `Buscar ${item.name} en Google Play; identidad no verificada`}>
            <img src={`/watch-brands/${item.slug}.svg`} width="74" height="74"
              alt={`Ilustración editorial inspirada en ${item.name}`}
              loading="lazy" decoding="async"/>
          </a>
          <div class="watch-platform-copy">
            <h4>{item.name}</h4>
            <span class="watch-platform-caption">{item.kind==="scores" ? "APP DE ESTADÍSTICAS" : "IDENTIDAD NO VALIDADA"}</span>
          </div>
        </div>
        <p>{item.status}</p>
        <div class="watch-platform-actions">
          <a class="watch-button-store" href={item.kind==="scores" ? LUNA_SOCCER_PLAY.url : playStoreSearch(item.playSearch)}
            target="_blank" rel="noopener noreferrer"
            aria-label={item.kind==="scores" ? "Abrir Luna Soccer, app de resultados, en Google Play" : `Buscar ${item.name} en Google Play, identidad no verificada`}>
            <span class="watch-play-icon" aria-hidden="true">▶</span>
            {item.kind==="scores" ? "Google Play · resultados" : "Buscar en Google Play"}
          </a>
        </div>
        <small class="watch-mention-note">{item.note}</small>
      </article>)}
    </div> : <p class="coverage-notice">Todavía no hay información verificada sobre servicios de terceros de este país.</p>}
    <p class="updated">Los símbolos son ilustraciones editoriales, no insignias oficiales.
      No se incluyen enlaces a APK, retransmisiones no autorizadas ni sitios de descarga dudosos.
      Para ver el encuentro, consultá los operadores de la sección oficial.
      <a href="https://enacom.gob.ar/institucional/golpe-a-la-pirateria-y-el-cibercrimen_n4842"
         target="_blank" rel="noopener noreferrer"> Leer recomendaciones de ENACOM ↗</a>
    </p>
  </section>;
}
