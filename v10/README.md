# LSS WEB V10 — núcleo de producción (10.4.2, multicliente)

**Estado: `V10 ENGINEERING VERIFIED` solo en el alcance de las pruebas listadas en `v10/evidence/`.** No equivale a `PREMIUM VERIFIED` ni a `TOP 1 % VERIFIED`: no hay revisión estética independiente ni benchmark ejecutados. Detalle y límites: `docs/TRUST-MODEL.md`, `docs/RISKS.md`.

## Cliente nuevo en tres pasos (sin tocar el núcleo)
```
node <núcleo>/v10/scripts/new-client.mjs --dir <carpeta> --name "<negocio>"   # núcleo + sitio base + git + QA + expediente
# 1) brief → research → copy → cro → concepts → construir → commit del código   (copy y CRO ANTES del diseño)
# 2) init-run --from <id> si el código cambió; capture.mjs --styleframes; run-qa.mjs --run <id> --mode new-build   (sin confirmar v10/runs/<id>/ entre medias)
# 3) verify-run.mjs <id> --require prototype   y   npm run preview -- --build   (Android por Wi-Fi)
node <núcleo>/v10/scripts/update-core.mjs --client <carpeta>   # propaga una corrección del núcleo; luego: git rebase main
```
Explorar y construir **no** piden firmas. Publicar sí: el titular registra su clave una vez (`trust-init`) y firma cada decisión (`sign`). El agente no firma.

## Política única: Agent Skills y herramientas creativas
El único sistema comercial es **LSS WEB V10**. La única Agent Skill orquestadora es `lss-web-v10`, con especialistas reales trazados; la versión semántica del contrato sirve solo para compatibilidad interna. Higgsfield es **opcional y OFF** hasta elección por tarea, presupuesto informado y consentimiento separado para suscripción. Si el titular lo descarta o no responde, usar el stack gold standard y continuar. Ver `references/higgsfield-opt-in.md`; comprobar el default-deny con `node v10/tests/higgsfield-gate.mjs`.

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
