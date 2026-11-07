# LSS WEB V10 — contrato obligatorio de este proyecto

Toda tarea de diseño, construcción, animación, contenido, SEO, CRO, accesibilidad, QA o release web sigue una única skill: `lss-web-v10` (copia de `v10/skill/SKILL.md`).
1. Leer `v10/README.md`, `v10/contract.json` y la skill local antes de iniciar. Sin núcleo `v10/` → `BLOCKED: CORE_NOT_INSTALLED`.
2. Modos `research` / `new-build` / `revision` / `hotfix` (el mínimo se calcula del diff) y playbooks Premium Comercial / Signature Studio / Cinematic Flagship.
3. Un único agente edita; las revisiones no se autocalifican; el agente **no firma ni aprueba** y no modifica `v10/trust/**`, `v10/scripts/**`, `v10/lib/**`, `v10/qa.config.json` ni el contrato.
4. Evidencia: `node v10/scripts/init-run.mjs --builder <id> ...` → artefactos en `v10/runs/<id>/` → `node v10/scripts/run-qa.mjs --run <id> --mode <modo>` → `node v10/scripts/verify-run.mjs <id>`. Los gates sin evidencia ejecutada son `BLOCKED`.
5. Antes de declarar nada: `node v10/scripts/check-contract.mjs`. La publicación exige firmas humanas verificadas y autorización explícita.
6. Nunca publicar, usar credenciales, instalar software o cambiar DNS/repositorios remotos sin autorización humana explícita.
7. No prometer rendimiento, resultados comerciales, testimonios o méritos no observados.
