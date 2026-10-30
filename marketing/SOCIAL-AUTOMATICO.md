# Latente: noticias, memes y reels automáticos

Autorización del titular del 30/10/2026: publicación automática en @latente.cfd,
generación y despliegue de los recursos necesarios, búsqueda de compilados y
jugadas de Messi priorizando material poco repetido. No habilita compras,
licencias pagas, publicidad paga ni mensajes a titulares de derechos.

## Operación

Se utiliza la conexión existente de Windsor.ai y una tarea de ChatGPT con cuatro
ejecuciones diarias, hora America/Buenos_Aires:

- 12:30 y 18:30: una noticia deportiva por ejecución.
- 20:30: búsqueda y, solo si hay derechos comprobados, un reel de Messi.
- 21:30: un meme original o con permiso verificado.

Los horarios son disparadores de trabajo: la verificación, CI y el despliegue
pueden retrasar la publicación. No son picos de audiencia medidos. Revisar
rendimiento a las dos semanas y ajustar a evidencia real.

Las fuentes se consultan en cada ejecución: fútbol mundial, NBA, NFL, NHL,
WNBA, F1, otros deportes, River, Boca y novedades reales del sitio latente.cfd.
Usar fuentes oficiales o corroboración independiente; no publicar rumores ni
hechos reciclados como nuevos. La IA resume hechos: no copia artículos.

## Placas y despliegue

El archivo `frontend/social/queue.json` contiene una cola editorial sin secretos.
`frontend/scripts/social_cards.py` renderiza únicamente elementos `ready`, con
evidencia vigente y gráficos originales de Latente. Usa exactamente
`frontend/public/latente-logo-3d.png`, sin regenerar la marca.

La etapa `social` del Dockerfile de Railway genera JPEG 1080x1350 y un índice en
`/instagram/automatico/index.json`. Cada imagen tiene una ruta con hash del
contenido y SHA-256 de los bytes. No se necesita Bannerbear, Buffer o Make para
esta implementación ni credenciales nuevas de Meta.

