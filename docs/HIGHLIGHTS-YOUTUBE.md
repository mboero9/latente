# Latente · resúmenes de goles oficiales por partido

## Objetivo y límite de cobertura

Una vez que la API marque el partido como **FT, AET o PEN**, la ficha mostrará
**Resumen** (video, goleadores y minuto a minuto) y **Alineación**
(formación, titulares, suplentes, DT y jugador calificado si hay datos).
No se re-sube material audiovisual, ni se copian iframes ni HTML de otros portales.
Se utilizan únicamente videos públicos cuyo propietario habilita la inserción en YouTube.

Cuando no haya resumen confirmado, se mantiene el relato minuto a minuto y el
mensaje **«Todavía no hay un resumen verificado»**. No se inserta publicidad
disfrazada de video ni un video aleatorio basado en equipos parecidos.

## 1. Backend y rutina

- El proceso `ingest` de Railway conserva `*/10 * * * *`.
- Cada pasada consulta los feeds RSS públicos de canales previamente verificados;
  no usa YouTube Data API ni aumenta el número de consultas de API-Football.
- Los videos solo se aceptan cuando coinciden **ambos clubes, torneo cuando
  aparece en el título, finalización y fecha de publicación**.
- Los canales del organizador tienen prioridad sobre broadcasters;
  cuando aparece el oficial se reemplaza el respaldo en la base.
- Los partidos se procesan en orden editorial:
  **Argentina → MLS → Europa → resto de América**, priorizando fases
  finales y eliminatorias. No garantiza un video para todos los encuentros.
- El endpoint `GET /api/fixtures/{fixture_id}/highlights` solo lee PostgreSQL.
  No busca en YouTube al abrir una página.

## 2. Frontend

- `MatchMediaTabs`: pestañas accesibles **Resumen / Alineación**.
- En Resumen: poster 16:9 y botón de reproducción explícito con
  `youtube-nocookie.com`. Debajo, autores de goles y todos los eventos.
- En Alineación: esquema, titulares, suplentes, técnico y calificaciones.
- Diseño responsive (hasta 490px de ancho); enlace al video de origen como
  alternativa si el dueño impide embeberlo.

## 3. PostgreSQL y snapshots

Se reutiliza `sport_snapshots` sin migrar esquemas:

| columna | valor |
|---|---|
| sport | football |
| dataset | youtube |
| ref | ID de fixture |
| provider | youtube_rss |
| source_count | 1 |
| data | video_id, título, canal, channel_id, source_kind, league_id, published_at |
| updated_at | fecha de sincronización |
| note | justificación editorial del enlace |

Si la fuente no alcanza el nivel de confianza, **no se crea el snapshot**.
Al llegar un canal organizador puede reemplazar un video anterior de broadcaster.

## 4. Matriz de prioridad de fuentes

La matriz existe en `backend/app/youtube_highlights.py`. Para completar
cobertura, verificar antes los IDs públicos de canal mediante su página
original y su feed RSS. **No introducir IDs supuestos.**

| torneos (API-Football) | primera fuente (si publica resúmenes) | respaldo |
|---|---|---|
| Libertadores (13), Sudamericana (11) | canales oficiales CONMEBOL por copa | broadcasters con derechos |
| Primera A (128), ascenso (129, 130), Copa Argentina (134) | LPF/AFA y canales oficiales de competencia | medio verificado |
| MLS (253) | canal oficial MLS | FOX Soccer u otro medio verificado |
| Champions (2), Europa (3), Conference (848) | canales UEFA de competencia | broadcaster autorizado |
| Premier League (39) | Premier League | broadcaster verificado |
| LaLiga (140), Serie A (135), Bundesliga (78), Ligue 1 (61) | liga respectiva | broadcaster verificado |
| Brasileirão (71), Liga MX (262) y resto de América | liga/confederación respectiva | broadcaster verificado |
| FIFA (1), Concacaf (16) | FIFA / Concacaf | broadcaster verificado |

Canales con IDs localizados en perfiles públicos y activos en el proyecto:
- **Major League Soccer**, organización, ID `UCSZbXT5TLLW_i-5W8FZpFsg`
  (catálogo público de YouTube de Major League Soccer).
- **UEFA**, organización, ID `UCyGa1YEx9ST66rYrJTGIKOw`
  (Wikidata / perfil público UEFA).
- **ESPN Brasil**, broadcaster, ID `UCw5-xj3AKqEizC7MvHaIPqA`
  (perfil público ESPN Brasil).

