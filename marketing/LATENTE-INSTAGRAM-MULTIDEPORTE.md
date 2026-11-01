# Latente Instagram — contrato editorial multideporte de producción (2026-11-01)

## Objetivo
Ejecuciones sostenidas y verificables, sin reinterpretar instrucciones en cada ciclo.
Marca: **Latente** (usar exactamente `frontend/public/latente-logo-3d.png`).
Cuenta: **@latente.cfd**, ID `17841416083596666`. CTA visible dentro de TODAS las piezas: **«Seguilos en latente.cfd»** y URL completa en el caption **https://latente.cfd**.
Idioma: español de Argentina, fechas y horarios en `America/Argentina/Buenos_Aires`.
El usuario pidió tareas de **chat** con razonamiento máximo, no Work. Esto es una preferencia; la herramienta que programa automaciones no permite garantizar un modelo específico ni un nivel de razonamiento, y jamás se afirmará sin verificarlo.

## Despacho de 7 subflujos dentro de la tarea horaria existente
**Limitación constatada el 1/11/2026:** el plan permite 5 tareas activas y ya están ocupadas. No desactivar tareas laborales para liberar cupo. Los siete cron lógicos se ejecutan como **subflujos internos** del único task `6ae5144608288191a98f57606e069181`, que ya se ejecuta HOURLY en el minuto 30 (hora Argentina). No se crean siete automaciones independientes ni un publisher GitHub paralelo.
Cada ejecución revisa todos los deportes activos (disponibilidad, frescura, nuevos finales) y además asigna un deporte protagonista por la hora de inicio PROGRAMADA, no por una aleatoriedad que favorezca siempre al fútbol.

**Distribución obligatoria (hora de Argentina)**
| Hora | Subflujo editorial principal |
|---|---|
| 07:30 | Fútbol argentino: Liga Profesional, Copa Argentina, ascenso y Boca/River sin ignorar otros |
| 08:30 | Europa y copas UEFA; copas Libertadores/Sudamericana cuando activas |
| 09:30 | NBA/WNBA: agenda y resultados relevantes |
| 10:30 | NFL: semana, partidos, horarios y noticias |
| 11:30 | Rugby: Top14, Premiership, Pumas, URBA y otros activos |
| 12:30 | F1/MotoGP y noticia verificada de la franja (si se puede, deportes diferentes) |
| 13:30 | NHL/MLB/tenis/boxeo/MMA/cricket por rotación de **subcategorías con actividad** y déficit en últimos 7 días |
| 14:30–19:30 | Segunda pasada de disciplinas con agenda o evento importante no cubierto; a 18:30 se incluye noticia |
| 20:30 | Resultados/agenda general y reel solo con permisos de audio/video comprobados |
| 21:30 | Resultados/agenda general y meme original rotando disciplinas |
| 22:30–06:30 | Resultados nuevos, novedades en vivo, agendas próximas o noticias excepcionales verificadas, sin repetición |

- Cada subflujo busca, verifica, diseña y publica una pieza de ese deporte **solo si existen hechos/eventos relevantes nuevos y recursos correctos**. No sustituye automáticamente el deporte asignado por fútbol; si no hay actividad, deja constancia `sin_eventos` y usa el ciclo para el control general.
- La maestra es única responsable de preparar arte, registrar el candidato, desplegar assets y enviar con Windsor. Procesa un único envío de agenda por ciclo para evitar spam, con hasta 5 agendas diarias como objetivo, manteniendo resultados argentinos y noticias/reels/memes de sus franjas. Priorizar variedad cuando el día tenga actividad en varios deportes.
- Los subflujos no son procesos independientes ni agentes autónomos activos fuera del cron; son **siete instrucciones recurrentes** compartiendo una sola cola y un solo publicador. No prometer ejecución simultánea ni imagen publicada hasta que Meta confirme `media_id` y `permalink`.
- **GitHub Actions legado** `.github/workflows/instagram-publicaciones.yml` queda manual; mantener `INSTAGRAM_AUTOPUBLISH` desactivado. No montar pipelines secundarios ni credenciales duplicadas.
- **Fuente de verdad**: `marketing/social-published.json` + historial *fresco* de Instagram. Cada envío debe incluir `event_key`, `sport`, `target_date`, `fixture_ids`, `image_sha256`, `slot`, `marker`. Estados: `prepared` (arte no publicado), `sending` (reserva previa al envío), `published` (media_id confirmado), `published_pending_permalink`, `uncertain` (NO reintentar sin conciliación), `skipped` (motivo).
- Publicar únicamente con historial Instagram recién consultado, cuenta corroborada, checks de CI y despliegue nginx del commit correcto con `SUCCESS`, HTTPS público, JPEG <=8 MB, 4:5 o relación admitida y SHA-256 verificado. Después guardar media_id, permalink real y timestamp; un éxito sin permalink se conserva para conciliación, NO se reenvía.
- No recurrir a placeholders, enlaces de ejemplo, fotos ajenas sin licencia, suscripciones adicionales, publicaciones pagas ni clips sin licencia de video/audio.

