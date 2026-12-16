# Latente · Campaña de Betsson retirada

El 16 de diciembre de 2026 se retiraron de la web los anuncios para celulares y escritorio, sus enlaces de afiliación y la medición de la campaña.

La portada y las secciones deportivas usan directamente el carrusel de Hasan Dal Lago y APPES de `frontend/src/sponsor-banners.tsx`. Las antiguas variables `VITE_BETSSON_*` ya no habilitan publicidad.

Para verificar el cambio, ejecutá `npm test` desde `frontend` y comprobá en el navegador que la portada y las ligas carguen el carrusel sin solicitudes a Bannerflow ni a Betsson.
