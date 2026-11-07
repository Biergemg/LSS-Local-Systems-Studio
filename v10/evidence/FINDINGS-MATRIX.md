# Matriz final de hallazgos — LSS WEB V10 (segunda ronda)

Estados: RESUELTO (corregido y probado) · ABIERTO (sin resolver, sin ocultar) · BLOQUEADO-INFRA (el entorno impide validar) · PENDIENTE-HUMANO (requiere decisión o firma del titular/terceros) · NO-PROBADO-REMOTO (requiere GitHub).
Ejecución: commit `a780b282b0005969f80b93fa3b476f22ea33d4c6`; QA real `run-2026-11-07-e9f2b106`; adversarial `adversarial-results.json` (54/54). Los 10 hallazgos de la primera ronda siguen en `v10/docs/FINDINGS-MATRIX.md`.

## A. Defectos encontrados por el QA real y su tratamiento

| # | Hallazgo | Causa raíz (verificada) | Corrección | Prueba positiva | Prueba negativa / control | Riesgo residual | Estado |
|---|---|---|---|---|---|---|---|
| N1 | E2E «404 con navegación de regreso» fallaba | No existía `app/not-found.tsx`; se mostraba la 404 por defecto de Next sin enlace de regreso | `app/not-found.tsx` (logo, «Volver al inicio», enlaces a `/#servicio` y al servicio; `robots: noindex,follow`) | e2e: 6/6 proyectos Chromium/WebKit pasan el caso | — | Firefox no ejecutó el caso (N3) | RESUELTO |
| N2 | Test «primer Tab ofrece saltar al contenido» fallaba en WebKit | Playwright-WebKit no mueve el foco con Tab a enlaces (va a `<summary>`); es del motor, no del sitio (sonda directa, Alt+Tab sin efecto) | `site.spec.mjs`: en WebKit enfoca el primer elemento enfocable por orden DOM; límite documentado en el propio test | webkit-390/1440 y chromium-1440 3/3; corrida real 16/16 | El resto de pruebas de teclado usan Tab real en Chromium | El orden de Tab real en Safari no está probado | RESUELTO (con límite) |
| N3 | Firefox no arranca (`browserType.launch`) | Entorno local; reinstalación con `--force` sin efecto | `qa-eval`: se clasifica como `BROWSER_UNAVAILABLE` (infraestructura) y no como fallo del sitio; `classifyReason()` | T35 | T35 (una aserción fallida real sigue siendo `site-or-evidence`) | Cobertura Firefox = N/D hasta ejecutar en otro equipo o CI | BLOQUEADO-INFRA |
| N4 | LCP móvil 3,2–4,2 s (inicio) y ≈2,9 s (servicio), TBT alto | LCP simulado (Lantern: CPU×4, 1,6 Mbps, 150 ms RTT) dominado por hidratación: el elemento LCP es texto que aparece tras hidratar (capa del lente y luego banner de consentimiento en `/`; `p.lede` en el servicio). LCP observado ≈0,5 s | Quitado el reflow forzado de `HeroTitle` (insight 0→1); experimentos `inlineCss` y `preload:false` descartados (sin ganancia, TBT peor) | — | Umbrales intactos (T37 prueba que relajarlos rompe los pins) | **LCP móvil sigue sobre el presupuesto** (3442 y 2909 ms); TBT 609 y 305 ms vs 200 | **ABIERTO** |
| N5 | axe `incomplete` de contraste podía leerse como aprobado | `evalAxe` ignoraba `incomplete` | `incomplete` → `manualPending` (6 grupos, 217 nodos) y `release.manualPending` | T34 | T34 (una violación sigue siendo `AXE_VIOLATION`) | Contraste real sin verificar por humano | PENDIENTE-HUMANO |
| N6 | `licenses` falla por LGPL de `sharp`/libvips | Dependencia transitiva opcional de `next` (sharp 0.34.5); 14 paquetes `@img` LGPL-3.0-or-later, opcionales y por plataforma; el sitio no usa `next/image` | Análisis y propuesta en `v10/docs/LICENSES-LGPL-SHARP.md`; borrador `license-exceptions.proposed.json` **no leído por el checker** | `check-licenses` sigue fallando (correcto) | El checker solo acepta excepciones con `reviewedBy`, `reviewedAt` y `rationale` | LGPL no es una prohibición comercial; falta decisión y firma del titular (no es asesoría legal) | PENDIENTE-HUMANO |
| N7 | T08 intermitente | La sub-prueba ponía `durationMs=1`, que solo es «inconsistente» si el paso real duró >250 ms; con un paso rápido el verificador devolvía `SUSPICIOUS_DURATION` primero | Se usa duración real + 5000 ms (determinista) | Suite 54/54 | — | Era un defecto de la prueba, no del verificador | RESUELTO |
| N8 | `attest-build-provenance@v2` | v4 es la versión vigente (envoltura de `actions/attest@v4`, mismo `subject-path`, salida `bundle-path`) | `ci.yml` → `@v4` con comentario de verificación; YAML validado con `js-yaml` (jobs `build`, `v10-release-evidence`) | — | — | No se ejecutó en GitHub; runner ≥2.327.1 requerido | NO-PROBADO-REMOTO |
| N9 | Pérdida accidental de procesos (kill amplio durante una limpieza) | Error operativo mío | La corrida afectada se descartó (evidencia obsoleta en `superseded/`); nueva corrida desde árbol limpio | `run-2026-11-07-e9f2b106` | Firefox falla igual con y sin ese evento (reinstalación previa) | Ver DICTAMEN §6 | RESUELTO (validez restablecida) |
| N10 | El estado derivado marca `e2e: FAIL` aunque los 32 fallos son Firefox-infra | `derive.mjs` hereda el exit code del paso único de Playwright; el desglose por subcheck sí distingue infraestructura | No se cambió (modificar el verificador invalidaría esta corrida) | — | — | Etiqueta global engañosa; el subcheck `cross-browser: BLOCKED_INFRASTRUCTURE` y el detalle son correctos | ABIERTO (mejora para otra ronda) |
| N11 | `implementation.json` inválido en el primer intento | PowerShell 5 escribe UTF-8 con BOM; el verificador devolvió `IMPLEMENTATION_JSON_INVALID` | Reescrito sin BOM | `implementation` VERIFIED | — | — | RESUELTO |
| N12 | `evidence/README.md` decía que `v10/runs` está ignorado por Git | **Ronda 2 concluyó mal**: `git check-ignore -v` (ronda 3) muestra que `.gitignore` líneas 35–37 SÍ ignoran `v10/runs/*/qa/`, `run-record.json` y `verification.json` (el resto de la carpeta aparece como no rastreado) | README corregido de nuevo en la ronda 3 | `git check-ignore -v` | — | Los crudos sólo existen en disco y en la copia duradera | RESUELTO (segunda corrección) |
| N13 | `.ai-context/session-context.md` «difiere» del respaldo | Es un resumen autogenerado de `git log` que el hook `pre-commit` reescribe en cada commit; está en `.gitignore` (línea 30) | Nada que corregir; el original está íntegro en `preexisting-worktree-mods-20261106-191116/` con SHA-256 `3717258A…64B4` | — | — | El archivo de trabajo cambia en cada commit por diseño | RESUELTO (sin pérdida) |