## Catálogo y elección
Descubrir disciplinas y competiciones realmente activas en `https://latente.cfd/` y endpoints públicos del sitio; usar fuentes oficiales para corregir diferencias. No depender exclusivamente de los primeros 300 fixtures; paginar cuando corresponda. No consumir directamente cuotas pagas de terceros si la API del sitio ya entrega los datos.
Jerarquía de cobertura: fútbol argentino; ligas principales europeas; copas UEFA; Libertadores/Sudamericana; NBA/WNBA; NFL; NHL; rugby; F1/MotoGP; tenis; MLB; boxeo/MMA; cricket; el resto del catálogo activo.
No se exige noticia inventada para llenar cuotas. Ante actividad verificable, el subflujo programado debe producir **un candidato propio de esa competencia o grupo**, no reemplazarlo con fútbol. Si no hay novedad relevante, informar `sin_eventos_confirmados` y próxima comprobación.
La maestra y sus siete subflujos dan preferencia a la **diversidad semanal** y limita la publicación normal a una agenda por ciclo y, como objetivo editorial, no más de 5 agendas diarias sumadas. Las noticias de 12:30 y 18:30, reel de 20:30 si hay derechos, meme de 21:30 y finales argentinos nuevos mantienen sus reglas previas. Si el cupo está lleno, conservar un candidato vigente para el siguiente hueco, sin publicar tarde una agenda vencida.
Distinguir partido programado/en vivo/final; no convertir un parcial en final. Fechas y resultados oficiales; comprobar fixture IDs, liga, sede, localía y escudos. Ejemplo de error a evitar: **Racing de Santander vs Racing Club de Avellaneda son clubes distintos**. No confiar en el arte adjunto como fuente de datos: es una referencia **visual**, no de resultados u horarios.

## Estética visual OBLIGATORIA
Referencia del usuario: flyer adjunto «EL DEPORTE SIGUE MAÑANA — DOM 1 NOV 2026».
Inspiración **visual**, no reproducir datos ni reutilizar ese archivo como activo remoto:
- Portada premium tipo transmisión televisiva/afiche 3D, arena/estadio nocturno, iluminación azul cian y naranja, contraste profundo, destellos controlados, perspectiva y relieve realista; gradientes ricos y sombras sobre placas.
- Protagonista relevante al deporte: balón/cancha o jugadores (ilustraciones no documentales), casco/monoplaza F1, balón NFL, pelota NBA, rugby, raqueta, ring, hielo etc.; **no repetir siempre el balón de fútbol**.
- Cabecera con logotipo exacto Latente; titular conciso que se lea en pantalla móvil; competición y fecha; tarjetas legibles con enfrentamientos y escudos/logo originales *correctos*; horarios convertidos a Argentina; CTA final **«Seguilos en latente.cfd»**.
- Tamaño **1080×1350 (4:5)**, sin cortes; titular dominante, datos con contraste mínimo y márgenes amplios. Máximo 4 partidos legibles por lámina; para más encuentros, carrusel de hasta 10 imágenes.
- Preferir **arte de fondo editorial generado** o material sobre el que Latente tenga derechos y **superponer texto/datos/logos por render determinístico** (Pillow/SVG). No dejar que un generador de imagen invente cifras, escudos, texto, logos ni resultados. Si se genera una ilustración con IA, rotular «Ilustración editorial» y aclararlo también en caption. Sin foto falsa de un partido real.
- Logos y escudos de recursos originales del proyecto o fuentes permitidas para identificación editorial; nunca intercambiar clubes, inventar escudos ni asumir licencias. Si no se obtiene el correcto, usar nombre tipográfico verificado.
- Evitar placas tipográficas planas, imágenes con texto pequeño o el mismo fondo genérico en todos los deportes. Validar legibilidad, ortografía, colores, estadísticas, equipos, fecha y logo **antes** de subir.

