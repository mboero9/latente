# Latente · Recuperación de Google Ads y campaña de búsqueda

Estado auditado 19/10/2026. Este documento es una especificación **no activada**:
el grupo Performance Max-1 sigue rechazado por «Elusión de sistemas» y
«Sitio web vulnerado» y el anunciante está en verificación. Crear copias de
anuncios rechazados u otros dominios para sortear el bloqueo está prohibido.

## Hechos comprobados

- Cuenta Google Ads: 304-553-2429. Campaña Performance Max-1, ID 24346846761.
- Grupo de recursos 1, ID 6759698930: `NOT_ELIGIBLE` / `ASSET_GROUP_DISAPPROVED`.
- Google notificó rechazos el 14, 15, 17 y 18 de octubre.
- Según el último correo del 18/10, la verificación del anunciante sigue
  pendiente y Google prevé responder en hasta 7 días hábiles.
- Google Ads atribuyó 674 conversiones a la acción primaria «Vista de página»
  el 13 y 14/10. El evento `gtag('event', 'conversion', ...)` estaba
  instalado en la carga de cada documento, **sin ingreso económico probado**.
- El 19/10 se quitó ese disparo automático del código de Latente, conservando
  el tag base AW y GA4. También hay un contenedor de Google Tag Manager:
  inspeccionarlo para descartar una segunda etiqueta que dispare la misma acción.
- Captura de Search Console: «No se ha detectado ningún problema» en Seguridad.
  Este resultado **no sustituye** una revisión de Google Ads o de malware.
- No se ha identificado un dominio/script comprometido de manera verificable.
  No declarar la limpieza del sitio completada sin prueba.

## Revisión de seguridad y políticas (no evadir el filtro)

1. Google Ads > Administrador de políticas > grupo rechazado >
   «Sitio web vulnerado» > «Mostrar más detalles». Recoger dominios y URLs
   concretas señaladas, sin publicar claves ni tokens.
2. Google Search Console > Problemas de seguridad; Safe Browsing Site Status.
3. Revisar el sitio desde escritorio y celular, en una sesión limpia,
   comparando respuestas con distintas geografías sin ocultar el contenido a
   rastreadores de Google. Revisar enlaces a casas de apuestas, sus licencias
   y la experiencia al navegar por «Dónde apostar».
4. Auditar el contenedor GTM-PGJRQPZL (etiquetas, triggers, HTML personalizado,
   versiones y permisos). Quitar únicamente inyecciones no autorizadas.
5. Analizar logs de Railway, integridad de la rama main, variables, permisos,
   dependencias y código externo. Rechazar redirecciones a terceros no
   consentidas y scripts desconocidos; no reescribir la web para camuflar
   contenidos prohibidos ante Google.
6. Corregir problemas efectivamente confirmados y ejecutar tests de regresión.
   Luego presentar **una apelación documentada** desde el Administrador de
   políticas de la misma cuenta, indicando hechos, evidencia y cambios.
7. Confirmar el resultado de verificación de identidad y de la apelación
   antes de reactivar inversión.

La acción «Vista de página» **continúa clasificada como primaria en Google
Ads** hasta que alguien la cambie en la interfaz (Objetivos > Conversiones):
convertirla en secundaria, y configurar una acción primaria **solo** cuando
haya un resultado empresarial real medible. Quitar el evento automático
en la web no cambia la clasificación de la acción en Google Ads.

## Borrador listo para crear SOLO tras la rehabilitación

- Nombre: `LATENTE | Búsqueda | Resultados deportivos | AR`
- Red: Google Search (sin Display ni socios al inicio).
- Objetivo: tráfico cualificado e interés en patrocinio, no ingresos ficticios
  por ver páginas. Anuncios verídicos, sin garantías de resultados y
  sin promocionar apuestas ni productos prohibidos.
