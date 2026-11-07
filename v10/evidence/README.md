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
Los datos crudos del QA real (logs, JSON de Playwright/axe/Lighthouse) viven en `v10/runs/<id>/qa/`. **No se versionan** (decisión del agente por tamaño; la carpeta no está en `.gitignore`, aparece como no rastreada); su integridad se comprueba contra `finalDigest` del `run-record.json` local (que tampoco se versiona: sin copia externa, esta evidencia cruda se pierde si se borra la carpeta). Corrida vigente: `run-2026-11-07-e9f2b106`.
