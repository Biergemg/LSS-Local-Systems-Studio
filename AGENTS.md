<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know
This version may have breaking changes. Before changing Next.js APIs, read the matching guide in node_modules/next/dist/docs/ and check deprecations.
<!-- END:nextjs-agent-rules -->

# LSS V10 — contrato obligatorio del repositorio

Sistema activo: **LSS WEB V10**, único contrato de producción web.
La skill se llama `lss-web-v10`. Sus conocimientos y validadores están en `v10/`.
No activar orquestadores o skills anteriores como pipeline. Las herramientas externas son optativas y requieren comprobación de licencia.

## Activación obligatoria (Codex, Claude Code y otros agentes)
1. Antes de planear o editar una web, leer `CLAUDE.md`, `v10/README.md`, `v10/contract.json` y la skill local `.agents/skills/lss-web-v10/SKILL.md` o `.claude/skills/lss-web-v10/SKILL.md`.
2. Elegir modo `research`, `new-build`, `revision` o `hotfix` según impacto real; no degradar el modo para evitar controles.
3. Leer únicamente los módulos V10 correspondientes, sin omitir requisitos aplicables. Si falta un módulo o recurso imprescindible, declarar BLOCKED.
4. Un implementador escribe código; investigaciones paralelas son de solo lectura. La revisión independiente no debe recibir la autojustificación del constructor.
5. No declarar PASS, COMPLETE, calidad premium, cumplimiento o publicación sin evidencia reproducible y gate aplicable.
6. Cambios visuales de Signature/Flagship: conceptos divergentes, styleframes desktop/móvil, motion plan y aprobación humana **antes del build**.
7. Toda publicación exige `node v10/scripts/check-release.mjs <ruta-manifest.json>` con exit 0 y consentimiento explícito del propietario.
8. Ejecutar `npm run v10:check` al cambiar contrato/skill/harness y `npm run v10:test` para validar reglas negativas.

## Fuentes de verdad y seguridad
- Oferta, claims y políticas: documentación aprobada por titular; no inventar pruebas sociales, clientes, resultados ni garantías.
- No tocar secretos, `.env*`, DNS, Vercel, GitHub remoto, pagos ni licencias sin aprobación explícita.
- No modificar `.github/workflows/` ni lockfiles por omisión; documentar bloqueo si hace falta.
- Respetar cambios locales preexistentes y nunca modificar `.ai-context/session-context.md` sin petición específica.
- Si un gate falla: reporte verificable y estado BLOCKED, no bypass.
- Evidencias, auditorías y artefactos estéticos no son equivalentes; tratar la calidad creativa como evaluación independiente.
