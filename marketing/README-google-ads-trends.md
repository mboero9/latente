# Latente — campaña Search en espera de resolución de políticas

**Cuenta:** 304-553-2429 (ARS, America/Buenos_Aires)  
**Campaña:** 24400970137, `LATENTE | Deportes y tendencias AR | PAUSADA - revisión políticas | 2026-10`  
**Estado:** PAUSADA; gasto cero mientras permanezca pausada; presupuesto provisional de ARS 1.500/día si se habilitara (no habilitar sin nueva aprobación).  
**Configuración:** Search, CPC manual, Argentina (2032), español, doce grupos, 52 palabras clave de frase o exactas y veinte negativas. No se subieron anuncios ni se solicitaron revisiones automáticas.

## Razón de la pausa

Google Ads había comunicado rechazos de anuncios por «Elusión de sistemas» y «Sitios web vulnerados». No se debe publicar variantes de anuncios para evitar esa revisión. AdSense además rechazó el sitio por «Contenido de poco valor» (incidente separado). Los mensajes y borradores preparados aquí no equivalen a aprobación; la cuenta y el destino deben recibir una revisión favorable antes de activar publicidad. **No cambiar dominio ni reescribir textos para ocultar contenidos al rastreador.**

## Destinos editoriales nuevos y existentes

- Promedios: `/analisis/promedios-descenso.html`, con explicación del cálculo y la diferencia respecto de la tabla anual.
- Messi/Inter Miami: `/analisis/messi-inter-miami-mls.html`, con contexto de MLS, competiciones y trazabilidad de goles.
- Fórmula 1/Colapinto: `/analisis/formula1-colapinto.html`, con definición de práctica, clasificación, parrilla y carrera.
- Messi/Ronaldo: `/analisis/como-comparar-goleadores.html` y `/analisis/messi-inter-miami-mls.html`.
- Fútbol argentino y copas: `/partidos-hoy/` y `/guias-de-futbol.html`.
- Para MotoGP, NBA, NFL/NHL/MLB, rugby, tenis, MMA, boxeo, bádminton y golf, **NO** crear anuncios activos hasta contar con un destino HTML útil, indexable y directamente relevante al grupo. La navegación SPA puede aportar datos complementarios, pero no sustituye una página temática que Google pueda revisar.

## Creatividades pendientes

`google_ads_sports_campaign_draft.json` incluye solo anuncios **propuestos**, no cargados en Google Ads. Cumplen límites de caracteres comprobados (titulares ≤30, descripciones ≤90). Evitan promesas de cobertura inexistente, contenido de apuestas, frases engañosas o afiliación oficial. Aún requieren revisión de políticas, editorial y de destino.

## Revisión dinámica de Google Trends

`.github/workflows/latente-trends-review.yml` se ejecuta diariamente a las 09:00 de Buenos Aires y también admite ejecución manual. Consulta el feed RSS público de Google Trends Argentina; `marketing/trends_sports_review.py` filtra exclusivamente deportes previstos en Latente, descarta apuestas y términos irrelevantes, exige URLs HTML reales y marca como bloqueadas las que aún no tienen destino verificable. Publica `reports/google-trends-sports.json` y `.md` como artefactos de GitHub Actions (14 días).

**No modifica campañas ni publica anuncios.** Cada tendencia se revisa contra el partido real, la competición y la cobertura editorial. Los términos temporales caducan rápido: antes de agregarlos, comprobar vigencia y resultados oficiales. Las tendencias de Google no son volúmenes mensuales garantizados ni estimaciones de clics pagados.

## Lista previa a cualquier activación

1. Obtener de Google Ads la resolución del caso 2-0976000042287 y confirmar que no haya rechazos por elusión/sitio vulnerado; comprobar manualmente el Administrador de Políticas y Google Search Console > Seguridad.
2. Verificar con navegador normal y AdsBot el mismo contenido visible, códigos HTTP 200, ausencia de bloqueos 403/429, redirecciones inesperadas, malware, enlaces rotos y restricciones de robots.
3. Revisar las páginas de destino, fecha de actualización, contenido específico, titulares, copyright/marcas, política de privacidad, consentimiento y enlaces a apuestas.
4. Revisar GTM/GA4 y objetivos para no contar vistas como conversiones comerciales; conservar registro de pruebas.
5. Comprobar CPC, objetivos, presupuesto y límites diarios antes de cualquier habilitación. Solicitar una nueva autorización expresa antes de activar la campaña y anuncios.

La corrección de AdSense es independiente y no se garantiza con estas mejoras.

## Borrador multideporte 2026-11-10

`google_ads_multideporte_campaign_draft_20261110.json` reúne una campaña Search propuesta con 13 grupos (fútbol argentino, partidos de hoy, tablas, Libertadores, Champions, Premier, La Liga, Serie A, Messi/MLS, goleadores, F1/Colapinto, multideporte e históricos), un anuncio adaptable por grupo, palabras clave de frase y negativas. **No fue creada en Google Ads.** El 10/11/2026 los nueve anuncios con destino `latente.cfd` (campañas 24369630170 y 24414248575) seguían rechazados por «Elusión de sistemas» y «Sitios web vulnerados»; enviar otra campaña al mismo dominio repetiría la infracción y pone en riesgo la cuenta completa. Cargarla solo después de que Google levante el rechazo del dominio.
