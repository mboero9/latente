# Google Ads Latente · Apelación lista para revisar

**No enviada.** No existe una acción de apelaciones o modificación de la
conversión principal en el conector conectado. La revisión se solicita desde
Google Ads, en **Administrador de políticas → Apelar**.

## Datos confirmados (19/10/2026)

- Cuenta Ads: `304-553-2429`.
- Performance Max-1: `24346846761`. Se volvió a ejecutar «Pausar
  campaña» el 19/10 porque una consulta de datos seguía informándola
  `ENABLED`; la acción devolvió confirmación `paused successfully`.
  Los informes pueden estar cacheados en el conector.
- Google notificó el 19/10 «Grupos de recursos rechazado (2)» por
  `Elusión de sistemas` y `Sitios web vulnerados`.
- La revisión del anunciante fue confirmada por correo el 18/10,
  con respuesta prevista por Google dentro de siete días hábiles. **No hay
  constancia de aprobación**.
- Nueva campaña Search `24369630170`: `PAUSED`, ARS 1.000/día,
  orientada a Argentina y español; cuatro grupos y veinticuatro
  palabras clave (pausados), negativas de búsquedas irrelevantes. **Sin
  anuncios de búsqueda creados ni publicados**.
- Google Search Console presentó «No se ha detectado ningún problema»
  en la captura del propietario; no equivale a una auditoría externa
  de malware ni a aprobación de Ads.
- Se reforzó Nginx en Railway (bloqueos de sondas, límites de solicitudes
  y seguridad HTTP). La API y la base de datos no tienen dominio público.
- Se retiró del código el evento automático que registraba visitas a
  páginas como conversiones de Ads. **Google Ads todavía tiene la
  acción «Vista de página» como conversión primaria**. Google Tag Manager
  aún requiere revisión del contenedor `GTM-PGJRQPZL`.

## Texto fundamentado para solicitud de revisión

> Solicito una revisión manual del rechazo en la campaña Performance Max-1
> de la cuenta 304-553-2429, con destino https://latente.cfd/.
>
> El sitio es un portal de resultados, tablas, calendarios y estadísticas
> deportivas, alojado en Railway. En Google Search Console, la sección
> Problemas de seguridad no presenta incidencias notificadas.
>
> Hemos revisado la configuración pública de Nginx y reforzado el bloqueo
> de rutas sensibles, la limitación de tráfico abusivo y las cabeceras
> de seguridad. También eliminamos un evento de medición que contabilizaba
> cada carga de página como conversión publicitaria; no afirmamos que
> este ajuste haya causado el rechazo. No identificamos hasta ahora una
> modificación no autorizada confirmada en el código del sitio.
>
> El sitio no está diseñado para mostrar contenido diferente a Googlebot o
> a los visitantes con el propósito de eludir revisiones. Seguimos
> comprobando las integraciones externas y el contenedor Google Tag Manager.
> Solicito detalles técnicos específicos (URL, ruta, archivo, script,
> recurso externo, redirección o respuesta HTTP) que expliquen los rechazos
> «Sitio web vulnerado» y «Elusión de sistemas», para poder corregirlos
> antes de solicitar una nueva revisión si procede.
>
> Agradezco una evaluación manual de los recursos afectados y la indicación
> de las acciones restantes para cumplir las políticas.

Este texto NO declara una desinfección completa ni garantiza que la
aprobación esté próxima. Si Google pide explicar cambios, describir solo
modificaciones realmente aplicadas.

## Pendientes humanos imprescindibles

1. Entrar a Google Ads con la cuenta `304-553-2429` e ir a
   **Administrador de políticas**, abrir la causa exacta y seleccionar
   **Apelar → Impugnar decisión** si el rechazo es incorrecto, o
   **Realicé cambios para cumplir** solo cuando la limpieza esté
   confirmada. Evitar apelaciones repetitivas o engañosas.
2. Revisar la **verificación del anunciante**. Solo Google puede
   aprobarla, y no hay certeza de aprobación el día siguiente.
3. Google Ads **Objetivos → Conversiones → Vista de página**:
   cambiar a secundaria (solo observación) y confirmar que GTM no
   duplica los eventos de conversión; crear una primaria nueva únicamente
   para ingresos verificables.
4. Tras aprobación, revisar creatividades en
   `marketing/google_ads_search_rsa_drafts.json`, crear anuncios
   con destino legítimo `https://latente.cfd/` y esperar nueva
   revisión de los anuncios. Mantener la campaña nueva pausada
   hasta poder habilitarla sin riesgo de incumplimiento.
5. Si siguen ambos rechazos, solicitar a soporte Ads una URL/archivo
   preciso; no alternar dominios ni anuncios para eludir la revisión.

Ayuda oficial:
- https://support.google.com/adspolicy/answer/15938376
- https://support.google.com/adspolicy/answer/6020954
