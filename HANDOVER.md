# HANDOVER — LSS WEB V10 (10.1.0, rama de remediación)

Sistema vigente: `lss-web-v10`. Leer `AGENTS.md`, `CLAUDE.md`, `v10/README.md`, `v10/docs/TRUST-MODEL.md` y `v10/docs/RISKS.md`.

## Estado a 2026-11-06
* Remediación de los hallazgos de la auditoría independiente implementada en la rama `feat/lss-web-v10-hardening-20261106` (local; sin push, merge ni despliegue).
* Verificado por ejecución: contrato sin claves inertes, pruebas adversariales (resultados en `v10/evidence/adversarial-results.json`), skills sincronizadas en 4 ubicaciones, skill V8 retirada del descubrimiento de Codex.
* **No certificado:** calidad estética (sin revisión humana independiente), posición internacional (benchmark definido, no ejecutado), Core Web Vitals de campo, lector de pantalla/dispositivos físicos.

## Acciones pendientes del titular (no las puede hacer el agente)
1. Generar clave con presencia humana y registrarla en `v10/trust/allowed_signers` + `roles.json`; firmar `v10/trust/pins.json` (`docs/TRUST-MODEL.md`).
2. Configurar en GitHub: CODEOWNERS (`v10/**`, `.github/**`), branch protection en `main` con revisión obligatoria y el check de CI requerido.
3. Reclutar ≥ 3 revisores humanos independientes (claves con rol `reviewer`) si se quiere certificar estética/benchmark.
4. Decidir licencias del inventario (`v10/qa/license-exceptions.json`) y revisar el desfase de vulnerabilidades reportadas por `npm audit` en las herramientas de QA aisladas.
5. Autorizar el push de la rama cuando se haya revisado.

No tocar DNS, Vercel ni GitHub remoto automáticamente.
