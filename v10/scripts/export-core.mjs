#!/usr/bin/env node
// LSS WEB V10 — exporta el núcleo a un repositorio PROPIO, sin el sitio de producción de LSS: una sola fuente canónica e inequívoca.
//   node v10/scripts/export-core.mjs --to <carpeta-nueva>
// Qué copia (solo lo versionado en el commit actual): v10/ (sin `project.json` ni `runs/` de LSS: son de un cliente), `.agents/` y `.claude/` (la skill).
// Qué escribe: AGENTS.md, CLAUDE.md, README.md, package.json y .gitignore del NÚCLEO (no del sitio de LSS), y PROCEDENCIA con el commit de origen.
// Después inicializa git (`main`) con un commit que registra de dónde viene. No toca el repositorio de origen, no hace push y no usa remotos.
import { existsSync, mkdirSync, writeFileSync, readFileSync, rmSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const src = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const to = val('--to'); if (!to) { console.error('Uso: node v10/scripts/export-core.mjs --to <carpeta-nueva>'); process.exit(2); }
const dst = resolve(to);
if (existsSync(dst) && readdirSync(dst).length) { console.error(`BLOCKED: ${dst} no está vacía.`); process.exit(2); }
const sh = (cwd, cmd, args, o = {}) => spawnSync(cmd, args, { cwd, encoding: 'utf8', windowsHide: true, maxBuffer: 256 * 1024 * 1024, ...o });
if (sh(src, 'git', ['status', '--porcelain', '--', 'v10', '.agents', '.claude']).stdout.trim()) { console.error('El núcleo de origen tiene cambios sin confirmar: confírmalos para que el commit de origen describa lo exportado.'); process.exit(3); }
const commit = sh(src, 'git', ['rev-parse', 'HEAD']).stdout.trim(); const branch = sh(src, 'git', ['branch', '--show-current']).stdout.trim();
const version = JSON.parse(readFileSync(join(src, 'v10', 'contract.json'), 'utf8')).version;
const origin = sh(src, 'git', ['remote', 'get-url', 'origin']).stdout.trim() || '(sin remoto)';
mkdirSync(dst, { recursive: true });
const files = sh(src, 'git', ['ls-files', '-z', '--', 'v10', '.agents', '.claude']).stdout.split('\0').filter(Boolean)
  .filter((f) => f !== 'v10/project.json' && !/^v10\/runs\//.test(f));
for (const f of files) { const out = join(dst, f); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, readFileSync(join(src, f))); }
mkdirSync(join(dst, 'v10', 'runs'), { recursive: true }); writeFileSync(join(dst, 'v10', 'runs', '.gitkeep'), '');

writeFileSync(join(dst, 'AGENTS.md'), `# LSS WEB V10 — contrato obligatorio del repositorio del NÚCLEO

Este repositorio es la **fuente canónica** del sistema LSS WEB V10 (${version}). No contiene el sitio de ningún cliente. Los clientes lo reciben con \`node v10/scripts/new-client.mjs\` y se actualizan con \`node v10/scripts/update-core.mjs --client <carpeta>\`.

## Reglas
1. Antes de cambiar nada, leer \`CLAUDE.md\`, \`v10/README.md\`, \`v10/OPERACION.md\`, \`v10/contract.json\` y la skill (\`v10/skill/SKILL.md\`).
2. Todo cambio del núcleo se prueba: \`node v10/scripts/check-contract.mjs\` y \`node v10/tests/adversarial.mjs\` deben pasar. Un defecto reproducido recibe una prueba de regresión.
3. Un cambio del núcleo se propaga a los clientes con \`update-core.mjs\`; nunca se parchea dentro de un proyecto.
4. No tocar \`v10/trust/**\` para que algo pase, no firmar, no generar claves del titular, no publicar, no cambiar remotos, DNS, credenciales ni pagos sin autorización explícita.
5. Nunca declarar PASS sin evidencia ejecutada; lo ausente es \`N/D\`. Los presupuestos de rendimiento no se relajan para aprobar.
6. Cambios reversibles: commits pequeños en una rama; la versión se sube en \`v10/contract.json\` y en \`v10/skill/SKILL.md\` (\`node v10/scripts/sync-skills.mjs --apply\`).
`);
writeFileSync(join(dst, 'CLAUDE.md'), `# LSS WEB V10 — instrucciones permanentes de Claude Code (repositorio del núcleo)

@AGENTS.md

Una sola skill de producción: \`lss-web-v10\` (\`.claude/skills/lss-web-v10/SKILL.md\`, copia de \`v10/skill/SKILL.md\`). Para producir o revisar una web de un cliente, abre su SKILL.md y \`v10/OPERACION.md\`; carga solo los módulos de \`v10/references/\` que toquen al gate.
Comandos del núcleo: \`npm run v10:check\`, \`npm run v10:adversarial\`, \`node v10/scripts/autotest.mjs\` (cliente nuevo desde cero), \`node v10/scripts/new-client.mjs --dir <carpeta> --name "<negocio>"\`, \`node v10/scripts/update-core.mjs --client <carpeta>\`.
`);
writeFileSync(join(dst, 'README.md'), `# LSS WEB V10 — núcleo (${version})\n\nFuente canónica del sistema de producción web de LSS. Ver \`v10/README.md\` (qué es), \`v10/OPERACION.md\` (cómo se usa, una página) y \`v10/docs/PROCEDENCIA.md\` (de dónde viene).\n`);
writeFileSync(join(dst, 'package.json'), JSON.stringify({ name: 'lss-web-v10-core', version, private: true, type: 'commonjs', scripts: { 'v10:check': 'node v10/scripts/check-contract.mjs', 'v10:test': 'node v10/tests/adversarial.mjs', 'v10:adversarial': 'node v10/tests/adversarial.mjs', 'v10:autotest': 'node v10/scripts/autotest.mjs' } }, null, 2) + '\n');
writeFileSync(join(dst, '.gitignore'), 'node_modules/\nv10/runs/*\n!v10/runs/.gitkeep\n.env\n.env.*\n!.env.example\n*.log\n');
writeFileSync(join(dst, 'v10', 'docs', 'PROCEDENCIA-EXPORT.md'), `# Exportación a repositorio propio\n\nEste repositorio se creó con \`v10/scripts/export-core.mjs\` el ${new Date().toISOString().slice(0, 10)} a partir de:\n\n* origen: \`${src.replace(/\\/g, '/')}\`\n* rama: \`${branch}\`\n* commit: \`${commit}\`\n* remoto del origen: \`${origin}\`\n* versión del núcleo: ${version}\n\nLa historia anterior de cada archivo vive en ese repositorio de origen (que también aloja la web de LSS); las etiquetas \`v10-core-10.1.0\` y \`v10-core-10.2.4\` marcan las versiones previas. A partir de aquí, el desarrollo del núcleo ocurre en ESTE repositorio. Las rutas de proyectos de clientes no cambian: se actualizan ejecutando \`update-core.mjs\` desde esta carpeta.\n`);
const g = (...a) => sh(dst, 'git', a);
g('init', '-q', '-b', 'main'); g('config', 'core.autocrlf', 'false'); if (!sh(dst, 'git', ['config', 'user.email']).stdout.trim()) { g('config', 'user.email', 'v10@local.invalid'); g('config', 'user.name', 'LSS V10 export'); }
g('add', '-A');
const c = g('commit', '-q', '-m', `Importa el núcleo LSS WEB V10 ${version} desde ${branch}@${commit.slice(0, 7)}\n\nFuente canónica en repositorio propio, sin el sitio de producción de LSS. Origen y procedencia en v10/docs/PROCEDENCIA-EXPORT.md.`);
if (c.status !== 0) { console.error('git commit falló: ' + (c.stderr || c.stdout)); process.exit(1); }
console.log(`NÚCLEO EXPORTADO a ${dst}\n  versión ${version} · ${files.length} archivos · commit ${g('rev-parse', '--short', 'HEAD').stdout.trim()} (origen ${commit.slice(0, 7)})\n  Comprueba: cd "${dst}" && node v10/scripts/check-contract.mjs && node v10/tests/adversarial.mjs`);
