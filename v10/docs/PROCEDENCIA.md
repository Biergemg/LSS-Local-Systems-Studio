# Procedencia y fuente canónica del núcleo V10 (verificada el 2026-11-08)

## Fuente canónica ÚNICA (a partir del 2026-11-08)
**`C:\Users\Bierge Ponce\Desktop\LSS\Nucleo\lss-web-v10`**, repositorio git propio (`main`), sin el sitio de producción de LSS. El primer commit (`Importa el núcleo LSS WEB V10 10.3.1…`) registra el origen. Todo cambio del núcleo se hace aquí, con `check-contract` y la suite adversarial en verde, y se propaga con `node <esta-carpeta>/v10/scripts/update-core.mjs --client <proyecto>`.

## De dónde viene (historia anterior, no canónica)
| Dato | Valor |
|---|---|
| V10 original 10.1.0 | commit `05c0ecf477fba45b7128fadd44add4eb30f8ce6a`, rama `integration/v10-visor-20261107` del repositorio de la web de LSS; etiqueta local `v10-core-10.1.0` |
| 10.2.4 (primer cierre multicliente) | commit `b3fceb0cd73a92c280b119f8978daef0e3261c51`; etiqueta local `v10-core-10.2.4` |
| 10.4.1 → 10.4.2 | Aplicación real de skills (auditoría 2026-12-16 de la transcripción de CASANDRA_PEREZ): hook `v10/hooks/skill-gate.mjs` (bloquea escribir el documento de un gate sin invocar su skill en la sesión, también tras compactar) y `skill-reminder.mjs`; el verificador exige skill antes de escribir, decisiones con archivo, archivo cambiado tras la invocación, cambio en el sitio en construcción y formato de salida (`outputMarkers`); `status.mjs` lista las skills pendientes del flujo. Pruebas T63–T68 y `tests/skill-gate-hook.mjs`. |
| 10.4.0 → 10.4.1 | `qa-linux.mjs` propaga el código del runner y conserva su salida íntegra (`v10/lib/qa-linux-runner.mjs`, pruebas T55–T58); defecto hallado al ejecutar el QA de casandra-direcciones. |
| 10.3.1 → 10.4.0 | rama `fix/orquestacion-skills-20261110` (reversible: `git switch main`); restaura la ejecución verificable de skills especializadas (`v10/lib/skills.mjs`, `skill-run.mjs`, gates `skillRuns` y `seo`), rúbrica 1.1.0 y rechazo del titular. Causa y evidencia en `references/skill-orchestration.md`. |
| Línea 10.2.x → 10.3.1 | rama `fix/v10-multicliente-20261108` en un *worktree* (`…\ALMACEN\Proyectos\Proyectos_nuevos\Sitioos Web\LSS\lss-v10-core-fix`) cuyo repositorio de objetos es el de la web pública de LSS (`lss-web/.git`, `origin` = repositorio de LSS). Es la historia detallada de cada cambio |
| Exportación | `v10/scripts/export-core.mjs` (ver `PROCEDENCIA-EXPORT.md`, que guarda el commit exacto de origen) |
| Integridad | el repositorio de origen pasa `git fsck` sin objetos corruptos; el único aviso es una carpeta vacía de referencias del worktree |

## Qué NO usar
* **La copia dentro del repositorio de la web de LSS** (`integration/v10-visor-20261107`, 10.1.0) y el worktree `lss-v10-core-fix` quedan como **referencia histórica**: no se les añaden cambios. Sirven para volver atrás (`git switch --detach v10-core-10.1.0` o `v10-core-10.2.4`).
* Ninguna copia del núcleo dentro de un cliente es fuente: son réplicas que se renuevan con `update-core.mjs`.

## Reversibilidad
Volver a una versión anterior del núcleo: `git switch --detach <commit>` en este repositorio, o las etiquetas del repositorio de origen. Los clientes llevan su propia copia (commit en su `main`), así que revertir el canónico no rompe un cliente existente. No se hizo `push`, `merge` ni despliegue de nada.

## Cómo se comprobó que el repositorio nuevo es autosuficiente
`node v10/scripts/check-contract.mjs` en verde; `node v10/tests/adversarial.mjs` en verde (69 pruebas); `node v10/scripts/autotest.mjs --linux`: crea un cliente en una carpeta temporal nueva y ejecuta el QA completo (18 verificaciones, Chromium, Firefox y WebKit reales), comprobando que el núcleo del cliente es idéntico al canónico.
