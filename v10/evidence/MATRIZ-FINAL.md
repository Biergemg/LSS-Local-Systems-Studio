# Matriz final — LSS WEB V10 (ronda 3)

Fecha de corte 2026-11-07. Rama local `feat/lss-web-v10-hardening-20261106`; commits de la ronda `5f350ce`, `6eaaaa5` (+ commit de evidencia posterior). Sin push, merge ni despliegue.
Veredicto global **sin cambios**: V10 **NO** es «ENGINEERING VERIFIED» (rendimiento móvil, licencias, Firefox canónico, contraste y todas las aprobaciones humanas siguen abiertos). No se otorgan PREMIUM VERIFIED ni TOP 1 % VERIFIED.

Reglas de esta matriz: **CORREGIDO** = hubo un defecto y se cambió algo, con prueba. **VERIFICADO** = se ejecutó una comprobación con evidencia cruda; sólo afirma lo que la comprobación cubre. **REQUIERE TITULAR** = la decisión/firma/credencial no es mía. **BLOQUEADO** = el entorno o una dependencia externa impide cerrarlo ahora. Ningún pendiente humano se convirtió en PASS. Todo lo ejecutado es de autoría propia (no certificación independiente).

## CORREGIDO

| ID | Defecto | Corrección | Prueba | Alcance / límite |
|---|---|---|---|---|
| C1 | `licenses` marcaba 14 paquetes LGPL aunque cada plataforma instala sólo 1 (falso positivo de alcance) | `check-licenses.mjs`: alcance por plataforma sólo con `deploy-targets.json` confirmado por el titular; fail-closed | T38, T39 (adversarial) | El check **sigue en FAIL**: la corrección es el mecanismo, no la aprobación |
| C2 | Propuesta de excepción genérica de 14 paquetes y recomendación `--omit=optional` (insegura) | Retiradas (`superseded/`, doc v2); R-09 actualizado | revisión del lockfile (`lockfile-optional-inventory.json`) | Nada firmado |
| C3 | Consentimiento sin ninguna prueba automatizada | 4 pruebas `[consent]` en `site.spec.mjs`; el banner no se tocó | e2e: Chromium ×4 + WebKit ×2 = 120/120; Firefox (Linux) 80/80 | Cubre comportamiento actual, no valida el texto legal |
| C4 | Huecos de la suite adversarial: M06 pins con firma inválida aceptados, M03 constructor-del-manifiesto, M08 digest falsificado, M18 verificador con árbol sucio, M19 `--require-ci` | T40–T44; T16b renombrada (prometía más de lo que probaba) | mutación: 15/20 → 20/20, control OK | Pruebas, no código del verificador; mutantes elegidos por mí |
| C5 | `npm run lint` roto por mis scripts `.cjs` de evidencia (detectado por el QA canónico) | `eslint.config.mjs`: ignora `v10/evidence/**` y `v10/runs/**` | corrida `8be8163c`: lint exit 0 (0 errores) | El código en `v10/lib|scripts|tests|qa` sigue linteado; 10 avisos preexistentes |
| C6 | README de evidencia afirmaba que `v10/runs` no estaba en `.gitignore` (era falso; la «corrección» previa N12 también) | README corregido: `qa/`, `run-record.json`, `verification.json` **sí** están ignorados | `git check-ignore -v` | Implica que los crudos sólo viven en la copia durable + disco |
| C7 | (ronda 2, sigue vigente) 404 sin regreso, clasificación infra/sitio, axe `incomplete` | ver `FINDINGS-MATRIX.md` N1–N5 | 120/120 e2e; T34–T37 | — |

## VERIFICADO

| ID | Qué se verificó | Evidencia cruda | Límite |
|---|---|---|---|
| V1 | Suite adversarial 61/61 en el árbol final | `adversarial-results.json` | Pruebas propias |
| V2 | Mutación del verificador 20/20 (tras C4) | `mutation/MUTATION-REPORT.md`, `mutation-results*.json` | Sólo `v10/lib` |
| V3 | Clon limpio: contrato PASS; veredicto recalculado idéntico campo a campo; adversarial completo (ver `CLEAN-CLONE.md`) | `CLEAN-CLONE.md`, copias en carpeta durable | Mismo equipo/agente |
| V4 | Skills Claude Code + Codex sincronizadas (4 copias, `9f14a912bacb767b`); contrato PASS | salida `sync-skills`/`check-contract` | No se invocó la skill desde Codex |
| V5 | `ci.yml` sin hallazgos de `actionlint` 1.7.12 | `actionlint-ci-yml.txt` | **Estático; no ejecutado en GitHub** |
| V6 | Sitio: lint, typecheck, build, links OK; Chromium/WebKit 120/120; axe 0 violaciones | `run-2026-11-07-8be8163c` | Lab, un equipo; axe cubre una fracción de WCAG |
| V7 | Atribución del rendimiento móvil (hidratación/JS/fuentes/render/laboratorio) | `PERF-DIAGNOSIS.md`, `perf-experiments/` | N pequeño; sin campo; causa CSS no aislada |
| V8 | Firefox funcional en Linux (Docker, Playwright 1.65.0): 80/80 | `FIREFOX-ENTORNO-ALTERNATIVO.md`, `firefox-entorno-alternativo/` | Diagnóstico; no cierra `cross-browser` canónico |
| V9 | Situación real LGPL: 1 paquete por plataforma; GPL-3.0 §0 (transmitir ≠ servir por red) | `LICENSES-LGPL-SHARP.md` v2 | Interpretación jurídica = no mía |
| V10 | Marco legal del banner (LFPDPPP reforma 2025) y opciones O0–O3 | `CONSENT-BANNER-ANALYSIS.md` | No es asesoría legal |
| V11 | Kit de revisión humana preparado (6 grupos, procedimiento) | `HUMAN-REVIEW-KIT.md` | **Preparado, no ejecutado; ninguna fila es PASS** |

