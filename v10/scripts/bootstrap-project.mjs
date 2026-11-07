#!/usr/bin/env node
// LSS WEB V10 — instala el núcleo en un proyecto NUEVO (simulación por defecto; --apply para copiar).
// No instala paquetes, no toca git, no copia anclas de confianza ni pins ni expedientes: cada proyecto configura sus propias claves humanas.
import { existsSync, mkdirSync, readdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = process.argv[2]; const apply = process.argv.includes('--apply');
if (!arg || arg.startsWith('--')) { console.error('Uso: node v10/scripts/bootstrap-project.mjs <proyecto-destino> [--apply]'); process.exit(2); }
const target = resolve(arg);
const inside = (a, b) => { const r = relative(a, b); return !r || (!r.startsWith('..') && !isAbsolute(r)); }; // ¿b está dentro de a (o es a)?
if (inside(source, target) || inside(target, source)) { console.error('TARGET_MUST_BE_SEPARATE_PROJECT (el destino no puede contener ni estar dentro de este repositorio)'); process.exit(2); }

const dirs = ['v10/lib', 'v10/scripts', 'v10/references', 'v10/playbooks', 'v10/templates', 'v10/rubric', 'v10/benchmark', 'v10/docs', 'v10/skill', 'v10/tests', 'v10/qa/scripts', 'v10/qa/tests'];
const files = ['v10/contract.json', 'v10/qa.config.json', 'v10/README.md', 'v10/qa/package.json', 'v10/qa/package-lock.json', 'v10/qa/playwright.config.mjs'];
const plan = files.filter((f) => existsSync(join(source, f))).map((f) => [join(source, f), f]);
const walk = (d) => readdirSync(join(source, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
for (const d of dirs) for (const f of walk(d)) plan.push([join(source, f), f.replace(/\\/g, '/')]);
const map = [['v10/templates/AGENTS.client.md', 'AGENTS.md'], ['v10/templates/CLAUDE.client.md', 'CLAUDE.md'], ['v10/skill/SKILL.md', '.agents/skills/lss-web-v10/SKILL.md'], ['v10/skill/SKILL.md', '.claude/skills/lss-web-v10/SKILL.md']];
for (const [s, d] of map) plan.push([join(source, s), d]);
const generated = [['v10/trust/allowed_signers', '# Vacío: el titular de ESTE proyecto añade aquí su clave humana (ver v10/docs/TRUST-MODEL.md).\n'], ['v10/trust/roles.json', JSON.stringify({ schema: 'lss-web-v10/roles/1', principals: {} }, null, 2) + '\n']];
const dests = [...plan.map((p) => p[1]), ...generated.map((g) => g[0])];
const conflicts = dests.filter((d) => existsSync(join(target, d)));
if (conflicts.length) { console.error('BOOTSTRAP BLOCKED: existen archivos:\n' + conflicts.join('\n')); process.exit(1); }
if (!apply) { console.log(`SIMULACIÓN: se instalarían ${dests.length} archivos en ${target}. Añade --apply para instalar.`); process.exit(0); }
for (const [s, d] of plan) { const to = join(target, d); mkdirSync(dirname(to), { recursive: true }); copyFileSync(s, to); }
for (const [d, c] of generated) { const to = join(target, d); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, c); }
console.log(`V10 INSTALADO: ${dests.length} archivos en ${target}. Sin instalación de paquetes, sin cambios de git, sin anclas de confianza.\nSiguientes pasos (humano): npm ci --prefix v10/qa · configurar v10/trust · añadir scripts v10:* al package.json · ignorar next-env.d.ts, *.tsbuildinfo, v10/qa/node_modules, v10/runs/*/qa.`);