## Datos, QA, artefactos y envío
1. Subflujo correspondiente a la hora: elegir evento(s) verificables y **no duplicados** de su competencia; leer `marketing/social-published.json`, `marketing/social-assets.json` y contenido social desplegado. Para noticias comprobar fuente primaria o dos independientes y fecha real; para eventos cotejar agenda oficial.
2. Generar imagen JPEG premium 1080×1350 con logo exacto, títulos/datos verificables y CTA. Para carrusel almacenar orden y lista de hashes. Usar rutas `frontend/public/instagram/editorial/<id>-<hash>.jpg` y ficha en `marketing/social-assets.json` con `id, event_key, sport, kind, target_date, sources, caption, status:prepared, image_urls/sha256, verified_at, expires_at, visual_origin/rights`. Anotar `producer`, `ready_for_master:true`, `source_checked_at`. Respetar formato preexistente si difiere.
3. Caption 100–180 palabras (o conciso para agenda extensa), contexto comprobado, horarios ARG, fuente/URL, pregunta, URL https://latente.cfd, 3–5 hashtags, marcador estable `#LatenteContenido<ID>`. El texto de imagen puede usar «Seguilos en latente.cfd».
4. Enviar cambio social mediante PR, esperar CI satisfactorio, integrar y comprobar nginx `SUCCESS` del commit correcto; validar URL pública, tamaño, hash y proporción. **No enviar a Instagram desde la especialista**. Solo declarar `ready_for_master` cuando el asset esté realmente accesible y verificado.
5. Maestra, fase de envío: revisar candidatos ordenados por urgencia, diversidad de disciplinas y fecha; comparar con IG y el registro; actualizar estado `sending` de forma transaccional/PR confirmado antes del llamado a Windsor, publicar 1 vez, reconciliar media_id, permalink, hora, hashes en registro; ante rechazo registrar error real y no enviar pieza dañada.
6. Si la edición de manifest o el despliegue colisiona con otra tarea, reconsultar `main`, rebasar y evitar sobrescritura; no hacer force push. Si se pierde acceso o no hay evidencia de producción, reportar bloqueo, **no decir “publicado”**.

## Configuración de los siete subflujos
- Argentina: Liga Profesional, Copa Argentina y otros torneos argentinos activos, Boca/River sin excluir a los demás.
- Europa y copas: Premier, LaLiga, Serie A, Bundesliga, Ligue 1, Champions, Europa y Conference; distinguir copas americanas en la maestra y cubrirlas en Argentina cuando sea relevante.
- NBA/WNBA: cruces destacados y tablas verificadas; datos NBA oficiales.
- NFL: semana completa, calendario oficial, equipos correctos, cambios de horario y DST.
- Rugby: Top14, Premiership, URBA/Pumas, Seis Naciones, Super Rugby/URC si activos.
- F1/MotoGP: sesiones y carreras confirmadas, circuitos, tiempos y posiciones sin inventar.
- Otros: NHL/MLB, tenis, boxeo/MMA y cricket con rotación obligatoria de subcategorías activas.

## Auditoría diaria
La maestra reporta solo actividad comprobada: cada disciplina escaneada, subflujo ejecutado, candidatos creados, piezas pendientes, publicaciones con enlaces permanentes, errores técnicos/permisos de Meta, verificaciones CI y despliegue. Revisar cobertura en 7 días: evitar sesgo a fútbol y recalibrar prioridad al deporte faltante si hubo eventos reales. No llamar resultado «publicado» porque existe imagen en repo o el frontend la sirve. La publicación es un paso independiente confirmado por Instagram.
