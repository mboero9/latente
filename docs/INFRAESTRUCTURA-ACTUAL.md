# Infraestructura real de Latente.ar

Verificación: 03/12/2026, desde 05:19 UTC. Proyecto Railway `357c8d6b-9d28-43c6-a2e4-c812065ff1ea`, entorno production `78008a95-c6bc-4292-a745-a55fbc407633`. Inventario leído de Railway; conexiones observadas en RailQL. No contiene credenciales.

![Arquitectura de producción](diagrams/latente-infraestructura.svg)

```mermaid
flowchart TD
  U[Visitantes] -->|HTTPS 443| C[DNS y proxy Cloudflare]
  C -->|HTTPS| E[Edge Railway]
  E -->|TCP 8080| N[Nginx y frontend Preact]
  N -->|HTTP privado 8000| A[FastAPI]
  A -->|PostgreSQL privado 5432| D[(PostgreSQL 18)]
  P[API-Sports y fuentes autorizadas] -->|HTTPS 443| I[Ingest único con watchdog]
  I -->|Snapshots y cuotas| D
  D -->|pg_dump| B[Backup existente]
  B -->|HTTPS 443| S[Bucket privado]
  G[GitHub PR y CI] -->|Main validado| R[Despliegues Railway]
  R --> N
  R --> A
  R --> I
  H[Generador horario existente] -->|Assets versionados| G
```

## DNS, red y direcciones

| Tramo | Evidencia | Estado |
| --- | --- | --- |
| `latente.ar` → Railway | CNAME requerido `y99rq7aw.up.railway.app`, dominio verificado, certificado válido, DNS propagado según Railway | Confirmado; la respuesta no devolvió `currentValue` |
| DNS público A | `104.21.16.21`, `172.67.165.247`; TTL 300 | Consulta Google Public DNS sobre HTTPS del 03/12; son direcciones del proxy, no IP fija del contenedor |
| DNS público AAAA | `2606:4700:3034::6815:1015`, `2606:4700:3033::ac43:a5f7`; TTL 300 | Consulta pública del 03/12; direcciones del proxy |
| Nameservers | `sergi.ns.cloudflare.com`, `norah.ns.cloudflare.com`; TTL 21600 | Confirmados por consulta NS; cabeceras públicas incluyen `cf-ray` y `cf-cache-status` |
| Dominio de servicio | `nginx-production-c1c2.up.railway.app`, destino 8080 | Confirmado |
| Edge → Nginx | IPv6 destino observado `fd12:7538:61a2:1:3000:203:4fdc:367a`, TCP 8080 a las 05:29 UTC | Dirección de réplica efímera |
| Nginx → API | Destino observado `::ffff:10.223.82.25`, TCP 8000 a las 05:32 UTC; script usa `api.railway.internal` por defecto | Conexión privada confirmada |
| API → PostgreSQL | Origen `fd12:7538:61a2:1:3000:1f2:9e5b:96e4`, destino `fd12:7538:61a2:1:e000:5:85e2:5f11`, TCP 5432 a las 05:29 UTC | Direcciones efímeras, sin proxy TCP público |
| DNS de base | Endpoint privado declarado `postgres`; nombre de servicio `Postgres` | No se ha publicado la URL de conexión |
| Proveedores, RSS y bucket | HTTPS 443 | Solo integraciones existentes y autorizadas |
| CIDR/VPC, firewall físico y resolver interno | No suministrados por el inventario disponible | Pendiente; no se inventan subredes ni reglas |

Las direcciones observadas no se fijan en código ni DNS: Railway puede reemplazarlas en cada despliegue. No se modificaron DNS ni exposición de puertos.

El proxy/DNS de Cloudflare sigue en el trayecto público; la desconexión anterior de los builds de GitHub/Workers no lo elimina. Railway conserva su dominio y origen verificados. Consultas reproducibles: `https://dns.google/resolve?name=latente.ar&type=A`, tipos `AAAA` y `NS`; se conservaron solo los registros públicos, sin credenciales.

## Servicios y persistencia