Los antiguos IDs asignados a Premier League, ESPN Deportes y FOX Soccer
**se deshabilitaron** tras devolver 404 y discordancias de canal en Railway.
**Los canales específicos de CONMEBOL y LPF no se activan como oficiales
sin verificar su ID exacto y disponibilidad RSS**. El proveedor puede no
publicar resúmenes en YouTube o bloquear su reproducción por región.

Configuración opcional **`HIGHLIGHTS_CHANNELS_JSON`** del servicio `ingest`:
JSON de una lista de máximo 15 canales extras, con `channel_id` real, `name`,
`league_ids` y `kind` (organizer/broadcaster). Ejemplo de formato
*NO operativo hasta sustituir el identificador demostrativo por uno verificado*:

```json
[{"channel_id":"UCabcdefghijklmnopqrstuv","name":"CONMEBOL Sudamericana",
  "league_ids":[11],"kind":"organizer"}]
```

La variable no está activada por defecto. El algoritmo valida forma,
que la competición exista en la lista admitida y que el RSS confirme
el identificador publicado del canal. Añadir canales exige aprobación
editorial: un ID válido no garantiza la titularidad de un canal.

## 5. Control de calidad y fallback

- **FT/AET/PEN:** consultar snapshot verificado. Si existe: miniatura + iframe
  tras interacción. Si no: mostrar aviso y mantener minuto a minuto.
- **Partido no terminado:** sin reproductor ni búsqueda de resumen.
- Título que no mencione a ambos equipos, nombre de otro torneo, o video
  publicado antes del partido: se rechaza.
- Posibles limitaciones: embargo regional, bloqueo del iframe, retraso de
  publicación, cobertura RSS de solo los videos más recientes, videos borrados.
- Verificar desde computadora y celular, incluyendo contraste, scroll,
  navegación por teclado y reproducción limitada por el canal.
- Consultar los registros `youtube_highlights_channels` y
  `youtube_highlights_sync_unavailable` en Railway para conocer el estado
  real de la ingesta sin revelar credenciales.

**Estado de costes:** sin nuevos servicios, sin nuevo plan, cron a 10 minutos.


## Diagnóstico del 18/10/2026 y modo de recuperación

Los logs del cron confirmaron que YouTube devolvía respuestas `HTTP 200`
con un `yt:channelId` **distinto** del ID consultado. No es una validación
exitosa: **no deben insertarse videos de ese canal equivocado**. También
existía un `DetachedInstanceError` al leer snapshots de rugby tras cerrar
la sesión de PostgreSQL; corregido.

La ruta `/xml/feeds/videos.xml` también ha sido probada y puede devolver
un Atom sin `yt:channelId`. Se mantiene la verificación estricta: sin
identidad de canal, **no hay iframe automático**. La web muestra un enlace
externo claramente etiquetado que busca en YouTube los dos clubes, torneo y
fecha (el resultado no está verificado por Latente).

### Fallback oficial opcional, sin búsquedas caras

Se puede habilitar `YOUTUBE_API_KEY` **solo en las variables privadas del
servicio `ingest` de Railway**. No guardarla en GitHub, el frontend o archivos
de configuración. Es una clave creada en Google Cloud con **YouTube Data API v3**
habilitada; conviene restringirla a esa API. El sitio no puede crearla sin
acceso a un proyecto de Google Cloud administrado por el propietario.

Cuando el RSS falla y existe la clave, el worker consulta:
1. `channels.list(part=contentDetails,id=ID)`, para confirmar ID y playlist de
   subidas del canal real.
2. `playlistItems.list(part=snippet,contentDetails,playlistId=...)` para
   obtener hasta 50 videos recientes del canal y su fecha real.

Se comprueba que los videos pertenezcan al canal solicitado, además de los
dos equipos, el torneo y el rango de fechas. No se usa `search.list`.
Según la [calculadora de cuotas oficial de Google](https://developers.google.com/youtube/data/determine_quota_cost),
cada consulta anterior cuesta **1 unidad**: a 10 minutos serían aproximadamente
**288 unidades por canal/día** en el peor caso, antes de posibles duplicados,
frente a una cuota estándar de **10.000 unidades combinadas/día** en un proyecto
nuevo. Los límites pueden variar según el proyecto. Esto no representa una
garantía de costo cero, de cuota suficiente o de videos insertables. No se
habilita ni consume cuota adicional sin que el propietario configure la clave.

Tras configurar la variable, comprobar en Railway
`youtube_data_channel_valid uploads_returned=N` y
`youtube_highlights_channels=M matched=N`. **`matched>0` es la
confirmación de que hubo al menos un video correctamente asociado**, no solo
que el despliegue terminó correctamente.
