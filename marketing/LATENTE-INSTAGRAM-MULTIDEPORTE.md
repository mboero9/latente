# Latente Instagram — contrato editorial multideporte de producción (2026-11-01)

## Objetivo
Ejecuciones sostenidas y verificables, sin reinterpretar instrucciones en cada ciclo.
Marca: **Latente** (usar exactamente `frontend/public/latente-logo-3d.png`).
Cuenta: **@latente.cfd**, ID `17841416083596666`. CTA visible dentro de TODAS las piezas: **«Seguilos en latente.cfd»** y URL completa en el caption **https://latente.cfd**.
Idioma: español de Argentina, fechas y horarios en `America/Argentina/Buenos_Aires`.
El usuario pidió tareas de **chat** con razonamiento máximo, no Work. Esto es una preferencia; la herramienta que programa automaciones no permite garantizar un modelo específico ni un nivel de razonamiento, y jamás se afirmará sin verificarlo.

## Separación de responsabilidades — anticarreras
- **Editoras especialistas** (automaciones independientes): 1) Argentina; 2) Europa y copas; 3) NBA/WNBA; 4) NFL; 5) Rugby; 6) F1/MotoGP; 7) NHL/MLB/tenis/boxeo/MMA/cricket. Pueden investigar, verificar, diseñar, generar JPEG, crear PR, pasar CI, integrar cambios autorizados a assets sociales, verificar despliegue público y dejar **candidatos aptos** en `marketing/social-assets.json`. **NO ejecutan la acción de publicación en Instagram** para evitar carreras y cuotas simultáneas.
- **Tarea maestra** `6ae5144608288191a98f57606e069181`: única dueña del envío real con Windsor.ai. Cada hora procesa: (a) resultados finales argentinos nuevos; (b) candidatos preparados por especialistas; (c) las franjas de noticias, reels y memes ya acordadas. Selecciona como máximo **1 agenda multideporte lista por ciclo** y no repite publicaciones; el control de resultados es independiente.
- **GitHub Actions legado** `.github/workflows/instagram-publicaciones.yml` permanece manual; no activar `INSTAGRAM_AUTOPUBLISH`, ni crear un segundo proceso de envío. No duplicar credenciales.
- **Fuente de verdad**: `marketing/social-published.json` + historial *fresco* de Instagram. Cada envío debe incluir `event_key`, `sport`, `target_date`, `fixture_ids`, `image_sha256`, `slot`, `marker`. Estados: `prepared` (arte no publicado), `sending` (reserva previa al envío), `published` (media_id confirmado), `published_pending_permalink`, `uncertain` (NO reintentar sin conciliación), `skipped` (motivo).
- Publicar únicamente con historial Instagram recién consultado, cuenta corroborada, checks de CI y despliegue nginx del commit correcto con `SUCCESS`, HTTPS público, JPEG <=8 MB, 4:5 o relación admitida y SHA-256 verificado. Después guardar media_id, permalink real y timestamp; un éxito sin permalink se conserva para conciliación, NO se reenvía.
- No recurrir a placeholders, enlaces de ejemplo, fotos ajenas sin licencia, suscripciones adicionales, publicaciones pagas ni clips sin licencia de video/audio.

