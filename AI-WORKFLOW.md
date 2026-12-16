# LSS WEB V10 — log operativo

## 2026-11-06 — instalación del sistema
Se crea la skill `lss-web-v10`, el contrato de fases, módulos y scripts. Los expedientes anteriores se retiran de la ruta operativa y se preservan fuera del repositorio (hashes verificados).

## 2026-11-06 — remediación tras auditoría independiente (10.1.0)
Rama `feat/lss-web-v10-hardening-20261106`. Se reemplaza el verificador por un runner canónico que registra hechos y un verificador que deriva estados desde la evidencia; contrato sin claves decorativas; firmas SSH humanas para aprobaciones y revisiones; anclas y pins leídos de la base protegida; pisos de modo y riesgo calculados del diff; QA con Playwright, axe-core y Lighthouse (lockfile aislado en `v10/qa/`); módulos de conocimiento profundos; rúbrica y protocolo de benchmark. Evidencia cruda: `v10/evidence/`. Límites: `v10/docs/TRUST-MODEL.md` y `v10/docs/RISKS.md`.
**No se declara certificación estética, posición internacional ni QA de campo.**

## Regla de registro
Anotar para cada fase fecha, commit, ejecutor, comando, exit code, archivo de evidencia, decisión humana y estado. No inventar invocaciones ni resúmenes. Los resultados del QA los emite `verify-run.mjs` a partir de datos crudos, no el agente.
