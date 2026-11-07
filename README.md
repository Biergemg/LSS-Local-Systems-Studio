# LSS — sitio oficial

Repositorio de la web de Local Systems Studio.

## Producción asistida por IA
**Sistema único: LSS WEB V10.** Antes de crear o modificar el sitio, Claude Code/Codex deben seguir `AGENTS.md`, `CLAUDE.md` y la skill `lss-web-v10`. Contrato, flujo y modelo de confianza en `v10/README.md` y `v10/docs/`.

## Comandos
- `npm run dev`: desarrollo local.
- `npm run lint`: ESLint.
- `npx next typegen && npx tsc --noEmit`: tipos (`next-env.d.ts` se genera y no se versiona).
- `npm run build`: compilación.
- `npm run v10:check`: contrato V10 (incluye guarda de claves inertes y skills sincronizadas).
- `npm run v10:adversarial`: pruebas adversariales reales del sistema de evidencias y aprobaciones.
- `node v10/scripts/run-qa.mjs --run <id> --mode <modo>` y `node v10/scripts/verify-run.mjs <id>`: QA canónico y verificación de expediente (requiere `npm ci --prefix v10/qa` y navegadores de Playwright).