## Catálogo y elección
Descubrir disciplinas y competiciones realmente activas en `https://latente.cfd/` y endpoints públicos del sitio; usar fuentes oficiales para corregir diferencias. No depender exclusivamente de los primeros 300 fixtures; paginar cuando corresponda. No consumir directamente cuotas pagas de terceros si la API del sitio ya entrega los datos.
Jerarquía de cobertura: fútbol argentino; ligas principales europeas; copas UEFA; Libertadores/Sudamericana; NBA/WNBA; NFL; NHL; rugby; F1/MotoGP; tenis; MLB; boxeo/MMA; cricket; el resto del catálogo activo.
No se exige noticia inventada para llenar cuotas. Ante actividad verificable, cada especialista debe crear **un candidato propio de esa competencia o grupo**, no reemplazarlo con fútbol. Si no hay novedad relevante, informar `sin_eventos_confirmados` y próxima comprobación.
La maestra da preferencia a la **diversidad semanal** y limita la publicación normal a una agenda por ciclo y, como objetivo editorial, no más de 5 agendas diarias sumadas. Las noticias de 12:30 y 18:30, reel de 20:30 si hay derechos, meme de 21:30 y finales argentinos nuevos mantienen sus reglas previas. Si el cupo está lleno, conservar un candidato vigente para el siguiente hueco, sin publicar tarde una agenda vencida.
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
1. Especialista: elegir evento(s) verificables y **no duplicados** de su competencia; leer `marketing/social-published.json`, `marketing/social-assets.json` y contenido social desplegado. Para noticias comprobar fuente primaria o dos independientes y fecha real; para eventos cotejar agenda oficial.
2. Generar imagen JPEG premium 1080×1350 con logo exacto, títulos/datos verificables y CTA. Para carrusel almacenar orden y lista de hashes. Usar rutas `frontend/public/instagram/editorial/<id>-<hash>.jpg` y ficha en `marketing/social-assets.json` con `id, event_key, sport, kind, target_date, sources, caption, status:prepared, image_urls/sha256, verified_at, expires_at, visual_origin/rights`. Anotar `producer`, `ready_for_master:true`, `source_checked_at`. Respetar formato preexistente si difiere.
3. Caption 100–180 palabras (o conciso para agenda extensa), contexto comprobado, horarios ARG, fuente/URL, pregunta, URL https://latente.cfd, 3–5 hashtags, marcador estable `#LatenteContenido<ID>`. El texto de imagen puede usar «Seguilos en latente.cfd».
4. Enviar cambio social mediante PR, esperar CI satisfactorio, integrar y comprobar nginx `SUCCESS` del commit correcto; validar URL pública, tamaño, hash y proporción. **No enviar a Instagram desde la especialista**. Solo declarar `ready_for_master` cuando el asset esté realmente accesible y verificado.
5. Maestra: revisar candidatos ordenados por urgencia, diversidad de disciplinas y fecha; comparar con IG y el registro; actualizar estado `sending` de forma transaccional/PR confirmado antes del llamado a Windsor, publicar 1 vez, reconciliar media_id, permalink, hora, hashes en registro; ante rechazo registrar error real y no enviar pieza dañada.
6. Si la edición de manifest o el despliegue colisiona con otra tarea, reconsultar `main`, rebasar y evitar sobrescritura; no hacer force push. Si se pierde acceso o no hay evidencia de producción, reportar bloqueo, **no decir “publicado”**.

## Responsables por segmento
- Argentina: Liga Profesional, Copa Argentina y otros torneos argentinos activos, Boca/River sin excluir a los demás.
- Europa y copas: Premier, LaLiga, Serie A, Bundesliga, Ligue 1, Champions, Europa y Conference; distinguir copas americanas en la maestra y cubrirlas en Argentina cuando sea relevante.
- NBA/WNBA: cruces destacados y tablas verificadas; datos NBA oficiales.
- NFL: semana completa, calendario oficial, equipos correctos, cambios de horario y DST.
- Rugby: Top14, Premiership, URBA/Pumas, Seis Naciones, Super Rugby/URC si activos.
- F1/MotoGP: sesiones y carreras confirmadas, circuitos, tiempos y posiciones sin inventar.
- Otros: NHL/MLB, tenis, boxeo/MMA y cricket con rotación obligatoria de subcategorías activas.

## Auditoría diaria
La maestra reporta solo actividad comprobada: cada disciplina escaneada, candidatos creados, piezas pendientes, publicaciones con enlaces permanentes, errores técnicos/permisos de Meta, verificaciones CI y despliegue. Revisar cobertura en 7 días: evitar sesgo a fútbol y recalibrar prioridad al deporte faltante si hubo eventos reales. No llamar resultado «publicado» porque existe imagen en repo o el frontend la sirve. La publicación es un paso independiente confirmado por Instagram.
