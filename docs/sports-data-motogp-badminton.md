# MotoGP y bádminton: fuentes, cobertura y actualización

Revisión: 24 de octubre de 2026. Investigación conservada de la implementación; no se contrató ningún servicio ni se creó una cuenta.

## Decisión implementada

- **MotoGP:** resultados públicos del proveedor oficial del sitio, `https://api.pulselive.motogp.com/motogp/v1/results/`. Se comprobaron temporadas, categorías, eventos, campeonato, sesiones y clasificaciones. La categoría se identifica por `legacy_id=3`, correspondiente a 500cc/MotoGP. Un Sprint no sustituye al último Gran Premio terminado.
- **Bádminton:** feeds públicos utilizados por el sitio BWF, `https://extranet-lv.bwfbadminton.com/api/`. Se comprobaron rankings de selecciones y de las cinco disciplinas y calendario de torneos mayores. No requieren credenciales. Son interfaces del sitio público, sin SLA publicado; conviene revisar disponibilidad y condiciones antes de ampliar su explotación comercial.
- **Próximos cruces de bádminton:** los feeds públicos probados no devolvieron emparejamientos futuros con horario. Se preparó un conector opcional de BadmintonAPI.com, pendiente de una clave del titular en `BADMINTON_API_KEY`, solo en el servicio API de Railway. Sin clave no se realiza ninguna consulta autenticada. Este conector tiene pruebas de contrato con la documentación; aún requiere validar respuestas reales cuando se conecte una cuenta.

## Comparación de proveedores investigados

