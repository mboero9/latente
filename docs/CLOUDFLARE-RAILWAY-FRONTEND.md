# Latente · frontend en Cloudflare Workers + datos en Railway

## Objetivo

Publicar el frontend actualizado (incluida la eliminación de transmisiones no oficiales) sin reconstruir el servicio nginx de Railway mientras su cuenta esté en **Limited Access / Paused temporarily**.

**No reemplazar ni borrar los servicios nginx, api, ingest, Postgres o sus volúmenes.** El dominio público principal `latente.cfd` permanece en Railway hasta probar primero el Worker alternativo.

## Implementación en el repositorio

- `wrangler.jsonc`: compila Vite y publica `frontend/dist` como assets. Ejecuta el Worker **solo** para `/api/*`.
- `deploy/cloudflare/worker.mjs`: sirve la API mediante fetch de lectura al dominio público existente `https://nginx-production-c1c2.up.railway.app`, con HTTPS, sin cookies ni secretos. El navegador consume el mismo origen del Worker (`/api/...`); se evita CORS.
- `/api/visitor/country`: usa la señal de país de la conexión a Cloudflare (no cabeceras enviadas por usuarios). **No confirma provincia**, residencia legal ni mayoría de edad.
- `VITE_API_BASE_URL`: **no la configures** para este Worker. El código llama a `/api/*` desde el dominio publicado.
- Hay pruebas automáticas en `frontend/tests/cloudflare-worker.test.mjs`.

## Primer despliegue sin tocar latente.cfd

1. Entrá en https://dash.cloudflare.com/ → **Workers & Pages** → Worker **latente** (la configuración existente de `latente.dimebag.workers.dev`).
2. En **Settings → Builds** conectá el repositorio `mboero9/latente`, rama `main` si todavía no está conectado.
3. Ajustes del build: raíz del repositorio, **Build command vacío** (el `wrangler.jsonc` ya define la compilación); **Deploy command** `npx wrangler deploy`; Node.js **24**.
4. Revisá en el panel que el Worker tenga asociado el repositorio y los permisos de deploy. Publicá el commit actual. No agregues credenciales de Railway ni claves de API-Football a Cloudflare.
5. Abrí `https://latente.dimebag.workers.dev/` y comprobá: frontend y estilos correctos; sección **Dónde ver** sin pestaña `No oficiales`; `/api/health` retorna JSON; resultados, estadísticas y `/api/visitor/country` funcionan.
6. **Solo cuando funcione**: planificar en Cloudflare la ruta de dominio de `latente.cfd` hacia el Worker y cambiar DNS si corresponde. Antes, verificar dónde están gestionados los nameservers y quién administra los registros. No tocar DNS de producción hasta confirmar funcionalidad, SSL, SEO, Ads y ausencia de bucles.

Si el build de Cloudflare requiere un comando explícito, configurar `npm ci --prefix frontend && npm --prefix frontend run build` en build y `npx wrangler deploy` en deploy, **pero no ejecutar la compilación dos veces innecesariamente**.

## Betsson — habilitación comercial separada

El frontend actual puede mostrar el directorio informativo de operadores cuando el visitante declara ser mayor de 18 años; **no es una campaña afiliada activa**.

Los banners personalizados solo aparecen si se configuran **en tiempo de compilación** todas las variables siguientes (nunca antes del permiso escrito de Betsson): `VITE_BETSSON_APPROVED_CABA/PBA=true`, `VITE_BETSSON_LINK_CABA/PBA` y `VITE_BETSSON_BANNER_CABA/PBA`. Hasta entonces no cargar enlaces de campaña, píxeles ni imágenes remotas de Betsson.

**Pendiente:** autorización formal de `latente.cfd`, campañas y materiales oficiales para CABA/PBA; aceptación del mecanismo geográfico subnacional por compliance. País por IP + provincia elegida manualmente **no equivale a verificación de provincia**. Como mínimo, mantener anuncios apagados hasta resolverlo. El dominio temporal `workers.dev` no debe monetizarse sin autorización específica.

Si finalmente publicás desde Cloudflare Workers Builds, el frontend y los cambios de publicidad se pueden desplegar allí **aunque Railway no permita nuevos builds**. Los servicios de datos de Railway siguen siendo dependencias operativas y pueden verse afectados por incidencias de Railway.

## Reversión

La ruta `latente.cfd` no se cambia durante esta preparación. Si falla el Worker de prueba, dejá funcionando el sitio principal de Railway y corregí el Worker desde GitHub/Cloudflare. No hacer un redeploy del build viejo de nginx pensando que traerá el código nuevo.
