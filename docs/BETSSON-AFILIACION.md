# Latente · afiliación Betsson (preparado, sin publicidad activa)

Implementado en `frontend/src/betsson-affiliate.tsx`, exclusivamente dentro de `#/bet` / “Dónde apostar”.

## Estado inicial
La aprobación de la cuenta Betsson NO habilita por sí sola los banners, las piezas creativas ni las promociones locales. Por defecto el componente no genera imágenes, enlaces de seguimiento ni llamadas a Betsson. Las referencias editoriales del directorio no son links afiliados.

## Antes de encender una jurisdicción
1. Obtener los enlaces personales CABA y PBA **desde la cuenta Betsson**. No sustituirlos por enlaces a dominios genéricos; no enmascarar redirecciones. Obtener banners oficiales correspondientes en Media Gallery.
2. Recibir por escrito de Betsson aprobación del material/formato **tal como se muestra** (banner original, disposición del bloque y advertencia) y de `latente.cfd`, con autorización explícita para el país, la jurisdicción y el método de confirmación de residencia del visitante.
3. Leer el PDF de cumplimiento de octubre 2026 enviado al correo y los términos actuales; revisar advertencia, autoexclusión y requisitos de privacidad. Verificar que ningún contenido de Latente enlace reproducciones ilegales y que las páginas promocionadas no se dirijan a menores.
4. Confirmar medios de facturación, comisiones y seguimiento de la cuenta.
5. Configurar variables `VITE_...` en el servicio **nginx** de Railway, entorno production (variables disponibles en build de Vite). Volver a desplegar ese servicio.
6. Comprobar con VPN/IP de Argentina, usuario +18 autodeclarado y provincia elegida: solo la jurisdicción con autorización explícita debe mostrar el banner y la advertencia visible. Fuera de Argentina, para menores, en otras provincias o sin datos geográficos, NO hay publicidad.
7. Registrar impresiones/conversiones solo según mecanismo autorizado del programa. No instalar scripts externos ni cookies sin revisión de privacidad.

Variables:
- `VITE_BETSSON_APPROVED_CABA=true` (solo después de aprobación escrita)
- `VITE_BETSSON_LINK_CABA=https://...` (enlace personal proporcionado por Betsson)
- `VITE_BETSSON_BANNER_CABA=https://...` (recurso creativo proporcionado/aprobado)
- `VITE_BETSSON_APPROVED_PBA=true` (independiente del permiso de CABA)
- `VITE_BETSSON_LINK_PBA=https://...`
- `VITE_BETSSON_BANNER_PBA=https://...`

No configurar el permiso de una región de forma global. Los enlaces deben ser HTTPS y se muestran **sin ocultar su destino** (requisito contractual). El origen GeoIP indica país, no provincia: el usuario selecciona la provincia bajo su responsabilidad; confirmar con compliance que esto es suficiente antes de habilitar. Para mayor garantía implementar comprobación de geolocalización subnacional antes de encender.

Marco de referencia:
- Términos de Betsson: https://www.betssongroupaffiliates.com/terms-and-conditions/ (versión 52, octubre 15 de 2026, arts. 2.7, 2.11, 2.13).
- Anexo publicitario argentino: https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-446-2025-419693/actualizacion

No se activa monetización ni se configuran variables sin aprobación y material real.
