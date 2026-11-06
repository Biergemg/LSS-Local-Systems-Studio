# LSS WEB V10 — instrucciones permanentes de Claude Code

@AGENTS.md

Este proyecto usa una sola skill de producción: `lss-web-v10`, en `.claude/skills/lss-web-v10/SKILL.md`.
Para tareas de diseño, construcción, revisión, animación, conversión, SEO, accesibilidad y despliegue web, abrir su SKILL.md y el contrato `v10/contract.json` antes de proponer cambios.

El sistema distingue `research`, `new-build`, `revision`, `hotfix`. V10 decide los módulos; no encadenar skills heredadas.
Las herramientas pueden ayudar, pero nunca sustituyen concepto, evidencia o juicio humano.
El agente no declara aprobación estética independiente a partir de su propia evaluación.

Stack existente (verificar antes de modificar): Next.js 16.2.4, React 19.2.4, TypeScript y Tailwind v4.
Comandos: `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run v10:check`, `npm run v10:test`.
La matriz de gate y los perfiles comerciales, signature y cinematic están en `v10/`.
La producción y publicación requieren autorización explícita. Cualquier métrica ausente queda N/D, jamás PASS.
