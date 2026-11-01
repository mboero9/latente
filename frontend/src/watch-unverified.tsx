/**
 * Información editorial sobre servicios mencionados en redes.
 * No son operadores autorizados ni se les atribuyen partidos, derechos o
 * disponibilidad territorial. No enlazar APK, espejos ni señales de terceros.
 */
type Mention = { name:string; status:string };
const REPORTED_BY_COUNTRY:Record<string,Mention[]> = {
  AR:[
    {name:"Magis TV",status:"Servicio señalado por autoridades por retransmisión sin autorización; no se recomienda su instalación."},
    {name:"Xuper TV / Zuper TV",status:"Variante citada en investigaciones sobre retransmisiones sin licencia; acceso no verificado."},
    {name:"Bix Plus",status:"Aplicación de terceros mencionada en Argentina; sin derechos deportivos verificables."},
    {name:"Luna Soccer",status:"Apps con ese nombre ofrecen marcadores y estadísticas; no hay evidencia de transmisión de video."},
  ],
};

export function UnverifiedWatchInfo({country}:{country:string}) {
  const mentioned=REPORTED_BY_COUNTRY[country] || [];
  return <section class="watch-source-section watch-independent-section"
      aria-label="Servicios informales y sin derechos verificados">
    <div class="watch-section-heading">
      <div>
        <span class="watch-section-overline">INFORMACIÓN Y PRECAUCIONES</span>
        <h3>Servicios informales · sin derechos verificados</h3>
      </div>
      <span class="watch-info-tag">No son transmisiones recomendadas</span>
    </div>
    <p class="watch-source-explain">Esta sección distingue los nombres que circulan en internet
      de los operadores oficiales. No acredita que estén disponibles en este país,
      que transmitan el partido seleccionado ni que cuenten con licencias.</p>
    {mentioned.length ? <div class="watch-links watch-uncertified-list">
      {mentioned.map(item=><div class="watch-unverified-item" key={item.name}>
        <strong>{item.name}</strong>
        <small>{item.status}</small>
      </div>)}
    </div> : <p class="coverage-notice">No tenemos información territorial suficientemente
      verificada para mostrar servicios informales de este país.</p>}
    <p class="updated">No se incluyen enlaces a APK, retransmisiones no autorizadas
      ni dominios de identidad dudosa. Consultá el
      <a href="https://enacom.gob.ar/institucional/golpe-a-la-pirateria-y-el-cibercrimen_n4842"
         target="_blank" rel="noopener noreferrer"> informe de ENACOM</a> sobre riesgos.
      Para ver el encuentro, verificá las fuentes oficiales mostradas arriba.</p>
  </section>;
}
