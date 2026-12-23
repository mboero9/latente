# Notas propias de Latente

Las notas se escriben en archivos JSON, se validan y se publican como páginas estáticas. No usan la base de datos ni la API.

| Idioma | Página | Países que cubre |
| --- | --- | --- |
| Español | `/noticias/` | Argentina, España y Sudamérica de habla hispana |
| Inglés | `/en/news/` | Estados Unidos, Canadá y Reino Unido |
| Portugués | `/pt/noticias/` | Brasil y Portugal |

La zona de noticias de la portada y el acceso «Noticias» del menú siguen el selector de idioma del sitio. En la página de un deporte que todavía no tiene notas propias se conserva la zona anterior de titulares.

## Dónde está cada cosa

- `frontend/content/notas/<es|en|pt>/<slug>.json`: una nota por archivo.
- `frontend/public/images/notas/<idioma>/<slug>.jpg`: su portada, 1280×720.
- `tools/notas/`: dibuja las portadas en 3D (Three.js en Chromium sin ventana).
- `frontend/scripts/notas/`: reglas (`modelo.mjs`), gráficas (`graficas.mjs`), páginas (`paginas.mjs`) y armado (`construir.mjs`, corre al final de `npm run build`).

## Reglas editoriales

1. Cada nota se escribe con palabras propias, sobre un hecho actual. No se traduce ni se parafrasea oración por oración una nota ajena.
2. Todo dato (cifras, fechas, horarios, nombres, resultados) tiene que coincidir en dos medios distintos o más. Lo que figura en uno solo se omite o se atribuye en el texto a ese medio. Si dos medios se contradicen, el dato no va.
3. Firma: `Martín Boero`. No se inventan declaraciones, presencia en el lugar ni entrevistas propias.
4. Los medios usados se citan en `fuentes`, con el enlace a la nota exacta. No se citan páginas que no se leyeron.
5. Citas textuales: una por medio como máximo y de menos de 15 palabras.
6. Gráficas y portadas siempre propias. Nada de fotos, imágenes de otros medios, escudos, logos oficiales ni dibujos que se les parezcan. Los equipos se reconocen por su nombre y los colores de la camiseta.
7. Un rumor se presenta como rumor. No se escriben notas sobre la vida privada, la salud o causas judiciales de personas salvo que sea el hecho deportivo del día y esté confirmado oficialmente.
8. Cada idioma cubre solo sus países. Una nota no se traduce a los otros idiomas.
9. Tono: claro y concreto, con frases completas. Español rioplatense; inglés estadounidense, o británico si el tema es del Reino Unido; portugués de Brasil.
10. Si se descubre un error después de publicar, se corrige el archivo y se agrega `"actualizado"` con la fecha y hora.

## Publicar una nota

```bash
npm ci --prefix tools/notas                                   # solo la primera vez
node tools/notas/portada.mjs frontend/content/notas/es/mi-nota.json
npm --prefix frontend run notas:revisar                       # valida todas las notas
git add frontend/content/notas frontend/public/images/notas
git commit -m "notas: resumen de lo publicado [skip ci]"
git pull --rebase origin main && git push origin HEAD:main
```

Railway despliega solo con el push a `main`. El armado del sitio falla, y no publica nada, si una nota no cumple las reglas de `modelo.mjs`.

## Formato

```jsonc
{
  "idioma": "es",
  "slug": "equipo-hecho-dato",            // minúsculas sin tildes, tres palabras o más; igual al nombre del archivo
  "deporte": "futbol",                    // futbol, rugby, nba, f1, tenis, nfl, nhl, mlb, wnba, basketball, hockey, boxing, mma, motogp, motor, golf, cricket, volleyball, handball, otros
  "paises": ["AR"],                       // es: AR ES UY CL PY BO PE CO EC VE · en: US CA GB · pt: BR PT
  "competicion": "Liga Profesional",
  "titulo": "Entre 20 y 100 caracteres",
  "bajada": "Entre 50 y 230 caracteres",
  "autor": "Martín Boero",
  "publicado": "2026-12-23T12:06:00-03:00",
  "portada": { },                         // ver abajo
  "cuerpo": [
    { "tipo": "p", "texto": "Entre 130 y 800 palabras en total. Admite **negrita**." },
    { "tipo": "h2", "texto": "Subtítulo" },
    { "tipo": "grafica", "clase": "barras", "titulo": "…", "bajada": "unidad", "datos": "de quién son los datos", "filas": [] }
  ],
  "enlaces": [{ "texto": "Tabla", "url": "/#/table/128" }],
  "fuentes": [{ "medio": "…", "titulo": "…", "url": "https://…" }]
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

Los colores van como `#rrggbb`. La gráfica tiene que sostener lo que dice la nota, con números verificados; nunca se completa con valores estimados.

### Portada

```jsonc
{
  "escena": "futbol",                     // futbol, rugby, nfl, basquet, tenis, hielo, cesped (hockey), beisbol, ring, pista (autos), estudio (cualquier otro)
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
- En tenis, `superficie`: `dura`, `polvo` o `cesped`. En básquet, `pintura`: color de la zona pintada.

Siempre hay que abrir la imagen generada antes de publicar: nada encimado ni cortado, tildes correctas y colores que correspondan al equipo.
