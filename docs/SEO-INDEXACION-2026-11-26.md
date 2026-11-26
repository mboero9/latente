# Recuperación de indexación (latente.ar)

- Mantener las redirecciones 301 del dominio anterior; conservar la ruta.
- Conservar el noindex de páginas publicitarias y créditos cuando es intencional.
- El sitemap solo incluye documentos HTML reales, no rutas con fragmentos.
- Las URL inexistentes deben devolver 404; la aplicación usa navegación por hash desde la raíz.
- Antes de publicar: ejecutar CI y las pruebas de integridad del sitemap.
- Después de publicar: comprobar HTTP 200 de /, /robots.txt, /sitemap.xml, /social/hora/ y HTTP 404 de una ruta inexistente; verificar HTTP 301 desde el dominio anterior. Solicitar inspección de las URL públicas afectadas en Search Console.
- Pendiente: exportar ejemplos de cada motivo de exclusión de Search Console. No retirar noindex ni redireccionar una URL concreta sin conocer su función.
- Fase posterior: HTML por deporte y competición con datos verificables, enlaces internos y metadatos propios. No introducir URLs hash en sitemap ni generar resultados ficticios.
