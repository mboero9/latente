# Notas propias de Latente

Las notas se escriben en archivos JSON, se validan y se publican como páginas estáticas. No usan la base de datos ni la API.

| Idioma | Página | Países que cubre |
| --- | --- | --- |
| Español | `/noticias/` | Argentina, España y Sudamérica de habla hispana |
| Inglés | `/en/news/` | Estados Unidos, Canadá y Reino Unido |
| Portugués | `/pt/noticias/` | Brasil y Portugal |

La sección se llama **Latente News** en los tres idiomas y se arma como la portada de un diario: la nota más nueva va grande, con dos al costado, y las demás en filas de distinto ancho. Primero va el día más nuevo y, dentro de cada día, las notas siguen el orden de los deportes: fútbol, NBA y después los más seguidos en los países de cada idioma (`ORDEN` en `frontend/scripts/notas/modelo.mjs`, pedido de Martín del 25/12/2026). Los accesos por deporte usan ese mismo orden. Dentro de un deporte manda `publicado`: la nota principal del día es la última de fútbol que se publica.

Arriba, en la barra, va el logo de la portada y al lado «news» chica (`latente-news-barra.webp`, con el mismo alto y la misma línea de base que `latente-logo-420.webp`); el primero lleva al inicio y la segunda, a la sección. La página no repite el logo grande: ese queda en el bloque de noticias de la portada.

El logo de Latente News es el logo original de la portada (`frontend/public/latente-logo-3d.png`), sin cambios, con «news» más chica al lado: la misma letra en 3D, en cursiva, blanca y sombreada, sin punto al final. Está en `frontend/public/images/brand/latente-news-cursiva-<claro|oscuro>-<560|1120>.webp`. Se dibuja con `node tools/notas/marca.mjs carpeta` y después se recorta y se achica (si cambia el dibujo, conviene cambiar también el nombre del archivo, porque los navegadores guardan las imágenes una hora); las dos versiones son para el tema claro y el oscuro.

La cabecera lleva solo la fecha a la izquierda y el clima a la derecha, sin países. La fecha se pone al día en el navegador. El clima sale de `/api/clima` (`backend/app/clima.py`), con datos de MET Norway (CC BY 4.0, citados al pie; Martín aceptó sus condiciones el 23/12/2026): la ciudad se elige por la zona horaria del navegador, sin pedir la ubicación, y si no hay dato no se muestra nada. Los accesos a cada deporte usan los mismos logos que el menú de la aplicación (`frontend/scripts/notas/logos.mjs`).

La zona de noticias de la portada y el acceso «Noticias» del menú siguen el selector de idioma del sitio. En la página de un deporte que todavía no tiene notas propias se conserva la zona anterior de titulares: título, medio y enlace, sin la foto del medio, porque no hay licencia para mostrarla. Lo mismo vale para `/social/hora/` y el boletín por correo.

## Dónde está cada cosa

- `frontend/content/notas/<es|en|pt>/<slug>.json`: una nota por archivo.
- `frontend/public/images/notas/<idioma>/<slug>.jpg`: su portada ilustrada, 1280×720.
- `frontend/public/images/notas/fotos/`: fotos propias o con permiso que carga Martín. Las de Wikimedia Commons, Pexels y Unsplash no se copian: se muestran desde su servidor.
- `tools/notas/`: dibuja las portadas en 3D (Three.js en Chromium sin ventana).
- `frontend/scripts/notas/`: reglas (`modelo.mjs`), gráficas (`graficas.mjs`), páginas (`paginas.mjs`) y armado (`construir.mjs`, corre al final de `npm run build`).

## Reglas editoriales

