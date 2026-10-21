# Latente completo en Railway, sin VPS

## Alojamiento y costo

Esta arquitectura de cuatro servicios funciona en Railway Hobby, que el titular indicó haber activado. Al 12/10/2026 tiene un mínimo de USD 5 mensuales aplicado a consumo; el uso adicional se factura aparte. No confundirlo con la suscripción de la API deportiva. El despliegue publicado es https://latente.cfd/ con dominio personalizado en nginx de Railway. La dirección https://nginx-production-c1c2.up.railway.app/ continúa como alternativa. No requiere Cloudflare para funcionar.

Para pruebas nuevas, Railway ofrece Trial de hasta 30 días con USD 5. Después, Free incluye USD 1 mensual, solo tres servicios y sin cron: **la configuración de cuatro servicios con cron de esta guía requiere Hobby fuera del Trial**. La base, memoria, CPU, disco y tráfico consumen saldo. Revisar consumo y copias de respaldo.

La API deportiva tiene límites propios: alojar gratis no habilita resultados ilimitados ni temporadas fuera del plan del proveedor. `SYNC_PROFILE=free` reduce la frecuencia; no equivale a marcadores en tiempo real. El README explica la clave y cobertura de API-Football.

## 1. Crear el proyecto en Railway

Si el proyecto `Latente` ya existe, reutilizalo. Solo para una instalación nueva, creá el proyecto y un ambiente `production`. Conectá el repositorio `mboero9/latente`, rama `main`. Todos los servicios deben estar en ese mismo ambiente. El proyecto usa cuatro servicios:

| Nombre | Fuente | Directorio raíz | Comando de inicio | Exposición |
| --- | --- | --- | --- | --- |
| `Postgres` | PostgreSQL de Railway | — | Predeterminado del proveedor | Solo red privada |
| `api` | `mboero9/latente` | `/backend` | `python -m app.hosted api` | Solo red privada, puerto 8000 |
| `ingest` | `mboero9/latente` | `/backend` | `python -m app.hosted ingest` | Sin dominio; worker continuo |
| `nginx` | `mboero9/latente` | `/` | Usar ENTRYPOINT del Dockerfile | Dominio HTTPS público, puerto 8080 |

Para `Postgres`, elegí **New → Database → PostgreSQL**. Conservá el volumen persistente que aprovisiona el proveedor. No publiques un TCP Proxy para la base: la app usa la conexión privada. Las referencias distinguen mayúsculas; adaptalas al nombre real del servicio.

Para los tres servicios de código, podés elegir **New → GitHub Repo** y ajustar Settings antes de desplegar. `api` e `ingest` detectan `backend/Dockerfile` desde su directorio raíz. Para `nginx`, agregá `RAILWAY_DOCKERFILE_PATH=deploy/railway/Dockerfile`. El build de Nginx incorpora también una copia compilada del frontend; no necesita volúmenes compartidos.

Para los servicios existentes, el PR incluye configuraciones por servicio: en **api → Settings → Config File**, seleccionar `/deploy/railway/api.railway.json`; en **nginx**, seleccionar `/deploy/railway/nginx.railway.json`. Las rutas de configuración son relativas a la raíz del repositorio, incluso cuando el servicio tiene raíz `/backend`. Conservar las raíces, variables y dominios existentes. No asignar estos archivos a `ingest` ni a PostgreSQL. Agregar los archivos al repositorio por sí solo **no cambia** los servicios: hay que seleccionar el archivo y desplegar su commit. También se pueden aplicar los mismos campos mediante Settings.

## 2. Variables de API e ingesta

Agregá estas variables **en ambos servicios**, `api` e `ingest`:

```dotenv
DATABASE_URL=${{Postgres.DATABASE_URL}}
DATA_MODE=demo
SYNC_PROFILE=free
API_DAILY_BUDGET=90
API_MIN_GAP_SECONDS=7
DB_POOL_MODE=none
WORKER_EXPECTED_INTERVAL_SECONDS=1800
LEAGUE_IDS=128,129,130,13,11,2,39,140,135,78,61,71
CORS_ORIGINS=https://latente.dimebag.workers.dev,https://latente.cfd,https://www.latente.cfd
```

