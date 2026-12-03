# AI DevSecOps de Latente

Actualizado: 03/12/2026. Alcance: repositorio privado y servicios existentes; sin nuevas suscripciones, máquinas, claves o permisos.

## Componentes

| Control | Implementación | Criterio |
| --- | --- | --- |
| SAST | Opengrep 2.1.0, reglas locales versionadas | Bloquea ejecución dinámica, shell, TLS deshabilitado e inserción HTML insegura. Es cobertura inicial; no equivale a toda la cobertura de Checkmarx. |
| Secretos | Gitleaks 8.30.1 CLI, redacción completa | Bloquea secretos del árbol candidato. Solo dos identificadores públicos tienen excepciones exactas por valor y archivo. No requiere licencia del GitHub Action comercial. |
| Dependencias | Trivy 0.77.0, npm audit, pip-audit | Bloquea vulnerabilidades altas/críticas, incluidas dependencias de desarrollo con Trivy. |
| Infraestructura | Trivy config | Bloquea configuraciones altas/críticas. Los contenedores de aplicación, Nginx, backup e inicialización ejecutan como usuarios sin privilegios. |
| DAST | ZAP 2.17.1 baseline | Solo el stack desechable local de CI; reglas obligatorias fallan, el resto conserva advertencias para revisión. No ataca producción. |
| Actualizaciones | Dependabot existente, ampliado a npm raíz y scripts Python | PR y CI obligatorios; sin fusión directa de paquetes no comprobados. |

Los tres binarios se descargan de releases oficiales fijadas y se verifican por SHA-256 contra `security/tools.lock.json`. No se ejecuta un instalador remoto sin verificar. Los informes exportados contienen categorías y ubicaciones; no incluyen secretos ni fragmentos de código.

## Roles de IA

`scripts/ops_agents.py` implementa cinco roles: SRE, DevOps, DevSecOps, DataOps y QA. Admiten únicamente evidencia estructurada y acotada. Se preparan sin red; `--run-local` solicita inferencia exclusivamente a `127.0.0.1:11434`, sin proxy, usando un modelo ya instalado. No descargan modelos ni utilizan APIs de pago. Sus resultados son propuestas no confiables: no ejecutan órdenes ni escriben producción.

Ejemplo, con un modelo que ya exista en el host:

```sh
python scripts/ops_agents.py --role all --model MODELO_LOCAL --evidence .reports/ops-evidence.json --output .reports/ops-proposals.json
# Agregar --run-local únicamente en un host que ya tenga Ollama y ese modelo.
```

**Estado real:** adaptadores y aislamiento probados; no existe un Ollama identificado en el entorno operativo. No se ha ejecutado inferencia real ni se ha desplegado OpenHands. La validación de transporte usa una respuesta simulada, y no se presenta como evidencia de un modelo funcionando.

OpenHands admite modelos locales/Ollama. Su guía oficial recomienda actualmente un modelo de 35B y, para esa opción cuantizada, GPU de al menos 24 GB o Mac con 64 GB de memoria unificada. Los servicios de aplicación tienen límites de unos 500 MB: no se aloja ese modelo junto a producción ni se contrata GPU. Un host existente con recursos suficientes y aislamiento debe identificarse antes de activarlo. No se monta el socket Docker de producción en un agente.

## Corrección, entrega y recuperación

La automatización operativa existente puede diagnosticar, preparar correcciones, abrir PR, ejecutar pruebas, fusionar y verificar Railway dentro de la autorización del usuario. Los escáneres de PR solo tienen lectura; ningún contenido del PR obtiene credenciales de despliegue. Los roles locales no tienen permisos externos.

`scripts/release_gate.py` rechaza checks de otro SHA, estados pendientes/fallidos y checks obligatorios ausentes. Un cambio de migración se deriva a revisión de compatibilidad y backup, en vez de suponer que una base puede revertirse. El gate es una decisión para el operador existente: no introduce un segundo desplegador.

Un rollback automático solo puede afectar al mismo servicio/entorno, sobre un deployment previo SUCCESS con `canRollback`, tras dos fallos comprobados de salud o 5xx de la aplicación, confirmando el SHA afectado y ausencia de cambios de base. La falta de cobertura de una API deportiva no dispara rollback. Nunca se restaura PostgreSQL automáticamente. Después de cualquier rollback se exige SUCCESS y verificación pública; no se fuerza una falla real para probarlo.

## Referencias oficiales consultadas

- https://github.com/opengrep/opengrep
- https://www.opengrep.dev/docs/commands/scan.html
- https://github.com/gitleaks/gitleaks
- https://trivy.dev/docs/latest/guide/scanner/misconfiguration/
- https://www.zaproxy.org/docs/docker/baseline-scan/
- https://github.com/OpenHands/docs/blob/main/openhands/usage/llms/local-llms.mdx
