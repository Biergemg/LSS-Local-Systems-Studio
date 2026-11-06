---
name: lss-web-v10
description: Sistema obligatorio LSS para investigar, dirigir arte, diseñar, construir, auditar y entregar sitios web, landings, micrositios o experiencias cinematográficas con Claude Code o Codex. Actívalo ante cualquier trabajo de producción o revisión web de LSS.
---

# LSS WEB V10 — skill maestra única

No es un prompt de inspiración. Es un flujo verificable. Este archivo es idéntico en Claude Code y Codex.

## Inicialización
1. Leer primero el `AGENTS.md` y `CLAUDE.md` aplicables; identificar repositorio y cambios existentes.
2. Abrir `v10/README.md` y `v10/contract.json`. Si faltan, registrar `BLOCKED: CORE_NOT_INSTALLED`; no fingir que V10 está disponible. Para un nuevo cliente, solicitar autorización para ejecutar `node v10/scripts/bootstrap-project.mjs <destino> --apply` desde el repositorio fuente de LSS; una skill global sola no instala el núcleo.
3. Seleccionar `research`, `new-build`, `revision` o `hotfix` con fundamento. Seleccionar perfil premium-commercial / signature-studio / cinematic-flagship.
4. Cargar `v10/references/research.md` para investigación; `creative-direction.md` antes de arte; `motion-assets.md` para movimiento/activos; `commercial.md` para copy y CRO; `engineering.md` para build y SEO/a11y; `quality-review.md` para gates y revisión.
5. Cargar exactamente un playbook de `v10/playbooks/` y los módulos adicionales pertinentes. No invocar otras skills como dependencias de ejecución.

## Fases
Intake → investigación → conceptos divergentes → styleframes → storyboard y activos → implementación de hilo único → QA determinista y manual → evaluación visual independiente → aprobación humana.
En revisión o hotfix usar la matriz de `contract.json`, ampliar gates cuando haya impacto creativo o de seguridad.

## Condiciones innegociables
- No usar un testimonio, métrica, portfolio, cliente, promesa o contenido falso.
- No empezar un diseño original sin concepto visual verificable ni aprobación requerida.
- No confundir herramientas instaladas con herramientas ejecutadas; registrar licencia y procedencia.
- No autoproclamar top, premium, acceso universal, PASS de accesibilidad o rendimiento.
- No publicar ni cambiar configuraciones remotas sin autorización.
- Cada gate produce un archivo verificable, ligado al commit; faltantes = BLOCKED.
- El verificador `node v10/scripts/check-release.mjs <manifest>` debe salir con 0 para plantear release y **no sustituye** aprobación humana.

## Salida
Expediente por proyecto: brief, decisiones, conceptos, styleframes, storyboard, activos con licencias, código, pruebas, crítica independiente, aprobación y límites. Siempre distinguir hechos, inferencias e incertidumbre.
