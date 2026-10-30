# Latente → Instagram (@latente.cfd)

## Alcance inicial (fase 1)

El primer publicador propone **un resultado final destacado por día**, en español,
consultando únicamente el endpoint público de Latente. No inventa noticias,
no toma contenido de portales externos, no consulta la API-Football paga y no
publica partidos en vivo como si hubieran terminado.

- Selecciona un encuentro FT o AET con goles completos, datos reales
  (meta.mode=api), fecha de Argentina actual y actualización de menos de 30 h.
- Prioriza Libertadores, Sudamericana, Champions, Primera Argentina y ligas
  principales antes que encuentros de menor relevancia.
- Si no hay candidatos adecuados, omite la publicación.
- Incluye un identificador visible #LatentePartido<ID> para deduplicar al
  consultar las últimas 50 publicaciones propias.
- Solo publica si la variable GitHub INSTAGRAM_AUTOPUBLISH es exactamente true.
- Ejecuta la tarea a las 23:20 hora de Buenos Aires una vez al día;
  la simulación manual no publica.
- Es una **imagen JPEG genérica de marca** acompañada del resultado en el texto.
  Por ahora NO genera un gráfico de marcador y NO publica videos ni carruseles.

## Antes de habilitar publicaciones

1. Confirmar que @latente.cfd sea una cuenta **Profesional** (Empresa o Creador).
2. Entrar en https://developers.facebook.com/apps/ y crear una app Meta con
   **Instagram API with Instagram Login**. Autorizar en la app la misma cuenta
   @latente.cfd. Para Instagram Login solicitar permisos:
   instagram_business_basic e instagram_business_content_publish.
   El flujo de Facebook Login usa permisos y host distintos; no mezclar.
3. Obtener y almacenar un token vigente, junto con el ID numérico de Instagram.
   Para acceso de terceros pueden aplicarse App Review y acceso avanzado.
   Mantener la renovación del token, con seguimiento de su vencimiento.
4. Alojar **un JPEG propio** del logo oficial de Latente en una URL pública
   HTTPS estable, sin sesión, cookie, redirección a login ni bloqueo anti-bot.
   Debe responder HTTP 200 y Content-Type: image/jpeg al HEAD. Ejemplo
   de destino después de subir el archivo: https://latente.cfd/instagram/latente.jpg
   (no existe automáticamente al aplicar este PR).
5. En GitHub → repositorio → Settings → Secrets and variables → Actions,
   cargar **Repository secrets**:
   - INSTAGRAM_ACCESS_TOKEN: token obtenido en Meta, jamás en un commit ni chat
   - INSTAGRAM_USER_ID: ID numérico del perfil profesional
   Y en **Repository variables**:
   - INSTAGRAM_IMAGE_URL: URL HTTPS del JPEG realmente publicado
   - INSTAGRAM_AUTOPUBLISH: false (valor inicial)
6. Ejecutar Actions → Latente → Instagram (resultados) → Run workflow,
   publish=false. La simulación debe mostrar un candidato o el motivo de omisión.
7. Probar los permisos y hacer un primer envío supervisado configurando
   INSTAGRAM_AUTOPUBLISH=true y lanzando publish=true. Solo después mantenerlo
   en true para habilitar el cron diario. Cada envío afecta a la cuenta real.

## Seguridad y límites

- Los secretos nunca se envían al navegador ni se imprimen deliberadamente.
- Antes de publicar se verifica que la cuenta autenticada tenga username
  latente.cfd y se consulta el historial de publicaciones para evitar duplicados.
- Si no se puede comprobar el historial o el JPEG, **no se publica**.
- Si el contenedor quedó creado y hay timeout o error ambiguo, revisar en
  Instagram antes de reintentar: las APIs externas no garantizan idempotencia.
- La búsqueda de duplicados cubre las 50 publicaciones más recientes, no
  constituye exactamente-una-vez bajo concurrencia extrema. El workflow
  utiliza concurrency de GitHub Actions para limitar ejecuciones simultáneas.
- La tarjeta de imagen genérica no representa la foto de un partido;
  usar contenido con derechos adecuados. Para una fase 2, generar tarjetas
  JPEG por encuentro y almacenar IDs publicados en persistencia transaccional.
- Para apagarlo inmediatamente, cambiar INSTAGRAM_AUTOPUBLISH a false.
- Al operar con Instagram Login se usa graph.instagram.com y los permisos
  instagram_business_*. La alternativa Facebook Login exige vincular
  una Página de Facebook y usa otros permisos.
- Si Meta restringe o rechaza la autorización, la app o el acceso,
  no intentar eludir sus controles.

## Ejecución local (solo simulación)

Desde la raíz del repositorio:

    python -m unittest discover -s scripts/tests -p 'test_*.py' -v
    python scripts/instagram_publisher.py

El publicador usa Python estándar y no requiere instalar dependencias adicionales.
No usar --publish hasta haber verificado imagen, ID, token y cuenta.

Documentación Meta:
https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/content-publishing/
