<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know
This version may have breaking changes. Before changing Next.js APIs, read the matching guide in node_modules/next/dist/docs/ and check deprecations.
<!-- END:nextjs-agent-rules -->

# LSS WEB V10 — contrato obligatorio del repositorio

Sistema activo: **LSS WEB V10**, único sistema de producción web. Skill: `lss-web-v10` (fuente canónica `v10/skill/SKILL.md`). Núcleo, verificadores y módulos: `v10/`.
No activar orquestadores o skills anteriores. Las herramientas externas son optativas y requieren revisión de licencia.

## Activación obligatoria (Claude Code, Codex y otros agentes)
1. Antes de planear o editar una web, leer `CLAUDE.md`, `v10/README.md`, `v10/contract.json` y la skill local (`.agents/skills/lss-web-v10/SKILL.md` o `.claude/skills/lss-web-v10/SKILL.md`).
2. Elegir modo `research`, `new-build`, `revision` o `hotfix`. El modo y el riesgo **mínimos se calculan del diff real**; no se pueden degradar para evitar controles.
3. Cargar solo los módulos de `v10/references/` que correspondan al gate (la skill tiene la tabla). Si falta un módulo o recurso imprescindible, declarar `BLOCKED`.
4. Un implementador escribe código; las investigaciones paralelas son de solo lectura. La revisión independiente no recibe la autojustificación del constructor.
5. No declarar PASS, COMPLETE, calidad premium, cumplimiento o publicación sin evidencia derivada por `v10/scripts/verify-run.mjs`. Sin evidencia ejecutada, el estado es `BLOCKED`/`PENDIENTE`.
6. El agente **no firma ni aprueba** nada y **no modifica** `v10/trust/**`, `v10/scripts/**`, `v10/lib/**`, `v10/qa.config.json`, `v10/contract.json` ni `v10/rubric/**` para hacer pasar un gate. Esos cambios son de gobernanza humana (CODEOWNERS) y exigen re-firmar `v10/trust/pins.json`.
7. Cambios visuales de Signature/Flagship: conceptos divergentes, styleframes desktop/móvil, motion plan y aprobación humana firmada **antes del build**.
8. Comandos de verificación: `npm run v10:check` (contrato y guarda de claves inertes), `npm run v10:adversarial` (pruebas adversariales reales), `node v10/scripts/sync-skills.mjs --check --global` (skills sincronizadas y sin conflictos).

## Fuentes de verdad y seguridad
* Oferta, claims y políticas: documentación aprobada por el titular; no inventar pruebas sociales, clientes, resultados ni garantías.
* No tocar secretos, `.env*`, DNS, Vercel, GitHub remoto (incluidas reglas de branch protection), pagos ni licencias sin aprobación explícita.
* Las herramientas de QA viven aisladas en `v10/qa/` con su propio lockfile; no se añaden al build del sitio. Modificar `.github/workflows/` o los lockfiles requiere que el titular lo haya pedido y queda registrado en `impact.md` (riesgo crítico/alto).
* Archivos generados (`next-env.d.ts`, `*.tsbuildinfo`, `.ai-context/session-context.md`) están ignorados y no se versionan; no editarlos a mano.
* Respetar cambios locales preexistentes. Un gate fallido produce reporte verificable y estado `BLOCKED`, nunca un bypass.
* Evidencias, auditorías y artefactos estéticos no son equivalentes; la calidad creativa la evalúa una revisión independiente humana.
