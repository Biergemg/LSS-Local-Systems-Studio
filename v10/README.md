# LSS WEB V10 — núcleo de producción (10.1.0)

**Estado: `V10 ENGINEERING VERIFIED` solo en el alcance de las pruebas listadas en `v10/evidence/`.** No equivale a `PREMIUM VERIFIED` ni a `TOP 1 % VERIFIED`: no hay revisión estética independiente ni benchmark ejecutados. Detalle y límites: `docs/TRUST-MODEL.md`, `docs/RISKS.md`.

## Qué es
Un único sistema: una skill (`v10/skill/SKILL.md`, sincronizada a Claude Code y Codex), un contrato **sin claves decorativas** (`contract.json`), un runner de QA que **registra hechos** (`scripts/run-qa.mjs`), un verificador que **deriva estados desde la evidencia** (`scripts/verify-run.mjs`), firmas humanas SSH como prueba de autenticidad, módulos de conocimiento cargables bajo demanda y pruebas adversariales reales.

## Flujo
```
node v10/scripts/init-run.mjs --builder <id> --mode <hotfix|revision|new-build|research> --profile <perfil>
# producir artefactos reales en v10/runs/<id>/ (brief.md, impact.md, implementation.json, ...)
node v10/scripts/run-qa.mjs --run <id> --mode <modo>        # árbol limpio; escribe run-record.json (hechos)
node v10/scripts/verify-run.mjs <id> --require technical    # estados derivados; capas, no un único PASS
```
Estados por gate: `NOT_STARTED → IN_PROGRESS → EVIDENCE_READY → VERIFIED → APPROVED` (+ `BLOCKED`, `REJECTED`). Un gate no avanza con dependencias incompletas.

## Mapa
| Ruta | Contenido |
|---|---|
| `contract.json` | modos, gates (kind, dependencias, validadores), perfiles, pisos de modo/riesgo, confianza |
| `qa.config.json` | única fuente de comandos y presupuestos de QA (se lee del commit, no del árbol de trabajo) |
| `lib/`, `scripts/` | runner, verificador, firmas, pins, agregación de revisiones, sincronización de skills |
| `qa/` | Playwright, axe-core, Lighthouse (lockfile **aislado**, fuera del build del sitio) |
| `trust/` | `allowed_signers` (vacío hasta que el titular lo configure), `roles.json`, `pins.json` |
| `rubric/` | rúbrica de 12 criterios con anclas observables |
| `references/` | módulos: research, creative-direction, motion-design, cinematic-web, frontend-engineering, seo-technical, conversion, review-protocol, benchmark |
| `playbooks/` | Premium Comercial · Signature Studio · Cinematic Flagship |
| `benchmark/` | atlas fijo (muestra curada) y protocolo (NO ejecutado) |
| `tests/` | fixture y pruebas adversariales (se ejecutan con `npm run v10:adversarial`) |
| `evidence/` | resultados crudos de las pruebas ejecutadas |
| `docs/` | modelo de confianza, matriz de riesgos y hallazgos |

## Confianza (resumen)
Integridad ≠ procedencia ≠ autenticidad. Sin clave humana en `trust/allowed_signers`, toda aprobación es `NOT_CERTIFIED` y la publicación no puede autorizarse. Las anclas y los pins se leen de la **base protegida**, no de la rama candidata. Lo que no se puede impedir localmente (R-01…R-06) está en `docs/TRUST-MODEL.md`.

## Alcance
El sistema no despliega ni modifica remoto. La integración de CI se valida localmente (sintaxis y lógica); su ejecución remota y las reglas de branch protection **no están activas hasta que el titular las configure**.
