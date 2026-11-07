# Entregable A — Infraestructura V10: verificación independiente "hasta donde permite el entorno"

Fecha de corte: 2026-11-07 (America/Monterrey). Rama local `feat/lss-web-v10-hardening-20261106`. Sin push, merge ni despliegue.
Commits de esta ronda: `5f350ce` (código/pruebas/docs), `6eaaaa5` (ESLint). Base de la ronda: `0ce5974`.

**Etiquetas que NO se otorgan:** V10 ENGINEERING VERIFIED · PREMIUM VERIFIED · TOP 1 % VERIFIED. Esta entrega no certifica nada.

## 0. Qué significa «independiente» aquí (límite central)

Todo lo ejecutado en este entregable lo diseñó y lo corrió el **mismo agente que construyó V10**. Eso es **verificación propia reforzada**, no certificación
independiente (sesgo de confirmación y de autoevaluación). Lo que sí se hizo para acotar el sesgo:

| Técnica | Qué aporta | Qué NO aporta |
|---|---|---|
| Mutación del verificador (20 mutantes) | Detecta pruebas que no prueban (halló 5 huecos reales) | Los mutantes los eligió el mismo agente |
| Reproducción en clon limpio | Descarta dependencia del árbol de trabajo, de `.env.local` y de archivos sin versionar | Mismo equipo, mismo agente, mismas claves de prueba |
| Veredicto recalculado desde datos crudos | El estado no se escribe a mano: `verify-run` lo deriva | Si los datos crudos se fabrican localmente con cadena recalculada, no se detecta (R-01, T03b) |
| Copia durable + SHA-256 de los crudos | Recuperabilidad e integridad | No es firma de un tercero |

Una verificación independiente exige un tercero con acceso al repositorio, claves propias y CI real (§5).

## 1. Matriz de componentes

Nivel: **E** ejecutado aquí con evidencia cruda · **S** solo análisis estático · **N** no ejecutado.

| Componente | Qué se hizo | Nivel | Resultado | Límite |
|---|---|---|---|---|
| Contrato (`check-contract`) | Ejecutado en el árbol de trabajo y en clon limpio | E | PASS (ambos) | Valida coherencia interna, no seguridad |
| Skill única Claude Code + Codex | `sync-skills --check --global` | E | 4 copias idénticas, hash `9f14a912bacb767b`, sin skills en conflicto | Dos clientes, no los probé invocando la skill desde Codex |
| Suite adversarial propia | Árbol final | E | **61/61** (T00–T44), `adversarial-results.json` | Las diseñó quien implementó las defensas |
| Suite adversarial en clon limpio | `git clone` del repositorio local, sin `.env.local` | E | ver §3 | — |
| Mutación del verificador | 20 mutantes en `v10/lib`, control M00 | E | pasada 1: 15/20; tras T40–T44: **20/20**, control OK | Sólo `v10/lib`; no se mutó runner, CI ni `check-licenses` |
| Runner canónico (`run-qa`) | 2 corridas completas en esta ronda desde árbol limpio | E | ver §2 | Procedencia `LOCAL_UNATTESTED` |
| Recalculo de veredictos | `verify-run` en el árbol y en el clon | E | idéntico campo por campo (`release`, `floors`, `risk`, `global`, todos los gates) | — |
| Separación de funciones | T05a/d, T12, T40 (nuevo: constructor del manifiesto) | E | contenida; M03 ya no sobrevive | Claves de prueba desechables |
| Pins firmados del verificador | T22, T26, T33, T37, T41 (nuevo: firma inválida) | E | contenida; **M06 revelaba un hueco real** (pins con firma ajena habrían contado como SIGNED en un mutante) | En el repositorio real `pins.json` **no existe** (`verifierPins: MISSING`) |
| Árbol limpio / `--require-ci` | T16b (runner), T43 y T44 (nuevos) | E | contenido | — |
| `check-licenses` (alcance por plataforma) | T38/T39 + ejecución real | E | fail-closed; el alcance nunca aprueba | `deploy-targets.json` y excepciones no están firmados |
| CI `ci.yml` | `actionlint` 1.7.12 | S | sin hallazgos (`actionlint-ci-yml.txt`) | **No se ejecutó en GitHub**; la atestación (`gh attestation verify`, v4) y su ruta positiva siguen sin ejercitarse |
| Branch protection / CODEOWNERS | — | N | no verificables localmente | Requiere configuración remota |

