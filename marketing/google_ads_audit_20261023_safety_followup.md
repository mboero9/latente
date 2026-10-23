# Auditoría exhaustiva Latente / Google Ads — 2026-10-23

## Confirmado en la cuenta conectada

- Cuenta **304-553-2429**: habilitada. Correo de Google **2026-10-19**
  confirma verificación de identidad completada.
- Búsqueda LATENTE, campaña **24369630170**, NOT_ELIGIBLE. **Cinco** anuncios
  DISAPPROVED, IDs 828569853526, 828522957063, 828522981495,
  828522981594, 828652930259. En los cinco:
  PROHIBITED/CIRCUMVENTING_SYSTEMS y PROHIBITED/COMPROMISED_SITE,
  REVIEWED. URL: https://latente.cfd/ .
- Performance Max-1, ID **24346846761**: NOT_ELIGIBLE con
  HAS_ASSET_GROUPS_DISAPPROVED y ASSET_GROUPS_PAUSED. Grupo 6759698930.
  Emails de Google de 19 y 21/10 confirman las dos mismas políticas.
- La conversión 'Vista de página' sigue clasificada como primaria (no
  representa ingresos). El conector Windsor no ofrece cambiarla a secundaria.
- No hay evidencia de que los anuncios se hayan vuelto aptos.

## Verificaciones del origen

- Railway confirma dominio latente.cfd **verified**,
  certificado **CERTIFICATE_STATUS_TYPE_VALID** y DNS propagado.
- Registros HTTP de Railway muestran la ruta / y /robots.txt con 200
  para un cliente que se declara bingbot. Rutas /wp-admin/install.php
  rechazadas con 404. UA por sí solo no prueba identidad del crawler.
- El entorno de auditoría externo no resuelve el dominio. La falta de
  resolución de ese entorno no implica caída global de DNS; las
  verificaciones de Railway y de logs respaldan que se ha accedido al sitio.
- Código: no se identificó ninguna redirección maliciosa o una
  modificación no autorizada verificable. Esta comprobación estática
  **no constituye un análisis forense completo**.
- Hay publicidad/comparación de cuotas y enlaces externos a operadores
  de apuestas en el portal. Su promoción mediante anuncios exige revisar
  la certificación Google por país antes de llevar tráfico pago a ella.
  No ocultar esas secciones a Googlebot; nunca utilizar cloaking.
- La configuración activa del contenedor GTM-PGJRQPZL no está accesible
  desde GitHub: falta auditar sus etiquetas, plantillas, triggers, versiones
  y usuarios con permiso.
- Search Console: captura anterior 'sin problemas de seguridad'; falta
  revisar ahora el informe y acciones manuales desde la cuenta propietaria.
- No se verificó el resultado de una exploración específica AdsBot.

## Remediaciones reproducibles en este commit

1. Se corrigió la cola de consentimiento de Google: comandos
   \`gtag('consent',...)\` en forma de objeto Arguments antes de GTM,
   en lugar de arreglos planos. No afirma resolver Compromised site.
2. Se corrigió el tratamiento de rutas .html inexistentes en Nginx:
   HTTP 404, sin falso 200 de la SPA. Las páginas editoriales válidas
   conservan su acceso normal.
3. Regresiones automáticas en frontend/backend verifican la forma del
   consentimiento y el guardián 404.
4. Se actualizó el borrador offline de campañas para no presentarlo como
   campañas todavía no enviadas. Ningún anuncio de reemplazo se envió.

## Bloqueantes y procedimiento adecuado

1. Abrir Google Ads > Administrador de políticas > detalles y
   obtener URL/script/dominio señalado, historial de apelaciones.
2. Revisar Google Tag Manager con Tag Assistant, limpiar solo
   código no autorizado y guardar evidencias.
3. Comprobar el sitio cargado con navegador y AdsBot, incluyendo
   recursos externos, rutas y redirecciones, desde redes independientes.
4. Aplicar correcciones comprobadas; apelar por 'Se realizaron cambios'
   si hubo infracción real, o 'Impugnar decisión' si hay evidencia de
   un falso positivo. **No utilizar un dominio/campaña nueva como evasión.**
5. Si una campaña resulta definitivamente irrecuperable, solo
   reconstruir una vez levantados los bloqueos aplicables al sitio/cuenta
   y completada la certificación de categorías restringidas, si procede.
6. Mantener campañas sin gasto hasta ver aprobación de Google. Nunca
   declarar 'Apta' por tener CI verde.

Fuentes revisadas el 23/10/2026:
- https://support.google.com/adspolicy/answer/6020954
- https://support.google.com/adspolicy/answer/15938376
- https://support.google.com/google-ads/answer/9338593
- https://support.google.com/adspolicy/answer/15132179
- https://developers.google.com/tag-platform/security/guides/consent
La fecha original de publicación de varias páginas no aparece en el
Centro de Ayuda; revisión de versiones vigente a esta fecha.