La referencia `${{Postgres.DATABASE_URL}}` se pega literalmente en Railway. No la reemplaces por una contraseña en GitHub. El backend admite las URLs `postgresql://`, `postgres://` y `postgresql+psycopg://` sin modificar manualmente la clave. Para habilitar el catálogo global y la activación mediante clave compartida, seguir [DATOS-REALES.md](DATOS-REALES.md).

En `api`, conservar `PORT=8000`, healthcheck `/api/health`, timeout de 180 segundos, una réplica y reinicio **On Failure**, máximo 3 intentos. **Desactivar Serverless/sleep** (`deploy.sleepApplication=false`) y desplegar para que los nuevos contenedores adopten el cambio. La API es una dependencia de cada visita; dormirla introduce fallas de conexión durante el arranque. `DB_POOL_MODE=none` controla el pool de conexiones, no garantiza disponibilidad. Mantener PostgreSQL y su volumen existentes sin cambios.

El comando de inicio espera la base y ejecuta `alembic upgrade head` antes de arrancar. Usa un bloqueo PostgreSQL para que API e ingesta no ejecuten migraciones simultáneamente. No hace falta un quinto servicio de migraciones.

## 3. Programar la ingesta

En `ingest`, configurá:

| Campo | Valor |
| --- | --- |
| Cron Schedule | Vacío: worker continuo |
| Start Command | `python -m app.hosted ingest` |
| Restart Policy | `On Failure` |
| Réplicas | `1` |
| Healthcheck HTTP | Ninguno |

El arranque aplica migraciones pendientes, toma el bloqueo del worker y ejecuta el scheduler continuamente. Este es el modo observado en producción el 21/10/2026. La configuración anterior de cron ya no corresponde al comando `app.hosted ingest`; conservar el worker continuo existente.

El scheduler guarda en PostgreSQL los próximos vencimientos, reintentos y cuota diaria. Prioriza marcadores y reserva parte del presupuesto para ellos; tareas de fondo y cuotas de apuestas se posponen cuando queda poco saldo. La frecuencia efectiva depende de los intervalos configurados y del plan del proveedor. No reiniciar ni borrar contadores para intentar ampliar la cuota.

El estado del worker usa `WORKER_EXPECTED_INTERVAL_SECONDS` para su tolerancia de heartbeat. Con worker continuo, el valor recomendado es `0` (90 segundos de tolerancia); verificar la configuración existente antes de cambiarla. Esta corrección de disponibilidad no modifica variables ni la ingesta de producción.

Para datos reales, agregá `API_FOOTBALL_KEY=TU_CLAVE_API_FOOTBALL` **como secreto del servidor** y cambiá `DATA_MODE=api` en ambos servicios; luego redesplegá. En modo real, una clave ausente o cobertura restringida produce un aviso y nunca se reemplaza por resultados inventados. No uses nombres `VITE_` para claves o credenciales.

## 4. Publicar Nginx

Variables de `nginx`:

```dotenv
RAILWAY_DOCKERFILE_PATH=deploy/railway/Dockerfile
PORT=8080
API_HOST=${{api.RAILWAY_PRIVATE_DOMAIN}}
API_PORT=8000
```

Healthcheck: `/api/health`, timeout 180 segundos, una réplica, reinicio On Failure (3 intentos). **Desactivar Serverless/sleep** y desplegar, igual que en la API. Conservar el dominio existente y su puerto de destino `8080`. Solo para una instalación nueva usar **Networking → Generate Domain**. `TU_NGINX.up.railway.app` es un marcador.

Nginx consulta la API por la red privada y resuelve su DNS de nuevo al cambiar de contenedor. Esta configuración utiliza IPv4 privado de los proyectos nuevos de Railway. Un ambiente antiguo con red exclusivamente IPv6 requiere adaptar el listener de API y el resolver de Nginx.

Antes de conectar Cloudflare, verificá:

```bash
curl --fail https://TU_NGINX.up.railway.app/api/health
curl --fail https://TU_NGINX.up.railway.app/api/status
curl --fail https://TU_NGINX.up.railway.app/api/leagues
```

