# Firefox — diagnóstico local y ejecución en entorno alternativo

**Estado del gate `cross-browser`: sigue SIN CERRAR.** Esta ejecución es **diagnóstica**, no sustituye la corrida canónica de `run-qa`
(que debe ejecutarse en el runner autorizado/CI y quedar en `v10/runs`). No se convierte en PASS del gate.

Etiquetas: **H** hecho medido · **I** inferencia · **Hip** hipótesis.

## 1. Local (Windows 11, host del titular) — BLOQUEADO (H)

* Playwright 1.65.0, Firefox build `firefox-1572`: el proceso sale con código 0 inmediatamente al lanzarse, también autónomo (fuera de Playwright),
  con `headless:false`, con copia limpia y tras reinstalar con `--force`. Evidencia cruda: `LSS_EVIDENCIA_QA_CRUDA_2026-11-06\firefox-entorno-alternativo\diag1/2/3-*.txt`.
* **Hip** (no verificada): política de seguridad/antivirus del equipo o incompatibilidad del host. No se alteró la configuración del equipo del titular.
* El runner clasifica el fallo como `BROWSER_UNAVAILABLE` (infraestructura), nunca como aprobado ni como defecto del sitio (pruebas T35/T36).

## 2. Entorno alternativo: Linux (Docker, imagen oficial `mcr.microsoft.com/playwright:v1.65.0-noble`) — ejecutado (H)

Procedimiento reproducible: `run-in-container.sh` (carpeta de evidencia durable). Copia de la **carpeta de trabajo** (commit base `0ce5974` + cambios sin
commit, entre ellos las pruebas `[consent]` nuevas) a `/work`, `npm ci` (raíz y `v10/qa`), `npm run build`, `playwright test` con 4 proyectos.
Límites del contenedor: 4 CPU, 6 GB, WSL2 (kernel 6.6.87.2).

| Proyecto | Pasadas | Falladas | Omitidas | Inestables |
|---|---|---|---|---|
| firefox-390 | 20 | 0 | 0 | 0 |
| firefox-1440 | 20 | 0 | 0 | 0 |
| chromium-390 (control) | 20 | 0 | 0 | 0 |
| chromium-1440 (control) | 20 | 0 | 0 | 0 |

Total 80/80, duración 114 s, `exit 0`. Crudos: `container-run.log`, `e2e-linux.json` (SHA-256 en `SHA256SUMS.txt`).

## 3. Qué prueba y qué NO prueba

* **Prueba (H):** el sitio carga sin errores de consola, sin desbordamiento horizontal a 320 px, con teclado, `prefers-reduced-motion`, CTA, 404 y las
  4 pruebas de consentimiento se comportan igual en Firefox (Linux) que en Chromium. Descarta un defecto funcional específico de Gecko **en esa suite**.
* **No prueba (I/L):**
  * No es el equipo del titular ni Windows: no explica ni resuelve el fallo local.
  * No ejecutó axe ni Lighthouse en Firefox (Lighthouse es solo Chromium; axe corre en Chromium por contrato).
  * El build usó el `.env.local` copiado (Meta Pixel presente); un clon limpio puede diferir en el texto del aviso.
  * Las pruebas son de autoría propia (no certificación independiente) y la ejecución es del mismo agente que escribió las pruebas.
  * No se ejecutó con el runner canónico ni con árbol limpio; por tanto no entra a la cadena de hashes de `v10/runs`.

## 4. Cierre pendiente (REQUIERE TITULAR / CI)

Ejecutar `run-qa` con Firefox disponible: en CI (ubuntu, `playwright install --with-deps firefox`) o en este contenedor con el runner canónico y árbol limpio.
Hasta entonces `cross-browser` = no verificado en la cadena canónica.
