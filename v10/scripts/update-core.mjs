#!/usr/bin/env node
// LSS WEB V10 — actualiza el NÚCLEO de un cliente existente desde este repositorio canónico, sin tocar su sitio, su proyecto ni sus expedientes.
//   node v10/scripts/update-core.mjs --client <carpeta> [--dry-run]
// Para qué: un defecto del núcleo se corrige UNA vez aquí y se propaga a cada cliente con este comando, en vez de parchear a mano dentro de la rama de trabajo
// (eso sube el riesgo a «crítico» porque la rama modificaría v10/**). Condiciones: el cliente está en `main` con el árbol limpio.
// Qué copia: exactamente el plan del núcleo (scripts, lib, qa, referencias, contrato, skill, plantillas). NO toca: v10/trust/**, v10/project.json, v10/runs/**,
// v10/evidence/**, app/, components/, lib/ del cliente, ni AGENTS.md / CLAUDE.md si ya existen y fueron editados. Crea UN commit en `main` y termina.
// Después, la rama de trabajo se rebasa con `git rebase main` (el comando lo imprime). No hace push ni toca remotos.
import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { corePlan, targetMustBeSeparate, CLAUDE_SETTINGS, mergeClaudeSettings } from '../lib/install.mjs';

const argv = process.argv.slice(2);
const val = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const source = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const clientArg = val('--client'); const dry = argv.includes('--dry-run');
if (!clientArg) { console.error('Uso: node v10/scripts/update-core.mjs --client <carpeta> [--dry-run]'); process.exit(2); }
const target = resolve(clientArg);
try { targetMustBeSeparate(source, target); } catch (e) { console.error(e.message); process.exit(2); }
if (!existsSync(join(target, 'v10', 'contract.json'))) { console.error('BLOCKED: CORE_NOT_INSTALLED — la carpeta no tiene V10. Usa new-client.mjs.'); process.exit(2); }
const git = (...a) => spawnSync('git', a, { cwd: target, encoding: 'utf8', windowsHide: true });
if (git('rev-parse', '--is-inside-work-tree').status !== 0) { console.error('El cliente no es un repositorio git.'); process.exit(2); }
const branch = git('branch', '--show-current').stdout.trim();
if (branch !== 'main') { console.error(`El cliente está en «${branch}». Cambia a main (git switch main) para actualizar el núcleo; luego rebasa tu rama de trabajo.`); process.exit(2); }
// Los expedientes sin versionar (v10/runs/) no cuentan como cambios: el QA exige justamente que no se confirmen entre init-run y run-qa.
const dirty = git('status', '--porcelain').stdout.split('\n').filter((l) => l.trim() && !l.startsWith('?? v10/runs/'));
if (dirty.length) { console.error('El árbol del cliente tiene cambios sin confirmar. Confírmalos o descártalos primero.'); process.exit(2); }

const sameBytes = (a, b) => existsSync(a) && existsSync(b) && readFileSync(a).equals(readFileSync(b));
const KEEP_IF_EDITED = new Set(['AGENTS.md', 'CLAUDE.md']); // se regeneran desde plantilla solo si el cliente aún no los tocó (no hay forma de saberlo → solo si faltan)
const changed = [];
for (const [from, rel] of corePlan(source)) {
  const to = join(target, rel);
  if (KEEP_IF_EDITED.has(rel) && existsSync(to)) continue;
  if (sameBytes(from, to)) continue;
  changed.push([from, to, rel]);
}
// .claude/settings.json (hooks skill-gate y skill-reminder, 10.4.2): se FUSIONA, añadiendo solo las entradas de V10 que falten.
const csTo = join(target, CLAUDE_SETTINGS[1]);
const csNext = mergeClaudeSettings(readFileSync(join(source, CLAUDE_SETTINGS[0]), 'utf8'), existsSync(csTo) ? readFileSync(csTo, 'utf8') : null);
if (csNext !== null) changed.push([null, csTo, CLAUDE_SETTINGS[1] + ' (hooks de V10)']);
// .gitignore: se AÑADEN las líneas requeridas por el QA que falten (p. ej. test-results/), sin quitar ni reordenar las del cliente.
const giPath = join(target, '.gitignore');
const lines = (t) => t.split('\n').map((l) => l.replace(/\r$/, ''));
const wantGi = lines(readFileSync(join(source, 'v10', 'templates', 'site', '_gitignore'), 'utf8')).filter((l) => l.trim() && !l.startsWith('#'));
const haveGi = existsSync(giPath) ? lines(readFileSync(giPath, 'utf8')).map((l) => l.trim()) : [];
const missingGi = wantGi.filter((l) => !haveGi.includes(l));
if (missingGi.length) changed.push([null, giPath, `.gitignore (+${missingGi.length} líneas)`]);
const old = JSON.parse(readFileSync(join(target, 'v10', 'contract.json'), 'utf8')).version;
const now = JSON.parse(readFileSync(join(source, 'v10', 'contract.json'), 'utf8')).version;
console.log(`Núcleo del cliente: ${old} → ${now}. Archivos que cambian: ${changed.length}.`);
for (const [, , rel] of changed.slice(0, 40)) console.log('  · ' + rel);
if (changed.length > 40) console.log(`  … y ${changed.length - 40} más`);
if (dry || !changed.length) { console.log(dry ? 'DRY-RUN: no se escribió nada.' : 'El núcleo ya está al día.'); process.exit(0); }
for (const [from, to] of changed) { if (!from) continue; mkdirSync(dirname(to), { recursive: true }); copyFileSync(from, to); }
if (csNext !== null) { mkdirSync(dirname(csTo), { recursive: true }); writeFileSync(csTo, csNext); }
if (missingGi.length) {
  const cur = existsSync(giPath) ? readFileSync(giPath, 'utf8') : '';
  writeFileSync(giPath, cur + (cur && !cur.endsWith('\n') ? '\n' : '') + '# V10 QA\n' + missingGi.join('\n') + '\n');
}
// Se confirma exactamente lo que este comando escribió (el árbol estaba limpio). Antes se usaba «add -A -- . :!v10/runs», que git rechaza con código 1 cuando el cliente ignora v10/runs/ en su .gitignore.
if (git('add', '--', ...changed.map(([, to]) => relative(target, to))).status !== 0) { console.error('git add falló (los expedientes de v10/runs no se versionan)'); process.exit(1); }
const msg = `chore(v10-core): actualiza el núcleo ${old} → ${now} desde el repositorio canónico`;
const c = git('commit', '-q', '-m', msg);
if (c.status !== 0) { console.error('git commit falló: ' + (c.stderr || c.stdout)); process.exit(1); }
console.log(`Commit en main: ${git('rev-parse', '--short', 'HEAD').stdout.trim()}.\nSi tenías una rama de trabajo: git switch <rama> && git rebase main  (y abre un expediente nuevo con init-run --from <anterior>, porque el commit base cambió).`);
console.log('Si v10/qa/package-lock.json cambió: npm ci --prefix v10/qa');