`health` debe dar `{"status":"ok"}` consultando realmente PostgreSQL. `status` declara `mode: demo` mientras se usen datos ficticios. Verificar el commit activo y estado terminal `SUCCESS` en ambos servicios. Los healthchecks de Railway solo comprueban el despliegue: no son monitoreo continuo ni eliminan fallas al despertar. Tras aplicar sleep=false, verificar también la primera petición después de más de diez minutos sin tráfico y los logs de reinicios. Un 200 con la aplicación ya caliente no demuestra la corrección.

Nginx conserva timeouts de conexión/lectura de 10/30 segundos; aumentarlos no arregla una conexión rechazada de inmediato. La política `Cache-Control: no-store` de la API impide que el cache configurado en Nginx sirva respuestas antiguas: no contar con `proxy_cache_use_stale` como solución al arranque. No ignorar globalmente ese encabezado, especialmente en `/api/health`, `/api/status` y `/api/visitor/country`.

## 5. Cloudflare opcional y dominio futuro

El frontend ya se sirve desde Nginx en Railway. Se puede usar esa dirección HTTPS como sitio principal sin desplegar nada en Cloudflare. Cuando se registre el dominio, agregarlo en **nginx → Networking → Custom Domain** y copiar los registros DNS exactos que indique Railway. No registrar ni cambiar DNS antes de disponer del dominio.

La opción siguiente permite alojar una segunda copia estática en Cloudflare; no es necesaria para que funcione Latente:

En el Worker existente `latente`, conectá GitHub con raíz `/`, deploy command `npx wrangler deploy` y `NODE_VERSION=24`. `wrangler.jsonc` ya ejecuta el build. Añadí **como variable de build**:

```dotenv
VITE_API_BASE_URL=https://TU_NGINX.up.railway.app
```

Volvé a compilar y desplegar. No agregues `/api` al final. El dominio de Railway ya incluye HTTPS; permite probar todo con `latente.dimebag.workers.dev` sin comprar ni configurar otro dominio. Agregar la variable solo en runtime no cambia un frontend ya compilado.

Para subir archivos manualmente desde GitHub Actions, ejecutá **Compilar frontend para Cloudflare** e indicá esa URL pública en `api_base_url`. Descargá el artifact `latente-cloudflare` de **esa ejecución**, extraelo y publicá todos sus archivos. El artifact del CI ordinario usa la API del mismo origen y no conoce tu dominio Railway.

Cuando `latente.cfd` esté en tu cuenta de Cloudflare, añadilo como Custom Domain del Worker y conservá HTTPS. El backend puede seguir usando su dominio `up.railway.app`; no es obligatorio crear `api.latente.cfd`. Para un dominio propio del backend, seguí los registros que Railway indique, esperá el certificado y usá SSL/TLS **Full (strict)** en Cloudflare antes de activar el proxy.

## 6. Qué está validado y qué depende de la cuenta

El CI prueba migraciones en PostgreSQL, ejecución única del cron, Nginx con frontend compilado, conexión privada de prueba y CORS para el Worker. Esto verifica los contenedores; **no acredita un despliegue en tu cuenta Railway ni en Cloudflare**. Para eso deben observarse servicios sanos y respuestas HTTPS desde los dominios publicados.

Prueba local equivalente (base desechable):

```bash
docker compose -f deploy/railway/compose.test.yml up -d --build
curl --fail http://localhost:8088/api/health
docker compose -f deploy/railway/compose.test.yml wait ingest
curl --fail http://localhost:8088/api/status
docker compose -f deploy/railway/compose.test.yml down -v
```

El último comando elimina **solo los recursos de ese proyecto de prueba**. No lo uses para limpiar una base real.

## Referencias oficiales

- [Trial y Free de Railway](https://docs.railway.com/pricing/free-trial).
- [Precios y consumo](https://docs.railway.com/pricing/plans).
- [Cron](https://docs.railway.com/cron-jobs).
- [Serverless](https://docs.railway.com/deployments/serverless).
- [Dockerfiles](https://docs.railway.com/builds/dockerfiles).
- [Red privada y dominios](https://docs.railway.com/networking/domains/working-with-domains).
