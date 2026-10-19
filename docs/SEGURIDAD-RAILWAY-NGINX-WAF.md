# Seguridad gratuita de latente.cfd · Railway + Nginx

## Arquitectura que ya funciona

- **Hosting:** Railway, servicio público `nginx` en `latente.cfd`.
- **Backend FastAPI y PostgreSQL:** servicios sin dominio público; Nginx
  hace el proxy de `/api/` por la red privada de Railway.
- **Protecciones de Nginx:** límites por IP en `/api/` y navegación,
  límite de conexiones, caché de respuestas públicas, timeout contra
  conexiones lentas, cabeceras HSTS / CSP / nosniff, bloqueo real de
  probes a PHP/WordPress, archivos secretos, backups y herramientas de
  administración, y rechazo de verbos mutadores. Se probó desde CI que
  Googlebot y AdsBot pueden abrir portada, información comercial y ads.txt.
- **No hay captcha ni desafío obligatorio para lectores:** las páginas de
  resultados, Google AdsBot y Search Console deben ser accesibles.
- **No se habilitó Zero Trust login en la página pública:** impediría la
  indexación y el acceso a los partidos. Para paneles de administración
  futuros, usar autenticación con MFA / Zero Trust en host separado.

No existe protección que garantice cero hackeos o malware. El WAF no
sustituye actualización de dependencias, gestión de secretos y auditorías.

## WAF adicional sin migrar el hosting (opcional y gratuito)

Cloudflare Free puede funcionar **solo como proxy DNS/WAF delante de
Railway**; Nginx, FastAPI, PostgreSQL y los despliegues siguen en Railway.

**No se activó Cloudflare ni se cambió DNS en este cambio**: primero
comprobar titularidad del dominio, DNS actual y registros Railway.

1. Añadir `latente.cfd` a una cuenta Cloudflare Free existente o nueva
   y verificar nameservers/registros *sin cambiarlos automáticamente*.
2. Mantener el custom domain en Railway y respetar registros CNAME/TXT
   de verificación y SSL indicados por Railway. Probar staging antes de
   cambiar proxy de DNS (nube naranja).
3. Free Managed Ruleset: habilitado por defecto para Free.
   Activar protección automática DDoS. Crear excepciones para **bots
   verificados** (incluyendo Googlebot, AdsBot y AdSense) antes de reglas
   personalizadas que puedan bloquear su acceso.
4. Inicialmente observar eventos durante 24–48 h. Recién después activar
   Bot Fight Mode si realmente existe tráfico malicioso; esta opción
   gratuita **no tiene exclusiones individuales**, así que puede
   afectar monitorización o robots legítimos. Desactivarla si aparecen
   falsos positivos; nunca bloquear todo tráfico bot por User-Agent.
5. Probar `/`, `/ads.txt`, `/robots.txt`, `/sitemap.xml`,
   `/publicidad.html` y `/api/fixtures` con navegador móvil,
   búsqueda de Google y consola de anuncios. No redirigir AdsBot a una
   versión alternativa del contenido; eso infringiría Google Ads.
6. Verificar dominio `*.up.railway.app` alternativo: mientras exista,
   podría permitir acceder sin pasar por WAF. No quitar el dominio
   antes de resolver DNS y certificados.
7. Si Cloudflare Free necesita un cambio de registrador/nameservers,
   hacerlo solo con aprobación del propietario tras copia de DNS.

Documentación oficial:
- https://developers.cloudflare.com/waf/get-started/
- https://developers.cloudflare.com/waf/feature-interoperability/
- https://developers.cloudflare.com/bots/plans/free/
- https://developers.cloudflare.com/use-cases/solutions/stop-malicious-bots/

## Seguridad de la aplicación y avisos de Google Ads

**La protección nueva no prueba que Google Ads haya eliminado los avisos
«Sitio web vulnerado» y «Elusión de sistemas».** Estos requieren
diagnóstico real y apelación. No crear campañas/URLs/dominios para
eludir un rechazo vigente.

- El inspector de Search Console no reportó problema de seguridad en la
  captura del propietario; comprobar también Safe Browsing.
- Auditar manualmente Google Tag Manager `GTM-PGJRQPZL`, incluidos
  permisos de edición, versiones publicadas y scripts personalizados.
- Habilitar MFA para GitHub, Railway, Google Ads, Google Cloud y
  registrador de dominio; aplicar permisos mínimos y rotar tokens
  expuestos. No guardar secretos en frontend/Vite/variables públicas.
- Revisar dependencias y alertas de GitHub Dependabot.
- Auditoría automática gratuita semanal en GitHub Actions con `npm audit`
  (incluye dependencias de desarrollo) y `pip-audit` para Python, además
  de un botón de ejecución manual. Consultar las ejecuciones fallidas
  y actualizar versiones con cuidado antes de desplegar.
- Registrar 403/404/429 en Railway, revisar actividad periódicamente.
  Ajustar límites solo con medición y tests; no bloquear por país,
  ASN, User-Agent ni IP sospechosa sin validar posibles falsos positivos.
- La acción «Vista de página» sigue primaria en Google Ads: convertirla
  a secundaria manualmente hasta contar con ingresos verificables.

## Rollback

Si por error aparecen 429 en navegación normal o fallan las búsquedas,
revertir el commit de endurecimiento de Nginx en GitHub y desplegar
`nginx` desde `main`. Mantener la limitación API original.
Comprobar siempre `nginx -t` y tests Railway antes de publicación.