Antes de enviar a Instagram: crear rama y PR de la cola, comprobar CI,
integrar, esperar despliegue SUCCESS de nginx y validar por HTTPS que el índice
y la imagen correctos están servidos. Publicar con Windsor solo entonces.
Los servicios nginx, api e ingest ya seguían mboero9/latente:main al configurar;
las reglas watchPatterns de nginx incluyen frontend/**. No se cambian las
fuentes de Dev/Test/staging ni se activan programadores alternativos de GitHub.

Ejemplo de elemento (estructura, no noticia real):

```json
{
  "id": "aaaa-mm-dd-noticia-tema",
  "event_key": "deporte:protagonista:hecho:fecha",
  "kind": "news",
  "status": "ready",
  "date": "AAAA-MM-DD",
  "category": "FÚTBOL",
  "headline": "Titular original, confirmado y breve",
  "summary": "Resumen original de hasta 260 caracteres.",
  "caption": "Resumen, fuente con URL, pregunta breve y #Latente #LatenteContenidoID",
  "verification": {"status": "confirmed", "verified_at": "ISO8601_CON_ZONA"},
  "expires_at": "ISO8601_CON_ZONA",
  "visual_rights": {"type": "original_graphic", "owner": "Latente"},
  "sources": [{"name": "Fuente oficial", "url": "https://example.org/hecho", "primary": true}]
}
```

Para memes, `kind=meme`, `original_joke=true`; el generador actual admite
placas tipográficas originales. El permiso de una imagen externa no se deduce
del permiso de un artículo. Los materiales externos requieren evidencia de
derechos fuera de este generador antes de reutilizarlos.

El generador omite elementos rechazados individualmente y registra el motivo;
un fallo no bloquea las otras noticias. Los estados draft, pending_rights y
los elementos vencidos nunca se incluyen en el índice público.

## Reels de Messi

`frontend/social/reels-rights.json` separa candidatos y materiales aprobados.
Los primeros candidatos son archivos oficiales de juveniles/La Masia del FC
Barcelona y el archivo de MLS. Se descubrieron fuentes, no licencias de reuso.
Ninguno está aprobado ni descargado por esta configuración.

Para pasar a `approved` se exige: fuente original, titular que controla los
derechos de imagen/audio, prueba verificable de licencia o permiso para
Instagram y para la edición prevista, plazo/territorio cuando existan, archivo
MP4/MOV público que el titular permita utilizar y crédito exigido. No inferir
autorización por estar en YouTube, FIFA, un club, redes o bajo una etiqueta CC
puesta por un compilador sin derechos sobre el material subyacente.

Priorizar juveniles, asistencias, jugadas completas, entrenamientos y ángulos
autorizados poco repetidos. Evaluar similitud con el historial propio y señales
reales de difusión cuando sean accesibles; no afirmar exclusividad universal.
No saltar paywalls, descargar transmisiones sin licencia, quitar marcas de
agua ni atribuir propiedad de los clips a Latente.

Con autorización, crear vertical 9:16 preservando la jugada y el crédito,
subtítulos propios y logo discreto. Usar audio autorizado o propio. Comprobar
duración/formato contra el esquema actual de create_video_post de Windsor.
Sin licencia comprobada, omitir el reel y conservar el candidato para revisión.

Fuentes iniciales:
- https://www.fcbarcelona.com/en/videos/1693039
- https://www.fcbarcelona.com/en/videos/818133/young-messis-magic
- https://es.mlssoccer.com/clubes/inter-miami-cf/videos/
- https://www.archives.fifa.com/user_guide (acceso/licenciamiento comercial).

## Duplicados y confirmación

Antes de publicar, consultar Instagram y `marketing/social-published.json`.
Comprobar evento, URL canónica, texto, imagen y fecha argentina. Registrar un
marcador estable #LatenteContenido<ID> en el caption y guardar media_id,
permalink, published_at, event_key y SHA-256 después del éxito.

Una respuesta de envío ambigua se registra como `uncertain`: no reintentar
hasta consultar Instagram. Si no puede verificarse el historial o el acceso,
omitir y avisar. No asumir que los caches de Windsor son actuales; pedir el
campo data_fetched_at y comprobarlo. La conexión observada es Trial y no admite
force_refresh. No contratar planes para sortear límites.

Las tareas usan una sola conexión de publicación. Antes de crear otra tarea,
comprobar que no exista ya una accesible con el mismo alcance. Si se pierde
acceso a una tarea, no afirmar que se eliminó. No enviar publicaciones desde
GitHub Actions y desde ChatGPT en paralelo.

## Validación local

```sh
python -m pip install 'Pillow==12.0.0'
python -m unittest discover -s scripts/tests -p 'test_*.py' -v
python frontend/scripts/social_cards.py --manifest frontend/social/queue.json --logo frontend/public/latente-logo-3d.png --output /tmp/latente-social-preview
```

Las pruebas de esquema, derechos, vigencia, duplicados y render se ejecutan
en el job instagram de CI. Este código no publica por sí mismo; la tarea usa
la conexión autorizada y verifica el resultado real.


## Actualización visual del 30/10/2026

El titular pidió imágenes de noticias más elaboradas, noticia integrada en la
imagen y descripciones completas, además de GPT-6.1 Sol con razonamiento máximo.

Esta regla sustituye el estilo de placa tipográfica sencilla para NOTICIAS:
usar imagen protagonista, fotomontaje con derechos o ilustración editorial
original, composición profesional, profundidad, contraste y jerarquía clara.
Incorporar titular, hecho principal, datos clave, fuente y fecha dentro de la
imagen. Conservar el logo oficial como referencia y comprobar su aspecto.
Las ilustraciones de IA deben rotularse y no presentarse como fotos del hecho.

Generar con imagegen cuando no haya fotografía autorizada apta. Inspeccionar
texto, cifras, fuente y legibilidad. Conservar el original y preparar un JPEG
1080x1350 de entrega, sin recortar información. Publicar el archivo final como
frontend/public/instagram/editorial/<id-con-hash>.jpg y registrar su evidencia,
caption y hash en marketing/social-assets.json. Las piezas finales editoriales
se sirven directamente por HTTPS; no reemplazarlas por el render tipográfico
auxiliar de social_cards.py.

La descripción debe completar la noticia con aproximadamente 100-180 palabras
(dentro de 2200 caracteres), contexto comprobado, fuente y URL, una pregunta
pertinente, CTA a latente.cfd y hashtags. No inventar contexto ni repetir solo
el titular. Aplican los mismos controles de derechos, duplicados y despliegue.

Ejemplo de este acabado:
https://latente.cfd/instagram/editorial/leclerc-mexico-fp1-20261030-6d07c9c68697.jpg

Modelo de texto solicitado: gpt-6.1-sol; esfuerzo solicitado: max. Es una
preferencia registrada, no prueba de que el ejecutor de tareas esté configurado
así. La herramienta de actualización disponible no expone esos parámetros.
No afirmar que la selección se aplicó sin comprobar el selector real.
La generación de imágenes utiliza su herramienta especializada.

La imagen adjunta de referencia no estuvo disponible en el mensaje recibido;
no se afirma que se haya visto o reproducido una referencia ausente.
