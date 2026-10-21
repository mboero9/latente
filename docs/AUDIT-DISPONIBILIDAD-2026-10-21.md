# Disponibilidad y seguridad de Latente — 21/10/2026

Base revisada: `67232b57fabe6eb6fc071f3fe090eea052eb2430`. Las horas de evidencia de Railway se expresan en UTC. Rama: `fix/availability-security-audit`. Las correcciones requieren revisión, integración y despliegue; un PR no acredita que producción ya haya cambiado.

## Evidencia y correcciones

| Hallazgo | Evidencia | Acción |
| --- | --- | --- |
| Nginx rechaza conexiones a API durante arranques | 101 respuestas 502 de la muestra: 13 con UA AdsBot y 88 de navegadores/otros; `connect() failed (111: Connection refused)` al puerto 8000 | Configuración explícita sleep=false para Nginx/API y corrección de la guía; aplicar a nuevos contenedores |
| Reinicios compatibles con sleep | 30 paradas de Nginx y 7 de API entre 04:05 y 13:41 sin nuevo despliegue exitoso | No atribuirlo a CPU o memoria; verificar campo sleep antes y después en plataforma |
| Calendario de handball/vóley devuelve 500 | `/api/extended/handball/upcoming` 04:10:08, `DetachedInstanceError` en `extended_sports.py:39` | Seleccionar JSON dentro de la sesión; prueba con sesión real que expira al commit |
| Imágenes legítimas devuelven 429 | 13:42:09, imágenes Vélez/Masantonio limitadas por `latente_page_ratelimit` | Separar `/images/` del límite HTML, sin excepciones por agente |
| Aviso de cuota prominente y traducción ambigua | Captura del usuario; regla genérica `Cuota` → `Odds` | Ocultar banner global de cuota para todos; mantener aviso discreto de frescura, fechas y fallas independientes; limitar traducción a cuotas numéricas |

Ventana especialmente clara: API apaga limpiamente a las 12:51:32; AdsBot recibe siete 502 a las 12:53:52–54; aparece `Starting Container` a las 12:53:53.320; las mismas rutas pasan a 200 desde las 12:53:55.324. Los mensajes de startup se ingieren en lotes y no dan el instante exacto en que se abrió el listener. User-Agent no autentica al crawler de Google.

Railway registraba 1.7036% de 5xx en 168 horas (1.572/92.273) y 1.9996% en 24 horas (270/13.503). API: máximo muestreado 0.2052 GB de memoria y 0.1569 CPU frente a límites 0.5 GB/1 CPU; no evidencia de OOM. PostgreSQL: disco muestreado 0.2063 GB en volumen 500 MB. No se ejecutó SQL ni se alteraron datos, contadores, esquema, volumen, credenciales o servicios.

El MCP omitió `sleepApplication` en las lecturas de configuración: **no se verificó directamente su booleano**. Los reinicios son compatibles con sleep y la guía existente lo recomendaba. Railway documenta que despertar puede causar 502 y que cambiar sleep exige desplegar nuevos contenedores. Los archivos por servicio contienen `deploy.sleepApplication=false`; deben seleccionarse en Settings tal como explica [DEPLOY-RAILWAY.md](DEPLOY-RAILWAY.md). No aplicarlos a ingesta/PostgreSQL. Mantener ambos servicios encendidos puede incrementar el consumo de Railway; no se cambió el plan.

Los healthchecks existentes `/api/health` consultan realmente la base y su timeout de despliegue es 180 s. Railway no los ejecuta como monitoreo permanente. El arranque espera PostgreSQL, serializa migraciones con un advisory lock y abre Uvicorn en `PORT`; Nginx escucha 8080 y conecta a API:8000 por DNS privado dinámico. No se identificó un desajuste de puertos o certificado. No se aumentaron timeouts: una conexión rechazada no espera a que venza el timeout.

La API envía `Cache-Control: no-store`; Nginx lo respeta. Por tanto su cache/stale configurado **no mitiga hoy los 502**. No se ignoró este header ni se simularon respuestas saludables: país del visitante, salud y estado deben continuar sin cache compartido. La prueba de integración comprueba caída/recuperación, igualdad del HTML por User-Agent, imágenes y aislamiento del país.

## Cuota deportiva

El estado `quota_exhausted` combina dos condiciones: solicitudes >= `API_DAILY_BUDGET` (predeterminado en código: 90, no lectura del valor de producción) o saldo informado por el proveedor igual a cero. La captura no distingue ambas. Cambiar el límite local solo es útil si el plan contratado tiene saldo real disponible; no amplía el plan del proveedor. No se modificaron variables, claves ni suscripciones.

`reserve()` bloquea y actualiza contadores en PostgreSQL, cuenta intentos fallidos y respeta el intervalo mínimo y las pausas/429. Reiniciar la aplicación no reinicia la cuota. El worker ya reserva parte del presupuesto para marcadores y pospone tareas de fondo cuando queda poco saldo. Las lecturas de visitantes consultan datos guardados, no gastan una llamada de API-Football por visita. No se justificó eliminar protecciones o subir arbitrariamente la cuota. El aviso puede ocultarse sin borrar datos ni fingir que están actualizados.

## Seguridad y Google Ads

