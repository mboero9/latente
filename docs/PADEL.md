# Sección Pádel

Está en `/#/sport/padel`, al lado de Tenis en el menú, en español, inglés y portugués. Tiene cuatro vistas, con dirección propia: `torneos`, `ranking`, `campeones` y `mundial` (por ejemplo, `/#/sport/padel/ranking`).

- **Datos:** `frontend/content/padel/datos.json`. Es lo único que se edita para actualizar la sección.
- **Reglas y pendientes:** `frontend/scripts/padel/datos.mjs`. El armado del sitio falla, y no se publica nada, si un dato no las cumple.
- **Página:** `frontend/src/padel-hub.tsx`, `padel-model.ts` y `padel.css`.

La página calcula sola qué torneo sigue, cuántos días faltan, cuáles terminaron y cuántos títulos ganó cada pareja. No hay que cargar nada de eso.

## Por qué no se lee la web de la FIP en forma automática

Los [términos de la FIP](https://www.padelfip.com/legal/) prohíben extraer datos con programas y usar sus fotos, su logo y sus contenidos sin permiso escrito. Por eso no hay un proceso que copie su página: el ranking y los resultados se cargan desde lo que publican los medios, verificados en dos o más, con un enlace al ranking oficial. Tampoco se usan retratos ni logos de la FIP o de Premier Padel; el ícono de la pala es propio.

Si algún día hay un permiso de la FIP o un proveedor de datos con licencia, se puede reemplazar este archivo por una conexión automática.

## Actualizar

```bash
npm --prefix frontend run -s padel:pendientes
```

Si responde «Pádel al día», no hay nada que hacer ni que buscar. Si no, indica qué falta:

| Aviso | Qué hacer |
| --- | --- |
| `[resultado]` | Terminó un torneo. En ese torneo, agregar `final` con campeones, rivales y marcador de cada rama. En el Mundial de selecciones se usa `selecciones`. Si es una competencia sin un campeón único, `"sin_resultado": true`. |
| `[ranking]` | Pasó una semana. Reemplazar las 25 filas de `hombres` y de `mujeres`, poner la fecha nueva en `ranking.fecha` y, en `anterior`, el puesto que cada uno tenía en el archivo (se omite si no estaba). Si la FIP repitió los mismos puntos, alcanza con cambiar la fecha y quitar los `anterior`. |
| `[calendario]` | Buscar torneos nuevos, cambios de fecha o de sede y suspensiones, y poner la fecha de hoy en `calendario.revisado`. Los torneos van por fecha de inicio. Un torneo suspendido se quita. |

Reglas:

1. Cada dato tiene que coincidir en dos medios distintos o más. Si dos se contradicen y no hay un tercero que lo resuelva, no se carga.
2. Sirven Padel Addict, Padel Magazine, World Padel Network, PadelSpain, Padel Score, Red Bull, Marca, Mundo Deportivo, Olé y otros diarios. Los medios usados se citan en `fuentes`, con el enlace a la página exacta.
3. Los nombres van siempre igual que en el archivo («Miguel Yanguas», «Bea González»): los títulos por pareja se cuentan por nombre.
4. El marcador se escribe desde el lado de los campeones: `"6-4 3-6 7-5"`.
5. Si dos o más jugadores tienen los mismos puntos, comparten el puesto y el siguiente lo saltea (1, 1, 3).
6. `pais` es el código de dos letras. `ciudad` puede ser un texto o `{"es": "…", "en": "…", "pt": "…"}`. `sede` es opcional.

Categorías: `major`, `p1`, `p2`, `finals` y `mundial` (torneos internacionales de selecciones o de la FIP fuera del circuito). Los puntos por categoría están en `PUNTOS`, en `padel-model.ts`; se revisan al empezar cada temporada.

Después de editar:

```bash
node frontend/scripts/padel/datos.mjs --revisar
npm --prefix frontend test
git add frontend/content/padel
git commit -m "padel: qué se actualizó [skip ci]"
git pull --rebase origin main && git push origin HEAD:main
```
