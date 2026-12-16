# Evidencia cruda de LSS WEB V10 (10.1.0)

Esta carpeta está **excluida del árbol material** (cambiarla no invalida un QA) y se versiona como registro. No contiene capturas ni claves.

| Archivo | Qué es | Cómo se produjo |
|---|---|---|
| `baseline-2026-11-06.txt` | Línea base previa a la remediación (commit `53239e9`): v10:check, v10:test, lint, tsc, build con exit code y duración | Ejecución directa en `DESKTOP-G9HMBC7` |
| `adversarial-results.json` | Resultado de cada prueba adversarial (id, ataque, frontera de confianza, observado, ms) | `node v10/tests/adversarial.mjs` |
| `playwright-browsers-install.txt` | Navegadores instalados para el QA (Chromium, Firefox, WebKit) | `playwright install` |
| `qa-tooling-install-summary.txt` | Resumen de instalación aislada de herramientas de QA | `npm install` en `v10/qa` |
| `qa-real-run.md` | Resultado del QA canónico sobre el sitio real, derivado por `verify-run.mjs` (por check, con procedencia) | `run-qa.mjs` + `verify-run.mjs` |
| `qa-real-run.json` | Hechos del registro (commit, digests, ejecutor, checks, E2E por proyecto) + veredicto completo recalculado por el verificador | `run-qa.mjs` + `verify-run.mjs --write` + composición |
| `FINDINGS-MATRIX.md` | Matriz final de hallazgos de la segunda ronda (causa raíz, corrección, prueba, riesgo residual, estado) | Redacción a partir de las corridas |
| `DICTAMEN.md` | Dictamen: veredicto por capa, pruebas ejecutadas, riesgos residuales, acciones exclusivas del titular | Redacción a partir de las corridas |
| `superseded/` | Evidencia de corridas obsoletas (código cambiado después); no se usa como prueba vigente | Archivo |

Reproducir: `npm run v10:adversarial`; QA real: `npm ci --prefix v10/qa`, `node v10/scripts/init-run.mjs …`, `node v10/scripts/run-qa.mjs …`, `node v10/scripts/verify-run.mjs …`.
Los datos crudos del QA real (logs, JSON de Playwright/axe/Lighthouse) viven en `v10/runs/<id>/qa/`. **No se versionan: `.gitignore` (líneas 35–37) ignora `v10/runs/*/qa/`, `run-record.json` y `verification.json`** (comprobado con `git check-ignore -v`; la versión anterior de este README decía lo contrario y era falsa). `manifest.json` y `approvals/` sí son versionables. La integridad de los crudos se comprueba contra `finalDigest` del `run-record.json` (tampoco versionado), por lo que **la única copia recuperable de los crudos es la carpeta duradera `LSS_EVIDENCIA_QA_CRUDA_2026-11-06\` (con `SHA256SUMS.txt`) y el disco local**: respaldar fuera de `C:` es decisión del titular.
Corrida vigente (ronda 3): `run-2026-11-07-8be8163c` (commit `6eaaaa5`). La corrida de la ronda 2 (`run-2026-11-07-e9f2b106`, commit `a780b28`) queda como histórico; `run-2026-11-07-88169fd8` (lint FAIL por scripts de evidencia) queda como registro de falla, veredicto en `superseded/verify-run-88169fd8-lint-fail.json`.

Documentos de la ronda 3: `MATRIZ-FINAL.md` (matriz CORREGIDO/VERIFICADO/REQUIERE TITULAR/BLOQUEADO), `ENTREGABLE-A-INFRAESTRUCTURA.md`, `ENTREGABLE-B-SITIO.md`, `PERF-DIAGNOSIS.md`, `CONSENT-BANNER-ANALYSIS.md`, `FIREFOX-ENTORNO-ALTERNATIVO.md`, `HUMAN-REVIEW-KIT.md`, `CLEAN-CLONE.md`, `mutation/MUTATION-REPORT.md`, `perf-experiments/`, `lockfile-optional-inventory.json`, `actionlint-ci-yml.txt`.