## B. Controles de infraestructura de verificación (independientes del sitio)

| Control | Resultado | Evidencia |
|---|---|---|
| Pruebas adversariales T00–T37 (54 casos) | 54/54 | `adversarial-results.json` |
| Contrato (`v10:check`) | PASS | ejecución local |
| Skill única en Claude Code y Codex | 4 copias idénticas (hash `9f14a912bacb767b`), sin skill V8 descubrible | `sync-skills --check --global` exit 0 |
| `ci.yml` | YAML válido; **no ejecutado en GitHub** | `js-yaml` |
| Separación de funciones | Probada en fixtures (T05d, T12, T23, T27–T29) | adversarial |
| Pins firmados del verificador | `MISSING` (faltan claves humanas) | `verification.json` |
| Autenticidad de aprobaciones | `NOT_CERTIFIED` | `verification.json` |
| Branch protection / CODEOWNERS efectivos | No confirmados en GitHub | — |

## C. Resultados del QA del sitio (resumen)

Lint, tipos, build, enlaces: OK. E2E Chromium+WebKit: 96/96. Axe: 0 violaciones, 6 pendientes humanos. Rendimiento móvil: excede presupuesto. Licencias: pendiente humano. Detalle: `qa-real-run.md`.

## D. Aprobaciones humanas y benchmark estético

Ninguna aprobación humana existe (revisión independiente, titular, publicación: NOT_STARTED). El benchmark estético internacional **no se ejecutó**: N/D. No hay datos de campo (CrUX/RUM) ni pruebas en dispositivos reales ni con lector de pantalla.