1. Cada nota se escribe con palabras propias, sobre un hecho actual. No se traduce ni se parafrasea oración por oración una nota ajena.
2. Todo dato (cifras, fechas, horarios, nombres, resultados) tiene que coincidir en dos medios distintos o más. Lo que figura en uno solo se omite. Si dos medios se contradicen, el dato no va.
3. Firma: `latente. news` en todas las notas (campo `autor`). No se inventan declaraciones, presencia en el lugar ni entrevistas propias.
4. La página no muestra de dónde sale la información: solo la firma `latente. news` (pedido de Martín, 24/12/2026). Los medios usados se anotan igual en `fuentes`, con el enlace a la nota exacta, y quedan en el archivo para poder revisar un dato. No se anotan páginas que no se leyeron. En el texto no se nombra al medio, con una excepción: la primicia o el rumor que tiene un solo medio, porque publicarlo como propio sería decir que Latente lo confirmó.
5. Citas textuales: una por medio como máximo y de menos de 15 palabras.
6. Gráficas y portadas siempre propias. Las ilustraciones propias no incorporan imágenes ajenas, escudos ni logos oficiales. Las fotografías periodísticas autorizadas se admiten según la sección Foto. Los equipos se reconocen por su nombre y los colores de la camiseta. Las fotos reales siguen las reglas de [Foto](#foto).
7. Un rumor se presenta como rumor. No se escriben notas sobre la vida privada, la salud o causas judiciales de personas salvo que sea el hecho deportivo del día y esté confirmado oficialmente.
8. Cada idioma cubre solo sus países. Una nota no se traduce a los otros idiomas.
9. Tono: claro y concreto, con frases completas. Español rioplatense; inglés estadounidense, o británico si el tema es del Reino Unido; portugués de Brasil.
10. Si se descubre un error después de publicar, se corrige el archivo y se agrega `"actualizado"` con la fecha y hora.

## Cubrir todas las actividades

El menú del sitio tiene fútbol, NBA, MLS, Fórmula 1, NFL, MLB, NHL, hockey césped, rugby, póker, MMA · UFC, boxeo, WNBA, básquet, tenis, pádel, MotoGP, golf, bádminton y cricket. Cada una tiene que tener notas en los tres idiomas, no solo fútbol.

1. Antes de elegir los temas del día, ver qué le falta a cada idioma:

   ```bash
   for i in es en pt; do echo "== $i"; for d in futbol nba mls f1 nfl mlb nhl hockey rugby poker mma boxing wnba basketball tenis padel motogp golf badminton cricket; do echo "$(grep -l "\"deporte\": \"$d\"" frontend/content/notas/$i/*.json | xargs -r grep -h '"publicado"' | sort | tail -1 | cut -d'"' -f4) $d"; done | sort; done
   ```

2. En cada idioma, por lo menos la mitad de las notas del día va a las actividades que salen primero en esa lista: las que no tienen ninguna y las que hace más que no se actualizan.
3. El ángulo es siempre el de los países de ese idioma: en español, un argentino, un español o un sudamericano; en inglés, Estados Unidos, Canadá o el Reino Unido; en portugués, Brasil o Portugal. Si es una competencia de afuera, sirve contar a qué hora se ve.
4. Si una actividad no tiene ninguna noticia verificable en dos medios, se pasa a la siguiente. No se rellena.
5. En póker no se promocionan salas, bonos ni apuestas: solo torneos y resultados.

## Cupo diario y publicación web

Desde el 31/12/2026 rige un máximo de cuatro notas nuevas entre los tres idiomas, incluyendo las manuales. La fecha sale de `publicado` en Buenos Aires. Correcciones y portadas nuevas mantienen fecha, slug y turno. No cambiar la fecha para liberar cupos. La numeración identifica plazas, no horas. Una reserva pendiente ocupa una plaza pero no cuenta como publicación confirmada.

1. Revisar main, PR abiertos, índice y sitemap de noticias. Reusar el mismo identificador para la misma noticia. Si hay dudas sobre un envío, verificar su estado antes de reservar.
2. Desde un clon con origin en el repositorio de Latente, consultar y reservar. Usar un identificador de hecho estable, con protagonistas, fecha y etapa. Para una actualización no crear otra nota. Ejemplo de sintaxis para una nueva edición:

```bash
npm --prefix frontend run notas:cupo -- estado
npm --prefix frontend run notas:cupo -- reservar es mi-nota-nueva evento-fecha-previa accion-retrato
```

3. Copiar sólo el arreglo `integrar` al archivo indicado por `archivo` en la rama del PR. Contiene las notas ya integradas y la nueva. No incorporar las reservas de otros PR. Si `publicada` es verdadero, ya está integrada. En cada PR incluir la portada 1280 × 720, el JSON y el registro del día. Conservar los turnos ya publicados. Nunca fusionar la rama de reservas.
4. Usar una composición distinta por nota. Opciones: `accion-retrato`, `panoramica`, `secuencia`, `duelo`, `detalle`, `mosaico`. Variar encuadre, pose y fondo. Incorporar la marca original de Latente y los escudos o logos reales como archivos separados. Verificar camisetas con fuentes oficiales de la temporada, documentar referencias en `portada.archivoEditorial`, abrir la imagen y revisar identidades, recortes y legibilidad. Usar fotografías propias o autorizadas y rotular toda recreación como ilustración. El control automático detecta archivos idénticos y formatos declarados repetidos. La exactitud visual requiere revisión editorial.
5. Ejecutar `npm --prefix frontend run notas:revisar`, pruebas y build. Antes de integrar, repetir `verificar` con los mismos argumentos de la reserva, actualizar la rama desde main y comparar el archivo con `integrar`. Si cambió la base, repetir validaciones. Cumplir los controles de producción del proyecto. Railway compila desde main y vuelve a controlar el registro aunque no haya Git en la imagen. Comprobar nginx, URL, portada e índice.
6. Para abandonar una reserva, confirmar que no se publicó ni queda un PR activo y usar `liberar` con los mismos argumentos. No caducan dentro del día. A medianoche comienza un registro independiente. No integrar una edición vencida como si fuera actual.

### Sin clon local

Usar el mismo protocolo en GitHub. Leer main y la rama `editorial/cupos-AAAA-MM-DD` (hora argentina). Tomar las notas publicadas de `frontend/content/cupos/AAAA-MM-DD.json` y las reservas de `reservas.json` de esa rama. Cada fila contiene `idioma`, `slug`, `hecho`, `formato` y `turno` (1 a 4). Unir filas idénticas una sola vez. Rechazar discrepancias, datos inválidos, falta de acceso y colisiones. Si no existe la rama, crearla directamente en el primer commit con reservas basado en main. Para actualizar, hacer un commit hijo del SHA leído y avanzar la referencia sólo por fast-forward con SHA esperado. Si otro editor se adelantó, releer y recalcular. No forzar referencias. Volver a comprobar main y la reserva antes de integrar. Este mecanismo coordina a quienes lo usan. No reemplaza protecciones de rama.

## Instagram

La distribución está suspendida hasta autorización expresa. No enviar ni programar publicaciones. La referencia siguiente describe material local para uso futuro.

```bash
node tools/notas/instagram.mjs frontend/content/notas/es/mi-nota.json   # deja todo en /tmp/instagram/mi-nota/
```

- `1.jpg`: la portada en vertical (1080 × 1350). `2.jpg` a `4.jpg`: una placa por gráfica de la nota, hasta tres. Se miran antes de publicar.
- `alt.json`: la descripción de cada imagen, en el mismo orden.
- `texto.txt`: el posteo, con la firma «latente. news», sin fuentes. Antes de publicar se le suma un gancho en la primera línea y una pregunta al final de los párrafos; no puede pasar de 2200 caracteres.

La foto real de la nota no va en Instagram: ahí no hay forma de enlazar la licencia. Las imágenes no se suben al repo.

## Formato

```jsonc
{
  "idioma": "es",
  "slug": "equipo-hecho-dato",            // minúsculas sin tildes, tres palabras o más; igual al nombre del archivo
  "deporte": "futbol",                    // futbol, mls, rugby, nba, f1, tenis, padel, nfl, nhl, mlb, wnba, basketball, hockey (césped), boxing, mma, poker, badminton, motogp, motor, golf, cricket, volleyball, handball, otros
  "paises": ["AR"],                       // es: AR ES UY CL PY BO PE CO EC VE · en: US CA GB · pt: BR PT
  "competicion": "Liga Profesional",
  "titulo": "Entre 20 y 100 caracteres",
  "bajada": "Entre 50 y 230 caracteres",
  "autor": "latente. news",
  "publicado": "2026-12-23T12:06:00-03:00",
  "foto": { },                            // ver abajo; se omite si no hay una buena con licencia
  "portada": { },                         // ver abajo; siempre va
  "cuerpo": [
    { "tipo": "p", "texto": "Entre 130 y 800 palabras en total. Admite **negrita**." },
    { "tipo": "h2", "texto": "Subtítulo" },
    { "tipo": "grafica", "clase": "barras", "titulo": "…", "bajada": "unidad", "datos": "de quién son los datos, al 22 de diciembre", "filas": [] },
    { "tipo": "video", "youtube": "R8FOn4j7ntE", "titulo": "Qué se ve, con equipos y fecha.", "canal": "NBA" } // opcional, ver abajo
  ],
  "enlaces": [{ "texto": "Tabla", "url": "/#/table/128" }],
  "fuentes": [{ "medio": "…", "titulo": "…", "url": "https://…" }] // no se muestran, pero son obligatorias
}
```

### Gráficas del cuerpo (una como mínimo)

| `clase` | Para qué sirve | Campos |
| --- | --- | --- |
| `barras` | Comparar cantidades | `filas: [{nombre, valor, rotulo?, color?, destacado?}]`. `color` solo si identifica a un equipo; si no, `destacado` en la fila de la que habla la nota |
| `proporcion` | Partes de un total | `partes: [{nombre, valor, rotulo, color?}]` |
| `cifras` | Dos a cuatro números clave | `items: [{valor, texto}]` |
| `tabla` | Posiciones, fixture, camino en un torneo | `columnas`, `filas`, `destacadas?` (índices de filas), `encabezado?` (columna que nombra la fila) |
| `marcador` | Resultado con parciales | `equipos: [{nombre, color, parciales?, puntos, gano?}]`, `parciales?` (títulos), `total?` |
| `cronologia` | Pasos en el tiempo | `hitos: [{fecha, titulo, texto?, destacado?}]` |

`datos` no se muestra: en la página sale solo la fecha de corte, si el texto termina en «, al 22 de diciembre». Los colores van como `#rrggbb`. La gráfica tiene que sostener lo que dice la nota, con números verificados; nunca se completa con valores estimados.

### Video

Una nota puede llevar hasta dos videos, normalmente insertados con el reproductor de YouTube. No se descargan, no se resuben (tampoco a Instagram) y no se tapan.

**Excepción explícita, 26/12/2026:** un video entregado por el responsable de Latente cuya edición y republicación haya autorizado expresamente puede adjuntarse como MP4 local, sin ampliar el permiso a otros materiales. Se registra `archivo`, `titulo`, `canal`, `origen` y `permiso` en el bloque `video`; el archivo queda en `frontend/public/videos/notas/` y se conserva el crédito de origen. Se aplica a la nota de Notts County–Cambridge United del 26/12/2026. El reproductor no inicia automáticamente.

1. Solo del canal que hizo el video o tiene los derechos: la liga, el torneo, el equipo o una señal que transmite esa competencia. Nunca de canales de fanáticos ni recopilaciones, aunque tengan más visitas.
2. `youtube` son los 11 caracteres del enlace. Para confirmar el título y el canal: `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=CODIGO&format=json`. Si responde 401, el canal no permite insertarlo y no va.
3. Tiene que ser del hecho, o del protagonista de la nota. El título dice qué es y de cuándo, para que nadie lo tome por algo de hoy.
4. Si no hay uno que cumpla, la nota va sin video. `canal` se completa siempre y no se muestra, porque ya lo dice el reproductor. Al pie queda el enlace a YouTube, porque algunos canales limitan sus videos por país.

### Foto

**Actualización editorial (26/12/2026): no incorporar nuevas fotografías de Wikimedia Commons en Noticias.** Usar primero imágenes aportadas y autorizadas por Martín o fotografías de medios con autorización comprobada y sin obligación de crédito visible. Para las imágenes propias aportadas por Martín, `foto.archivo` se aloja en Latente, `autor` es `latente. news`, `licencia` es `permiso` y se registra la autorización en `permiso` sin publicarla. La nota lleva únicamente la firma editorial habitual; no inventar nombres de fotógrafos ni suprimir atribuciones exigidas por licencias ajenas. Las imágenes de Wikimedia ya publicadas se conservan hasta disponer de un reemplazo pertinente y autorizado; las referencias históricas son solo para mantenimiento, no para nuevas portadas.

**Política prioritaria de fotografías periodísticas (25/12/2026).** Martín confirma que Latente cuenta con autorización para utilizar fotografías de medios. Se priorizan imágenes reales del hecho o protagonista de cada noticia, de Reuters, AP, ESPN, BBC Sport, Olé, Motorsport y demás fuentes autorizadas, siempre dentro del alcance de la autorización correspondiente. Registrar el medio, fotógrafo, enlace original, fecha y referencia del permiso; respetar los créditos y condiciones exigidos. Usar el formato existente `archivo` con `licencia: permiso` y el campo `permiso` documentado abajo. Esta política aplica a noticias existentes y futuras, en todos los idiomas, y prevalece sobre las preferencias de fotos genéricas de archivo descritas más abajo. No presentar una foto antigua como actual ni usar una imagen sin correspondencia comprobada. Si no hay foto autorizada y pertinente, mantener la portada propia. No modificar la estética del sitio. La confirmación del titular no sustituye el registro de las condiciones específicas de cada fuente.

Con `foto`, la nota y sus tarjetas muestran la foto real. Las notas van sin créditos a la vista (pedido de Martín, 24/12/2026), así que solo sirven fotos cuya licencia no obliga a mostrarlo: Unsplash, Pexels, CC0, dominio público y las propias. CC BY y CC BY-SA son libres, pero lo exigen, y `notas:revisar` las rechaza. Hay dos excepciones: una foto cedida por otra persona, que lleva su nombre, y una CC que Martín haya aceptado para esa nota en particular, con `"conCredito": true`. En las notas automáticas no se usa `conCredito`. `autor` se completa siempre: queda en el archivo y en los datos para buscadores. La portada ilustrada se sigue dibujando siempre: es la imagen al compartir el enlace y aparece sola si la foto no carga o si la nota no tiene foto.

```jsonc
{
  "commons": "Nombre del archivo.jpg", // nombre del archivo en Wikimedia Commons, sin «File:»
  "ancho": 6466, "alto": 4311,             // medidas del original; 1000 píxeles de ancho o más, mejor apaisada
  "autor": "Nombre del autor",            // tal como figura en Commons
  "licencia": "CC0",                       // CC0 o Public domain
  "alt": "Qué se ve, en el idioma de la nota",
  "epigrafe": "Qué es y de cuándo es: «La Bombonera vista desde el campo de juego, en noviembre de 2022.»"
}
```

Las de Pexels y Unsplash cambian la primera parte y no llevan `licencia`, porque la pone el sitio:

```jsonc
{ "pexels": "https://www.pexels.com/photo/aerial-view-of-santiago-bernabeu-stadium-33845032/", "ancho": 4000, "alto": 2250, "autor": "Caio Cezar", "alt": "…", "epigrafe": "…" }
{ "unsplash": "photo-1770029601736-22c1fcbeab54", // sale de la dirección de la imagen, images.unsplash.com/photo-…
  "enlace": "https://unsplash.com/photos/race-car-in-pit-stop-with-crew-members-during-nighttime-SUH9PbfKeOo", // la página de la foto
  "ancho": 1500, "alto": 1000,            // el recorte que se pide: 3 a 2, salvo que la foto sea vertical
  "autor": "Josh Bacon", "alt": "…", "epigrafe": "…" }
```

Reglas:

1. Solo fotos propias o con permiso escrito, de Pexels o Unsplash con su licencia gratuita, o de fuentes autorizadas sin obligación de crédito. No incorporar nuevas fotos de Wikimedia Commons. En Unsplash no sirven las que dicen «Unsplash+», que son pagas. Las de Flickr y Openverse sirven solo si la página dice CC0 o dominio público: se suben como `archivo`, con `enlace` a la página. No usar Google Imágenes como fuente de derechos, Instagram ni capturas de TV sin permiso. Se admiten fotografías de agencias y medios autorizados según la política siguiente. No sirven CC BY, CC BY-SA ni las licencias NC o ND.
2. **Nada de fotos genéricas** (pedido de Martín, 25/12/2026, reemplaza al de «jugadores en acción» del mismo día). No van partidos amateurs, equipos parecidos ni imágenes «de archivo» que no sean del protagonista, el equipo o el torneo de la nota: quedan poco profesionales. `npm run notas:revisar` rechaza un epígrafe que empiece con «Foto de archivo», «File photo» o «Foto de arquivo».
3. Si no hay una foto real y autorizada del protagonista, el equipo o el torneo, la nota va **sin `foto`** y muestra la ilustración propia, con los colores y el tema de la noticia.
4. Si es del equipo o de la competencia de la que habla la nota, mejor. El epígrafe dice de cuándo es, para que nadie la tome por una foto del hecho.
5. No se edita ni se le agrega texto. Hay que abrirla y mirarla antes de usarla, y evitar las que tienen un escudo o una publicidad como tema principal.
6. **No se repite ninguna foto.** Cada una va en una sola nota, aunque sea de otro día, de otro idioma o del mismo lugar. `npm run notas:revisar` rechaza la repetida y dice en qué nota ya está.
7. Primero se usan las fotografías aportadas y autorizadas o medios con permiso comprobado; luego Unsplash y Pexels, si la foto identifica el protagonista, club o torneo. Si no hay una adecuada, la nota va sin `foto` y muestra la ilustración. No se busca ni incorpora una foto nueva de Wikimedia.
8. En Pexels y Unsplash el título lo pone el sitio y a veces se equivoca: vale lo que escribió el fotógrafo en la descripción y el lugar. Si la página no dice de qué equipo o qué cancha es, no se usa. No se usan fotos en las que se reconozca a chicos.

#### Fotos que ya tiene Latente (referencia histórica; no incorporar nuevas de Wikimedia)

En `frontend/public/images/media-sources.json`, los elementos con `"kind": "players"` son los retratos que el sitio usa en sus rankings, con autor (`credit`), licencia (`license`) y página del original (`imagePage`). Si la nota trata sobre uno de esos jugadores y la foto coincide con la historia (la misma camiseta, una fecha cercana), va esa:

- `commons`: el nombre del archivo que figura en `imagePage`, con espacios. `autor` y `licencia`: los de `credit` y `license`.
- Solo con licencia CC0 o Public domain, que son muy pocos: la mayoría es CC BY o CC BY-SA y obliga a mostrar el crédito. Tampoco sirven «Fair use», las de archivos de clubes ni GODL.
- Los retratos guardados en el sitio miden menos de 200 píxeles: la nota muestra el original, y por eso hay que sacar `ancho` y `alto` de sus datos en Commons.
- No se usan en publicidad ni en contenido patrocinado: la licencia no cubre la imagen de la persona para eso.

Se pueden recuperar las fotos de ESPN, BBC, Olé, Motorsport y otros medios de la sección anterior, así como las de la AFA, cuando la autorización cubra esa imagen y su uso editorial.

Cómo buscarla en Unsplash y Pexels: con el buscador web limitado a `unsplash.com` y `pexels.com`, en inglés, con el nombre del equipo, la cancha o el torneo. La página de la foto trae autor, lugar y fecha.

Referencia histórica de Wikimedia para verificar fotos ya publicadas (no utilizar para incorporar portadas nuevas):

- Buscar: `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=30&srprop=&srsort=create_timestamp_desc&format=json&srsearch=intitle:"Old Trafford" filemime:jpeg filew:>1600`
- Datos: `https://commons.wikimedia.org/w/api.php?action=query&titles=File:NOMBRE.jpg&prop=imageinfo&iiprop=extmetadata|size&iiextmetadatafilter=LicenseShortName|Artist|Attribution|DateTimeOriginal|ImageDescription|Restrictions&format=json`. Si `Attribution` tiene texto, ese es el autor.
- Ver varias juntas en miniatura: `https://commons.wikimedia.org/w/index.php?title=Special:MediaSearch&type=image&useskin=minerva&search=pageid:111|222|333` con los `pageid` de la búsqueda, esperar cinco segundos y sacar una captura.
- Mirarla: `https://commons.wikimedia.org/wiki/Special:FilePath/NOMBRE.jpg?width=960`. Esperar unos 12 segundos entre una foto y otra; si responde «Too many requests», esperar un minuto.

Cargar una foto a mano (Martín): editar el JSON de la nota y poner `foto`. Si es de Commons, con los datos de arriba. Si es propia o con permiso, subir el `.jpg` a `frontend/public/images/notas/fotos/` y usar `"archivo": "nombre-de-la-foto.jpg"` en lugar de `commons`, con sus medidas exactas y una de estas dos opciones:

- `"licencia": "permiso"` y `"permiso": "quién lo dio, por qué medio y cuándo"` (queda en el repo, no se publica). Si la foto es de Martín, `autor` es `latente. news` y se ve solo el epígrafe, sin crédito; si la cedió otra persona, se ve además «Foto: nombre»;
- licencia CC0 o Public domain y `"enlace"` a la página del original.

### Portada

```jsonc
{
  "escena": "futbol",                     // futbol, rugby, nfl, basquet, tenis, padel, hielo, cesped (hockey), beisbol, ring, pista (autos), estudio (cualquier otro)
  "kicker": "Copa Sudamericana",
  "color": "#0a4da2",
  "icono": "copa",                        // los de frontend/scripts/notas/iconos.mjs
  "titular": ["Una a tres líneas", "de hasta 24"],  // la última línea sale en celeste
  "dato": "Una línea de apoyo",
  "alt": "Descripción de la ilustración, 20 caracteres o más",
  "hinchada": ["#0a3f8f", "#f7c600"]      // colores de la tribuna
}
```

Más un objeto principal, según la historia:

- `camisetas`: una a tres. `{ "patron": "liso|rayas|rayas-finas|aros|banda|diagonal|mitades|franja-central", "colores": ["base", "segundo", "número"], "vivo": "cuello y puños", "numero": "10", "tipo": "futbol|nfl|basquet" }`
- `columnas`: dos a cuatro, para comparar números. `{ "valor": 51, "rotulo": "51", "nombre": "Barcelona", "color": "#a50044", "camiseta": {} }`
- `auto`: Fórmula 1 genérico, con `escena: "pista"`. `{ "colores": ["#…", "#…", "#…"], "numero": "43" }`
- `trofeo: true`, `raqueta: "#0f8a4b"`, `palo: "#0a5fa8"` (hockey) o `pelota: "grande"`.
- `marcador`: `[{ "nombre": "NE", "puntos": 23, "color": "#0b2a5b" }, { … }]`, con nombres cortos.
- En pádel (`escena: "padel"`), `raqueta` dibuja una pala con agujeros, sin cordaje.
- En tenis, `superficie`: `dura`, `polvo` o `cesped`. En básquet, `pintura`: color de la zona pintada.

Siempre hay que abrir la imagen generada antes de publicar: nada encimado ni cortado, tildes correctas y colores que correspondan al equipo.