No se encontró compromiso verificable en el código examinado. No se encontró tratamiento por User-Agent, redirección forzada a destinos externos, `eval`, `document.write` o inyección HTML peligrosa en el barrido de aplicación. Esto no certifica toda la infraestructura ni los scripts administrados fuera de Git.

Scripts observados: GTM `GTM-PGJRQPZL`, Google Ads `AW-18447823536`, GA4 `G-WGKG57N8FD`, AdSense y YouTube oficiales. El tag propio no dispara conversiones por polling o carga de página. Se corrigió un comentario que afirmaba incorrectamente que deshabilitar espacios publicitarios impedía toda conexión a proveedores: `index.html` carga los scripts por separado. No se deshabilitaron mediciones sin evidencia de abuso. La CSP limita scripts pero confía en GTM y permite destinos HTTPS para conexiones; los tags publicados deben auditarse aparte.

La sección de apuestas usa preferencias explícitas de país y 18+, no un detector de bots. `CF-IPCountry` es solo una pista no verificada, nunca control de acceso ni verificación de edad. La API no acepta un destino arbitrario para realizar peticiones y los adaptadores revisados usan hosts fijos. API y PostgreSQL no tienen dominio público ni TCP proxy. El bloqueo de rutas sensibles y métodos se conserva.

La auditoría del 19/10 en [Actions 39286261902](https://github.com/mboero9/latente/actions/runs/39286261902) no detectó vulnerabilidades, pero la nueva auditoría del PR sí identificó `certifi==2026.7.22`, `PYSEC-2026-4320` / `GHSA-6q48-6c7w-9gw2`, publicado el 20/10. El bundle confiaba en una raíz emSign afectada por claves intermedias comprometidas: un atacante con una de esas claves y posición en la ruta de red podría interceptar TLS. Se actualiza **solo certifi a 2026.10.19** en ambos lockfiles de Python, siguiendo la [recomendación del aviso](https://github.com/certifi/python-certifi/security/advisories/GHSA-6q48-6c7w-9gw2). Esto confirma una dependencia vulnerable, no que Latente haya sido explotado ni que originara los rechazos de Google. Requiere reconstruir las imágenes de API e ingesta que incluyen ese bundle, conservando PostgreSQL y sus datos. El PR habilita auditorías en `pull_request`; npm audit pasó con cero vulnerabilidades. No se realizó un escaneo de imágenes/OS.

Windsor, consulta del 21/10 sobre 12–21/10: `Performance Max-1` aparece `ENABLED` pero `NOT_ELIGIBLE`, motivo `HAS_ASSET_GROUPS_DISAPPROVED`; su grupo de recursos aparece `PAUSED` con `ASSET_GROUP_DISAPPROVED`. El plan conectado no permite forzar actualización; estos son los últimos datos disponibles, no confirmación en tiempo real. Las consultas de detalle de políticas de anuncios/assets no devolvieron información utilizable. El documento previo del repositorio registra `COMPROMISED_SITE`/`CIRCUMVENTING_SYSTEMS`; no se demostró que los 502 fueran la causa de esas etiquetas. No se crearon o cambiaron campañas, anuncios o apelaciones.

## Validación y límites

- Local: seis suites Node del frontend aprobadas; sintaxis Python y `git diff --check` correctos.
- Pendiente de registrar: CI del commit final (backend/PostgreSQL, build TypeScript/Vite, Docker, integración Railway y auditorías de dependencias).
- Se agregó un diagnóstico público de bajo volumen ejecutable en Actions: compara navegador/AdsBot, registra redirects sin seguirlos, cuota pública y descarga el GTM público para inspección. No ejecuta JavaScript ni prueba tráfico desde una IP real de Google.
- [Muestra pública 14:34 UTC](https://github.com/mboero9/latente/actions/runs/39617973944): portada, publicidad y robots devolvieron 200 con hashes idénticos para navegador/AdsBot/AdsBot móvil; health/status/leagues devolvieron 502 para los tres. HTTP redirigió 301 al mismo dominio HTTPS. Los cuerpos de error variaron de tamaño entre solicitudes; no se atribuye esa diferencia a cloaking sin evidencia causal. La cuota pública no pudo leerse porque status falló. GTM respondió 200, SHA-256 `c823469019b9c687db059cd765777385220ca3c9af02753139e7dff1b664eee7`; el análisis inicial de URLs encontró hosts de Google/YouTube/DoubleClick, sin marcador `__html`. Esto es una muestra estática, no una certificación de seguridad del runtime.
- La terminal de esta sesión no pudo conectarse al proxy saliente; se leyó y publicó la rama usando el conector GitHub. No confundir esa limitación con un error del sitio.
- Tras integrar: seleccionar archivos de configuración, desplegar API y Nginx y reconstruir ingesta para incorporar certifi corregido, comprobar commit activo/SUCCESS y probar después de más de diez minutos inactivos. No alterar la configuración de ingesta, PostgreSQL ni datos. Los rechazos de Ads requieren evidencia del recurso rechazado y revisión legítima posterior; no hay garantía de aprobación.

Referencias: [Serverless](https://docs.railway.com/deployments/serverless), [Healthchecks](https://docs.railway.com/deployments/healthchecks), [schema oficial](https://railway.com/railway.schema.json).