| Servicio | ID | Ejecución y región | Persistencia/exposición |
| --- | --- | --- | --- |
| nginx | `e38d1b88-4018-4e8d-b537-5a47506c7a52` | Dockerfile raíz de despliegue, región `iad`, 1 réplica | Única entrada pública; frontend estático y proxy `/api/` |
| api | `ee8faa48-2c1c-4333-b130-3e83ee7d320f` | `python -m app.hosted api`, `iad`, 1 réplica | HTTP 8000 privado, healthcheck `/api/health`, sin volumen |
| ingest | `16b9ab2e-050d-45c2-b172-e71862a7ba4f` | `python -m app.hosted ingest`, `iad`, 1 réplica | Worker persistente, lock de liderazgo PostgreSQL y política ALWAYS |
| Postgres | `62b07b8a-c670-4bde-813c-fc27ec1bff1a` | Imagen oficial Railway postgres-ssl:18, `iad` | Volumen 500 MB en `/var/lib/postgresql/data`; sin dominio o proxy TCP público |
| postgres-backup | `c81de709-c990-4135-9052-479bf39da105` | `/backup`, `us-east4-eqdc4a`, cron `0 3 * * *` UTC | Código conserva cadencia efectiva de 48 h y los 2 dumps verificados más recientes |
| Bucket de backup | `cc75f175-d1e2-4e68-9bce-d1d62dd468d7` | `latente-postgres-backups`, `iad` | Existente; no se activaron PITR/HA ni recursos adicionales |

API e ingest tienen límites configurados de 1 CPU y 500.000.000 bytes. Se restringió el build del backup a `backup/**` para evitar reconstrucciones ante cada edición gráfica; cron, datos y recursos permanecen iguales.

## Seguridad y entrega

Nginx conserva limitación de peticiones y conexiones, CORS explícito de API, métodos acotados, bloqueo de rutas sensibles, CSP con nonce, HSTS y cabeceras de seguridad. PostgreSQL no está expuesto públicamente. Las claves de proveedores y correo permanecen en variables protegidas: no se enumeran valores.

Los PR ejecutan las pruebas del sitio (`ci.yml`) y las auditorías. El servidor y los guiones se revisan cuando cambian (`ci-servidor.yml`), y Docker, Nginx y el Worker cuando cambia la infraestructura (`ci-despliegue.yml`): correr todo en cada cambio agotaba los minutos gratis de GitHub Actions. Al publicar, las pruebas del sitio corren además en el armado de Railway y, si fallan, queda la versión anterior. La ampliación DevSecOps agrega Opengrep, Gitleaks, Trivy y ZAP; estado y límites en [AI-DEVSECOPS.md](AI-DEVSECOPS.md). Cada entrega exige SHA correcto, checks completos, deployment SUCCESS y comprobación pública. Las placas conservan su publicador y grupo de concurrencia originales.

## Observabilidad y recuperación

| Señal | Fuente | Respuesta |
| --- | --- | --- |
| API, heartbeat y último éxito real | `/api/health`, `/api/status` | Distinguir servicio caído de proveedor sin cobertura |
| Snapshots, fechas, filas y diagnósticos | `/api/sports/{sport}/datasets` | Guardar evidencia por disciplina; un diagnóstico reciente no cuenta como datos recientes |
| Resumen en `/social/hora/` | API en vivo (`/api/news/activity`, `/api/fixtures`, `/api/scoreboard`) | Sin tarea programada ni edición guardada; si la API no responde, la página lo dice y reintenta. `scripts/social_hourly.py` quedó sin uso desde el 24/12/2026 |
| Planificador bloqueado | Watchdog monotónico PR #200 | Salida no exitosa tras 15 minutos sin progreso; Railway reinicia y PostgreSQL libera el lock |
| CPU, memoria, logs, HTTP y conexiones | RailQL, retención observada 7 días para logs/eventos y 90 días de métricas | Auditoría bajo demanda y seguimiento existente, sin nuevo servicio de monitoreo |
| Fallo del release | SHA, checks, health y deployment previo | Gate acotado para rollback de aplicación; nunca rollback automático de base |

`audit_public_stack.py` reutiliza endpoints que leen PostgreSQL y produce evidencia compatible con los cinco roles locales. No consume cuotas de API-Sports. Se incorpora al publicador existente y al seguimiento horario; no crea un segundo cron de publicación.

**Evidencia actualizada:** la edición consultada a las 06:04 UTC contiene 35 JPG; los 35 se comprobaron por HTTP, SHA-256, formato y dimensiones. NBA devuelve 13 encuentros de API-Sports y NHL 17 en la ventana consultada. MotoGP ya recuperó sus 22 fechas y los 21 resultados de Valencia del 29/11; conserva posiciones del 24/10 con `stale=true`, porque el endpoint oficial de posiciones devuelve HTTP 424. F1 responde desde Jolpica con 25 pilotos, 11 constructores y última carrera del 29/11. El estado de cada una de estas secciones se verifica por separado.

**Pendiente de cerrar:** dos ejecuciones `event=schedule` correctas del generador; recuperación de las tablas/datasets aún ausentes o limitados por suscripción; verificación de despliegue y primer snapshot automático ATP del PR #213; prueba real de restauración en entorno aislado; activación de inferencia local solo con hardware existente adecuado. Un HTTP 200 o un deployment SUCCESS no acredita esas condiciones.
