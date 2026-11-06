# HANDOVER — LSS WEB V10

Sistema vigente: `lss-web-v10`. Leer `AGENTS.md`, `CLAUDE.md`, `v10/README.md` y `v10/contract.json`.

Estado de transición a 2026-11-06:
- Skill maestra modular creada para Codex y Claude Code.
- Scripts de contrato, autoevaluación negativa y bloqueo de release creados.
- Operación anterior retirada del entorno activo y preservada en un archivo histórico externo; Git conserva historia.
- La web actual NO ha sido rediseñada ni publicada desde este proceso.
- No existe benchmark ciego V10 frente a otros sistemas.
- Revisión humana y Core Web Vitals de campo del commit actual: pendientes.

Siguiente paso técnico autorizado: verificar `npm run v10:check`, `npm run v10:test`, lint, tipos y build. No tocar DNS, Vercel ni GitHub remoto automáticamente.
Decisiones abiertas: integración de gate en CI requiere aprobación; auditoría humana y navegador en dispositivos físicos requieren ejecución documentada.