| Fuente | MotoGP | Bádminton | Acceso y evaluación |
| --- | --- | --- | --- |
| MotoGP / Pulselive | Posiciones, calendario, resultados por sesión, archivo | — | Endpoints públicos oficiales comprobados; integración activa. Sin contrato/SLA de API pública. |
| BWF, sitio público | — | Ranking de selecciones, MS, WS, MD, WD, XD; calendario; imágenes | Endpoints públicos comprobados. Match Centre probado, sin agenda futura individual utilizable en esa lectura. Integración activa de ranking/calendario. |
| [BadmintonAPI.com](https://badmintonapi.com/) | — | Fixtures; planes adicionales para histórico, rankings y vivo | Documentación y planes revisados. Gratis: 50 solicitudes/día. Archive: USD 19/mes, 5.000/día. Live: USD 149/mes, 100.000/día. Requiere clave; sin contratar. Verificar precios y cobertura antes de habilitar. |
| [Sportradar Badminton v2](https://developer.sportradar.com/badminton/reference/overview) | — | Calendario, resultados, rankings y vivo en las cinco disciplinas | Autenticado; prueba y contratación comercial. Producción sujeta a presupuesto y derechos. No conectado. |
| [Sportradar MotoGP](https://developer.sportradar.com/) | Calendario, resultados y clasificación; cobertura por producto | — | Autenticado y comercial; no asumir telemetría en vivo por contar con resultados. No conectado. |
| [Data Sports Group](https://datasportsgroup.com/) | Producto de automovilismo con MotoGP | Competiciones, jugadores, rankings, vivo y archivo | Prueba/contacto comercial. Confirmar competiciones y profundidad por paquete; las cantidades anunciadas varían por página. No conectado. |
| [Enetpulse](https://enetpulse.com/) | Motorsport: calendarios, clasificaciones y actualizaciones según cobertura | Confirmar cobertura concreta por contrato | API/XML/widgets comerciales. No atribuirle cobertura de bádminton sin confirmación. No conectado. |
| [Motorsport Stats](https://motorsportstats.com/) | Calendario, resultados, perfiles, clasificaciones y widgets | — | Servicio comercial; contactar para licencia y API. No conectado. |
| [BWF Data Hub / PASS](https://corporate.bwfbadminton.com/) | — | Plataforma oficial para datos y socios | No se verificó una API pública de libre registro. Acceso formal a consultar con BWF. No conectado. |
| [SportsAPIPro Badminton v2](https://docs.sportsapipro.com/api-reference/badminton-v2/overview) | — | Documentación de 95 endpoints, disciplinas, calendario y partidos | Clave `x-api-key`; cobertura y condiciones a validar con una cuenta. No conectado. |
| RapidAPI / wrappers comunitarios | Catálogos y wrappers de resultados de MotoGP | Catálogos de terceros | No equivalen a un contrato oficial ni garantizan continuidad. No elegidos para producción. |

Las cifras de planes son las observadas durante esta revisión, no una garantía de precio o de inclusión de todos los torneos. No hay consumo añadido de las cuotas API-Football/API-Sports existentes.

## Caché, límites y precisión

- MotoGP: metadatos diarios; respuesta de temporada cinco minutos; errores un minuto; cerrojo por temporada. Seis eventos próximos como máximo. No se muestran tests ni carreras canceladas.
- BWF: recursos públicos cada seis horas y ranking con fecha oficial de publicación. Top 25 por disciplina. China aparece primero en torneos, sin alterar el orden oficial de jugadores o selecciones.
- Conector opcional de próximos partidos: una tentativa por hora, también ante error, máximo teórico 24/día por proceso estable. Los reinicios reinician la caché. El límite gratuito es 50/día; si se escala a varias réplicas, mover el presupuesto a un almacén compartido antes de activar el conector.
- Se conservan copias reales fechadas en `backend/app/data/` ante fallos; la interfaz indica la copia conservada. No se crea un partido a partir de la fecha de un torneo. Un horario desconocido se muestra como pendiente.
- No hay claves en el frontend, archivos fuente ni respuestas públicas. Los hosts remotos son fijos. Las imágenes BWF se limitan a `img.bwfbadminton.com`.

## Histórico y mantenimiento

- MotoGP: 77 campeonatos terminados, 1949–2025, contrastados contra el archivo oficial temporada por temporada. 500cc hasta 2001 y MotoGP desde 2002. No sumar Moto2, Moto3 ni 250cc a títulos de la categoría reina. **Revisar al terminar el campeonato 2026**, sin proclamar campeón a quien lidera durante la temporada.
- BWF: palmarés de selecciones mayores en Thomas Cup y Uber Cup hasta 2026, Sudirman Cup hasta 2025. Son tres copas, no todos los torneos individuales. Las participaciones en el ranking no se etiquetan como títulos. Fuentes de resultados y revisión dentro de `badminton_history.json`.
- Calendario chino: China Open, China Masters y World Tour Finals. Se admite el dominio oficial de las Finals para no perder el torneo de Hangzhou del 9–13 de diciembre de 2026.
- Revisar rankings/calendarios al cambiar de año y contrastar cambios de esquema. Los datos históricos mantienen fecha de verificación explícita.

## Identidad y activos

Logos utilizados únicamente para identificar las entidades y fabricantes correspondientes, sin implicar patrocinio. Sus marcas pertenecen a sus titulares.

| Archivo local | Fuente del activo |
| --- | --- |
| `frontend/public/sports/motogp.svg` | [Dorna, MotoGP](https://static.dorna.com/assets/logos/mgp/brand/mgp-logo-on-light.svg?v2) |
| `frontend/public/sports/world-tennis.svg` | [World Tennis / ITF](https://itftennis-ep.azureedge.net/media/assets/images/world_tennis_logo.svg) |
| `frontend/public/sports/fivb.svg` | [FIVB](https://www.fivb.com/wp-content/uploads/2023/09/logotipo_FIVB.svg) |
| `frontend/public/sports/ihf.png` | [IHF](https://www.ihf.info/themes/ihf_theme/assets/img/logo.png?992) |
| `frontend/public/sports/bwf.svg` | [BWF](https://bwfbadminton.com/wp-content/plugins/bwf-menu-system/images/logo-bwf-rgb.svg) |
| `frontend/public/sports/motogp/honda.svg` | [Wikimedia Commons, Honda Logo.svg](https://commons.wikimedia.org/wiki/File:Honda_Logo.svg) |
| `frontend/public/sports/motogp/yamaha.svg` | [Wikimedia Commons, Yamaha Motor Logo (full).svg](https://commons.wikimedia.org/wiki/File:Yamaha_Motor_Logo_(full).svg) |
| `frontend/public/sports/motogp/ducati.svg` | [Wikimedia Commons, Logo Ducati.svg](https://commons.wikimedia.org/wiki/File:Logo_Ducati.svg) |
| `frontend/public/sports/motogp/mv-agusta.png` | [Wikimedia Commons, MV Agusta Logo 1945 noBG.png](https://commons.wikimedia.org/wiki/File:MV_Agusta_Logo_1945_noBG.png) |

Otros fabricantes conservan su nombre cuando no hay un activo verificado. Fotos y logos de torneos proceden del feed BWF; banderas de FlagCDN. Tenis usa la identidad World Tennis anunciada por la federación en junio de 2026.
