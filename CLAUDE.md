# LSS WEB V10 — instrucciones permanentes de Claude Code

@AGENTS.md

Este proyecto usa una sola skill de producción: `lss-web-v10` (`.claude/skills/lss-web-v10/SKILL.md`, copia de `v10/skill/SKILL.md`).
Para diseño, construcción, revisión, animación, conversión, SEO, accesibilidad y despliegue web, abre su SKILL.md y `v10/contract.json` antes de proponer cambios. Carga solo los módulos de `v10/references/` que correspondan al gate.

Modos: `research`, `new-build`, `revision`, `hotfix` (mínimos calculados del diff). Perfiles: Premium Comercial, Signature Studio, Cinematic Flagship (`v10/playbooks/`).
Las herramientas ayudan, pero nunca sustituyen concepto, evidencia ni juicio humano. El agente no declara aprobación estética independiente a partir de su propia evaluación y no firma nada.

Stack existente (verificar antes de modificar): Next.js 16.2.4, React 19.2.4, TypeScript 5.9 y Tailwind v4.
Comandos del sitio: `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`.
Comandos V10: `npm run v10:check`, `npm run v10:adversarial`, `node v10/scripts/init-run.mjs`, `node v10/scripts/run-qa.mjs`, `node v10/scripts/verify-run.mjs`.
Publicar exige autorización explícita del titular. Cualquier métrica ausente queda `N/D`, jamás PASS.
