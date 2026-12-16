# LSS WEB V10 - Claude Code

@AGENTS.md

Skill obligatoria: `.claude/skills/lss-web-v10/SKILL.md`. Contrato: `v10/contract.json`. Núcleo: `v10/README.md`. Datos del cliente: `v10/project.json`.
No usar otras skills como orquestador; las especializadas son **Agent Skills** ejecutadas con invocación verificable, no resúmenes. Higgsfield está OFF; si pudiera aportar valor, primero preguntar la elección y el presupuesto, y sin sí explícito seguir V10 gold standard. Nunca crear otra variante comercial de V10.
Antes de cualquier cliente o expediente: `node v10/scripts/skills-preflight.mjs --agent both` (10 skills con hash aprobado; `new-client`/`init-run` lo ejecutan con `--ensure` automático y sin bypass, solo desde fuentes aprobadas; sin fuente → `SKILL_SOURCE_REVIEW_REQUIRED`, buscar en la web y pedir aprobación del titular).
**Skills aplicadas, no solo nombradas (10.4.2):** una sesión por sitio, abierta en su carpeta (si falta `v10/contract.json` → BLOCKED `WRONG_SESSION_ROOT`). Invoca la skill del gate con la herramienta `Skill` ANTES de escribir su documento y otra vez después de cada compactación; el hook `v10/hooks/skill-gate.mjs` (registrado en `.claude/settings.json`) bloquea la escritura si no. Cada decisión cita el archivo que cambia o dice «rechazada» con motivo. El flujo sigue hasta critique y seo (`node v10/scripts/status.mjs <id>`).
Es obligatorio documentar evidencias ejecutadas; las aprobaciones y revisiones las firman humanos con clave propia. Un prototipo privado no necesita firmas; publicar sí.

Stack existente (verificar antes de modificar): Next.js 16.2.4, React 19.2.4, TypeScript 5.9 y Tailwind v4.
Comandos del sitio: `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`.
Publicar exige autorizacion explicita del titular.