## 2. Corridas canónicas de esta ronda (hechos)

| Expediente | Commit | Resultado | Uso |
|---|---|---|---|
| `run-2026-11-07-88169fd8` | `5f350ce` | `lint` FAIL por 6 errores `no-require-imports` en mis scripts `.cjs` de `v10/evidence/perf-experiments` (ESLint los recorría) | **Registro de la falla**; veredicto en `superseded/verify-run-88169fd8-lint-fail.json`; no es evidencia vigente |
| `run-2026-11-07-8be8163c` | `6eaaaa5` | lint OK; resto igual que abajo | **Vigente** |

Resumen de `run-2026-11-07-8be8163c` (QA técnico = `BLOCKED`; autenticidad `NOT_CERTIFIED`; pins `MISSING`; publicación `NOT_AUTHORIZED`):

* OK: lint (0 errores, 10 avisos preexistentes de variables sin uso), typecheck, build, links, browser/responsive/keyboard/reduced-motion/ctas, accessibility (0 violaciones).
* FAIL: licenses (decisión humana), performance (presupuesto móvil), e2e (únicamente por Firefox: 40/40 fallos son `browserType.launch`; Chromium ×4 y WebKit ×2 = 120/120).
* BLOCKED_INFRASTRUCTURE: cross-browser (Firefox).
* Pendientes humanos: 6 grupos de contraste (axe `incomplete`).

Hallazgo de proceso: el QA canónico detectó una regresión mía (ESLint ↔ scripts de evidencia). Es evidencia de que el runner funciona como detector, y también de que añadir archivos a `v10/evidence` sin comprobar `npm run lint` tiene coste.

## 3. Clon limpio

Ver `v10/evidence/CLEAN-CLONE.md` (resultado y comandos).

## 4. Defectos de la infraestructura hallados en esta ronda

| # | Defecto | Cómo se halló | Estado |
|---|---|---|---|
| I1 | Sin prueba para pins presentes con firma inválida (M06) | Mutación | CORREGIDO (T41) |
| I2 | Sin prueba del firmante = constructor del manifiesto (M03) | Mutación | CORREGIDO (T40) |
| I3 | Sin prueba de `materialDigest` falsificado (M08) | Mutación | CORREGIDO (T42) |
| I4 | T16b prometía «runner y verificador» y sólo probaba el runner; el verificador no se probaba (M18) | Mutación | CORREGIDO (T43; título corregido) |
| I5 | `--require-ci` sin prueba (M19) | Mutación | CORREGIDO (T44) |
| I6 | ESLint recorría evidencia (self-inflicted) | QA canónico | CORREGIDO (`6eaaaa5`) |
| I7 | README de evidencia afirmaba que `v10/runs` no estaba en `.gitignore`; **falso**: `qa/`, `run-record.json` y `verification.json` están ignorados (líneas 35–37) | `git check-ignore` | CORREGIDO (README); la «corrección» de la ronda anterior (N12) era errónea |
| I8 | Etiqueta global `e2e: FAIL` cuando los 40 fallos son Firefox-infra (N10) | QA | **ABIERTO**, cerrable localmente (cambio de `derive.mjs`), no hecho: invalidaría pins/QA y no cambia ninguna decisión |

## 5. Lo que no se puede cerrar aquí

| Pendiente | Por qué | Quién |
|---|---|---|
| Anclas humanas (`allowed_signers`, `roles.json`) y `pins.json` firmado | Requiere clave del titular; el agente no debe tenerla (R-03) | Titular |
| Ejecución del CI en GitHub, atestación v4, `--signer-workflow` | Requiere remoto/autorización | Titular |
| CODEOWNERS + branch protection | Configuración remota | Titular |
| Acciones fijadas por SHA (R-07) | Requiere verificar contra repos oficiales | Titular/remoto |
| Auditoría independiente real | Tercero con acceso | Titular |

## 6. Cierre

Conclusión sólida (alcance acotado): los controles probados **detectan** los ataques que la suite ejercita (61/61; 20/20 mutantes tras cerrar 5 huecos; veredicto reproducido en clon limpio) y los huecos hallados eran de las **pruebas**, no del verificador.
Inconclusividad explícita: no hay evidencia independiente de que no existan ataques que ni yo ni mis mutantes ejercitamos; la ruta CI/atestación, las anclas humanas y la protección de rama no se han ejercido nunca.