- Estado inicial: PAUSADO; **límite aprobado por el titular: AR$ 1.000 diarios** (19/10/2026).
  Esto NO autoriza activar gasto ni crear variantes para eludir el rechazo.
  Crear la campaña solo cuando se resuelvan la verificación y los rechazos;
  antes de habilitarla, confirmar pujas, destino, medición real y decisión de activación.
  Empezar con piloto acotado, límite de CPC manual y sin pujas automatizadas
  sobre la conversión «Vista de página».
- Localización: Argentina. Idioma: español. Landing page principal:
  `https://latente.cfd/`; comercial `https://latente.cfd/publicidad.html`.
- Grupo A, «Resultados»:
  `"resultados de futbol en vivo"`, `"partidos de hoy argentina"`,
  `[resultados futbol argentino]`, `"marcadores de futbol"`.
- Grupo B, «Tablas»:
  `"tabla de posiciones argentina"`, `[tabla liga profesional]`,
  `"clasificacion futbol argentino"`, `"tabla premier league"`.
- Grupo C, «Estadísticas»:
  `"goleadores liga argentina"`, `"estadisticas de futbol"`,
  `"resultados champions league"`.
- Excluir términos no relacionados y de baja intención: `trabajo`, `empleos`,
  `descargar`, `apk`, `torrent`, `streaming gratis`, `ver partido pirata`,
  `apuestas gratis`, `casino`, `bonos apuestas`.
  Revisar términos de búsqueda reales antes de ampliar.
- Propuestas de titulares (máximo 30 caracteres):
  - `Latente | Fútbol en vivo`
  - `Resultados y posiciones`
  - `Fútbol argentino hoy`
  - `Tablas y goleadores`
  - `Partidos de hoy`
  - `Marcadores actualizados`
  - `Ligas de Argentina y Europa`
  - `Estadísticas de partidos`
- Descripciones (máximo 90 caracteres):
  - `Consultá resultados, partidos de hoy y tablas de fútbol argentino e internacional.`
  - `Seguí ligas, goleadores y estadísticas deportivas desde una sola web.`
  - `Información deportiva con fuentes y cobertura indicadas claramente.`

## Rentabilidad: condición de habilitación

`ganancia_neta = ingresos_efectivamente_cobrados - gasto_google_ads - costos_del_sitio`

`ingreso_por_visita = ingreso_real_atribuible / visitas_consentidas_medidas`

No aumentar inversión si el ingreso real incremental es menor al costo
incremental. No usar el «valor de conversión» de visitas como ingreso.
Google Ads compra tráfico; AdSense/sponsors/afiliados generan ingresos
solo si están aprobados y efectivamente pagan. Si AdSense no está aprobado,
el retorno directo del tráfico publicitario puede ser cero.

Prioridad comercial de corto plazo: 1–3 patrocinios directos para clubes,
academias o tiendas de equipamiento deportivo, con contrato y cobro
verificados. Página de propuesta: `/publicidad.html`. No afirmar
impresiones, alcance o ingresos que no estén medidos.

## Material para una apelación honesta

«Solicito una revisión manual de la campaña Performance Max-1 y su grupo
de recursos. El sitio https://latente.cfd/ es un portal de resultados,
clasificaciones y estadísticas deportivas. Search Console no muestra
problemas de seguridad reportados. Revisamos el código de la web, la
configuración de Nginx y las integraciones de medición. Eliminamos un
disparo de conversión por carga de página porque no representaba una
venta ni ingreso; no afirmamos que esto causara el rechazo. Seguimos
auditando los recursos externos y Google Tag Manager. Solicito las
URLs, scripts o dominios que causan los avisos de sitio vulnerado o
elusión para remediarlos de manera verificable. No intentamos ocultar
contenido ni eludir los controles de revisión».

**No presentar como «sitio limpiado» hasta completar auditoría y
verificación; adaptar el texto a las actuaciones realmente realizadas.**

Referencias:
- https://support.google.com/adspolicy/answer/15938376
- https://support.google.com/adspolicy/answer/15938075
