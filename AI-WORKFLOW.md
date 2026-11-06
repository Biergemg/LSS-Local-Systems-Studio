# LSS WEB V10 — log operativo

## Activación local
2026-11-06: se crea la skill `lss-web-v10`, contrato de fases, módulos especializados y scripts de verificación. Los expedientes históricos se retiran de la ruta operativa y se preservan fuera del repositorio.
2026-11-06: **no se declara certificación estética ni QA del sitio actual**. Los resultados históricos no son una evaluación nueva.
Todo nuevo trabajo escribe evidencias ejecutadas en `v10/runs/<id>/` y usa `v10/contract.json` como fuente normativa.

## Regla de registro
Anotar para cada fase fecha, fuente/commit, ejecutor, comando, exit code, archivo de evidencia, decisión humana y estado PASS/FAIL/BLOCKED. No inventar invocaciones ni resúmenes.