## REQUIERE TITULAR

| ID | Decisión / firma | Por qué no es mía | Efecto al cerrarse |
|---|---|---|---|
| T1 | Confirmar plataforma(s) de despliegue → `deploy-targets.json`; decidir **una** excepción por paquete instalado (`license-exceptions.json` con `reviewedBy/At`, `rationale`); consulta legal si se entrega empaquetado | Decisión legal | `licenses` puede pasar |
| T2 | Autorizar (o no) prototipar el aviso SSR (O1) y declarar si hay público UE/opt-in obligatorio | Cumplimiento y producto | Podría bajar el LCP de `/`; no resuelve servicios ni TBT |
| T3 | Claves humanas (FIDO2): `allowed_signers`, `roles.json`, **`pins.json` firmado** | Credenciales | `authenticity` y `verifierPins` dejan de ser `NOT_CERTIFIED/MISSING` |
| T4 | Revisión humana de contraste (6 grupos), teclado, lector de pantalla, diseño (≥3 revisores si perfil `signature-studio`) | Juicio humano | Pendientes humanos → resueltos o convertidos en defectos |
| T5 | Aceptación del titular y autorización de publicación | Aprobación | `ownerAcceptance`/`publication` |
| T6 | Decisión sobre rendimiento móvil: refactor de hidratación del hero, matriz de navegadores (polyfills), o aceptar un presupuesto distinto **mediante cambio firmado**, nunca por el agente | Producto/gobernanza | Posible cumplimiento de LCP/TBT |
| T7 | Copia del respaldo/evidencia fuera de `C:` (R-13) | Decisión de almacenamiento | Recuperabilidad ante fallo de disco |

## BLOQUEADO

| ID | Pendiente | Bloqueo | Se desbloquea con |
|---|---|---|---|
| B1 | Rendimiento móvil: `/` LCP 3293 ms y TBT 471 ms; servicios LCP 2841 ms → **FAIL** (presupuestos 2500/200 intactos) | Sin causa de código comprobada y corregible sin T2/T6; el laboratorio severo no puede distinguirse de la realidad sin campo | T2/T6, ejecutor calibrado (CI), CrUX/RUM o dispositivo real |
| B2 | Firefox en la cadena canónica | Binario de Playwright no arranca en este Windows (H); alt. Linux es sólo diagnóstico | Ejecutar `run-qa` en CI Linux o en el contenedor con árbol limpio |
| B3 | CI real, atestación v4 (`gh attestation verify`), acciones fijadas por SHA | Requiere GitHub/remoto | Autorización de push + PR |
| B4 | CODEOWNERS y branch protection efectivos | Configuración remota | Titular en GitHub |
| B5 | Datos de campo (CrUX/RUM ≥28 días), dispositivos reales, Safari real | Hardware/producción | Medición tras autorización |
| B6 | Benchmark estético internacional | No ejecutado; requiere revisores y presupuesto | T4 |

## Fuera de las cuatro categorías (se declara para no ocultarlo)

* **N10** (etiqueta global `e2e: FAIL` cuando los 40 fallos son Firefox-infra): ABIERTO, cerrable localmente en `derive.mjs`, **no hecho** (invalida QA y pins sin cambiar ninguna decisión). El desglose por subcheck es correcto.
* Variación de laboratorio: la mejora de TBT en servicios entre corridas (305→186 ms) con código idéntico **no** se cuenta como corrección.

## Cierre

Conclusión sólida: no hay falsos positivos en esta matriz respecto a lo que se midió; los cierres locales posibles están hechos o enumerados, y lo que queda depende de firmas, decisiones legales/de producto, configuración remota o mediciones fuera de este equipo.
Inconclusividad explícita: la robustez frente a ataques no ejercitados por mis pruebas, el rendimiento en campo y la calidad estética/accesibilidad percibida no tienen evidencia independiente.
