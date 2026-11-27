# Crecimiento Latente — seguimiento

Actualización 2026-11-27, Argentina. Sin cambios de producción ni gasto adicional.

## 1. Medición y SEO (27/11–03/12)
- [x] Inventario inicial desde sitemap de main; robots permite rastreo público y declara sitemap .ar.
- [ ] Validar redirecciones, canonical, indexabilidad y rendimiento público; GA4 por hostname, tráfico interno, eventos y UTM; Search Console .ar; identidad Instagram.
- Línea base aportada por el titular: 24/11: 3 usuarios activos, 8 sesiones, 11 vistas; 25/11: 3, 9, 17; 19–25/11: 12, 92, 239. Sin separación de hostname ni tráfico interno. Windsor bloqueado según último informe; sin nueva lectura confirmada.

### Diez URLs candidatas (existentes en sitemap; checklist pendiente)
Cada URL requiere intención, respuesta visible, título/H1/descripción, canonical, render, enlaces, fuentes/autor/fecha, preview, accesibilidad y rendimiento móvil.

| Fecha | Ruta | Estado |
|---|---|---|
| 28/11 | / | Pendiente |
| 28/11 | /partidos-hoy/ | Pendiente |
| 29/11 | /guias/futbol-argentino.html | Pendiente |
| 29/11 | /guias/copa-argentina.html | Pendiente |
| 30/11 | /guias/copa-libertadores.html | Pendiente |
| 30/11 | /analisis/promedios-descenso.html | Pendiente |
| 01/12 | /analisis/formula1-colapinto.html | Pendiente |
| 01/12 | /analisis/leer-tabla-posiciones.html | Pendiente |
| 02/12 | /analisis/messi-inter-miami-mls.html | Pendiente |
| 02/12 | /guias-de-futbol.html | Pendiente |

## 2. Contenido y distribución (04–24/12)
- [ ] Seis piezas útiles, dos por semana; derivados sociales, UTM y evidencia de publicación. Próxima acción 04/12.

## 3. Optimización (25/12–26/02)
- [ ] Comparar ventanas completas 7/28 días; mejorar páginas con evidencia. Próxima acción 25/12.

## 4. Expansión (desde 27/01)
- [ ] Validar AdSense y canales repetibles; propuestas sin gasto. Próxima acción 27/01.

## Incidente generador
Run https://github.com/mboero9/latente/actions/runs/45713432167, job 139553380852 failure sin steps/logs en respuesta. data.json de main fechado 16/11, contiene noticias sin image. Código permite conservar tarjetas con thumb_image sin image, pero luego accede a c['image'] y workflow exige JPG: incompatibilidad potencial, no causa raíz confirmada. No publicar ni desplegar sin pruebas. Próxima acción 27/11: diagnóstico y validación de fuentes. Reporte diario pendiente.
