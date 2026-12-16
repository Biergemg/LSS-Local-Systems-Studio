# Pruebas de mutación del verificador V10 — informe

**Qué mide:** si la suite adversarial *propia* (`v10/tests/adversarial.mjs`) detecta cambios deliberados en el verificador (`v10/lib`).
**Qué NO es:** certificación independiente. Los mutantes los eligió el mismo agente que escribió las pruebas (sesgo de selección: probablemente
hay mutantes más difíciles que no se me ocurrieron). 20 mutantes ≠ cobertura exhaustiva.

Herramienta: `v10/evidence/mutation/run-mutation.mjs`. Cada mutante = copia del repo + UN reemplazo exacto de texto; etapa 1 = pruebas que deberían detectarlo,
etapa 2 (solo si sobrevive) = suite completa. Control M00 (cambio idéntico) debe sobrevivir: **CONTROL_OK** en ambas pasadas (la copia y la suite funcionan fuera del árbol original).
Crudos: `mutation-results-pasada1.json`, `mutation-results-pasada2.json`, `mutation-results.json` (= pasada 1 original, copia conservada).

## Pasada 1 — suite de 56 pruebas (antes de este informe)

Resultado: **15/20 eliminados, 5 supervivientes, 0 errores.**

| Mutante | Cambio | Resultado | Diagnóstico |
|---|---|---|---|
| M03 | `verifySigned` deja de rechazar al firmante que es el constructor del manifiesto | SURVIVED | Hueco real de prueba: ninguna prueba firmaba como `owner` siendo `manifest.builderId`. (La mitad `r.includes('builder')` de esa línea es inalcanzable con anclas válidas: `trustStatus` ya invalida las anclas si un principal tiene `builder`+`owner`; queda como defensa en profundidad no probada por separado.) |
| M06 | `pinsStatus` acepta pins sin firma válida | SURVIVED | **Hueco real y grave:** el mutante devolvía `SIGNED` para una firma de clave ajena. Existían pruebas de pins *ausentes* o con *deriva*, ninguna de pins presentes con firma inválida |
| M08 | no se detecta `materialDigest` del registro falsificado | SURVIVED | Hueco real: solo se probaba el commit declarado (T07a), no el digest declarado |
| M18 | el verificador ignora árbol sucio (`WORKTREE_DIRTY`) | SURVIVED | Hueco real + **título engañoso**: T16b dice «bloquea runner y verificador» pero solo probaba el runner |
| M19 | `--require-ci` no se exige | SURVIVED | Hueco real: T24b/T25 no usan `requireCi` |

Los 15 eliminados cubren: separación de funciones a nivel de anclas (M01), firma inválida (M02), rol (M04), deriva de pins (M05), QA obsoleto (M07), cadena (M09), comando fuera de config (M10), duración (M11), futuro (M12), hash de log (M13), skipped (M14), presupuestos (M15), axe (M16), publicación siempre autorizada (M17), QA anterior al commit (M20).
Nota M20: murió porque T08 espera ese código concreto, aunque otro control (`QA_TOO_OLD`) también salta; la detección depende de qué código espera la prueba.

## Cierre de huecos (solo pruebas; el verificador no se tocó)

T40 (M03), T41 (M06), T42 (M08), T43 (M18; el título de T16b se corrigió para no prometer más de lo que probaba), T44 (M19). Cada una incluye un control positivo o negativo para no ser trivialmente verdadera.

## Pasada 2 — mismos mutantes supervivientes contra la suite ampliada

Resultado: **5/5 eliminados, control OK, 0 errores** (M03←T40, M06←T41, M08←T42, M18←T43, M19←T44).
Los otros 15 no se repitieron: añadir pruebas no puede hacer que un mutante ya eliminado sobreviva (las pruebas previas siguen en la suite); la suite completa se vuelve a ejecutar aparte (`adversarial-results.json`).

## Total acumulado: 20/20 mutantes eliminados con la suite final. Límites

* Mutaciones solo en `v10/lib/*`; no se mutaron `v10/scripts/*` (runner), `ci.yml`, `check-licenses.mjs` ni `contract.json`.
* Los mutantes M18/M19 (pasada 1, etapa 2) y M20 se copiaron mientras se editaba `adversarial.mjs`; su resultado «superviviente» no depende de las pruebas T40–T42 añadidas en ese intervalo.
* Un mutante eliminado prueba que *alguna* prueba lo nota, no que el comportamiento sea correcto en producción.
