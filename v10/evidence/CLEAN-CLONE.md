# Reproducción en clon limpio

**Qué prueba:** que los controles de V10 y el veredicto recalculado dependen únicamente de lo versionado en Git, no del árbol de trabajo, de `.env.local` ni de archivos locales sin versionar.
**Qué NO prueba:** independencia (mismo equipo, mismo agente, mismas claves de prueba desechables) ni nada de la capa remota (CI, atestación, branch protection).

## Procedimiento (script `v10_clone.ps1`, copia del log en `clean-clone/clone-log.txt`)

1. `git clone --no-hardlinks <repositorio local> %TEMP%\v10_clean\lss-web-clean`; checkout de `feat/lss-web-v10-hardening-20261106`.
2. Comprobaciones previas (H): `HEAD = 6eaaaa5683659f84e9e4bcc2b4a683a22c95a3f9`; `git status` sin cambios; **`.env.local` ausente en el clon**.
3. `node v10/scripts/check-contract.mjs`.
4. Copia del expediente `run-2026-11-07-8be8163c` (datos crudos, que no están versionados) al clon y `node v10/scripts/verify-run.mjs <id> --json`.
5. Comparación campo a campo con el veredicto producido en el árbol de trabajo (`clean-clone/compare` en el log).
6. `node v10/tests/adversarial.mjs` completo dentro del clon.

## Resultados (hechos)

| Paso | Resultado |
|---|---|
| `check-contract` | **PASS** (exit 0) |
| `verify-run` sobre el expediente copiado | exit 1 (esperado: no verificado) |
| Comparación con el veredicto del árbol de trabajo | **idéntico**: `runId`, `floors`, `risk`, `release`, `global` iguales y **0 gates distintos** |
| Adversarial en el clon | **61/61** (exit 0; duración ≈11 min) |

Archivos: `clean-clone/clone-log.txt`, `clean-clone/verify-clone.json`, `clean-clone/adversarial-results-clon.json`.

## Lo que implica y lo que no

* H: el contrato, el verificador, el recálculo de veredictos y las 61 pruebas **no dependen** de `.env.local` ni de archivos sin versionar (sólo se necesitó copiar los datos crudos de QA, que `.gitignore` excluye por diseño).
* H: el veredicto sale **idéntico** al recalcularlo en otro checkout → es determinista respecto a los datos crudos.
* **No** se reprodujo el QA del sitio en el clon (requeriría `npm ci`, build y 6–7 min de laboratorio); por tanto la equivalencia del *sitio* sin `.env.local` (texto del aviso con/sin Meta Pixel) sigue sin medirse: las pruebas `[consent]` están escritas para tolerar ambas variantes pero sólo se ejecutaron con `.env.local` presente.
* El expediente copiado no es reproducible sólo desde Git: **los crudos viven fuera de Git** (ver README); sin la copia durable, el veredicto no se puede recomputar.
