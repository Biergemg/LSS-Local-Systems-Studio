// LSS WEB V10 — qué archivos del núcleo se instalan en un proyecto nuevo, y cómo. Un solo lugar para new-client.mjs y bootstrap-project.mjs.
import { existsSync, mkdirSync, readdirSync, copyFileSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative, isAbsolute } from 'node:path';

const DIRS = ['v10/lib', 'v10/scripts', 'v10/references', 'v10/playbooks', 'v10/templates', 'v10/rubric', 'v10/benchmark', 'v10/docs', 'v10/skill', 'v10/skills', 'v10/tests', 'v10/qa/scripts', 'v10/qa/tests', 'v10/hooks'];
const FILES = ['v10/contract.json', 'v10/qa.config.json', 'v10/README.md', 'v10/OPERACION.md', 'v10/qa/package.json', 'v10/qa/package-lock.json', 'v10/qa/playwright.config.mjs'];
const WRAPPERS = [['v10/templates/AGENTS.client.md', 'AGENTS.md'], ['v10/templates/CLAUDE.client.md', 'CLAUDE.md'], ['v10/skill/SKILL.md', '.agents/skills/lss-web-v10/SKILL.md'], ['v10/skill/SKILL.md', '.claude/skills/lss-web-v10/SKILL.md']];
const walk = (base, d) => readdirSync(join(base, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(base, join(d, e.name)) : [join(d, e.name)]));
const inside = (a, b) => { const r = relative(a, b); return !r || (!r.startsWith('..') && !isAbsolute(r)); };

/** Plan de copia del núcleo desde `source` (repositorio canónico). Excluye claves de confianza, pins y expedientes: cada proyecto configura los suyos. */
export function corePlan(source) {
  const plan = FILES.filter((f) => existsSync(join(source, f))).map((f) => [join(source, f), f]);
  for (const d of DIRS) for (const f of walk(source, d)) plan.push([join(source, f), f.replace(/\\/g, '/')]);
  for (const [s, d] of WRAPPERS) plan.push([join(source, s), d]);
  return plan;
}
// 10.4.2: hooks de Claude Code (skill-gate y skill-reminder). .claude/settings.json no se sobrescribe: se FUSIONA,
// añadiendo solo las entradas de V10 que falten y conservando las del proyecto.
export const CLAUDE_SETTINGS = ['v10/templates/claude-settings.client.json', '.claude/settings.json'];
export function mergeClaudeSettings(templateText, existingText) {
  const tpl = JSON.parse(templateText); const cur = existingText == null ? {} : JSON.parse(existingText);
  cur.hooks = cur.hooks || {};
  for (const [ev, entries] of Object.entries(tpl.hooks || {})) {
    cur.hooks[ev] = Array.isArray(cur.hooks[ev]) ? cur.hooks[ev] : [];
    const have = JSON.stringify(cur.hooks[ev]);
    for (const e of entries) if (!e.hooks.every((h) => have.includes(JSON.stringify(h.command).slice(1, -1)))) cur.hooks[ev].push(e);
  }
  const out = JSON.stringify(cur, null, 2) + '\n';
  return existingText != null && out === existingText ? null : out;
}
export function applyClaudeSettings(source, target) {
  const to = join(target, CLAUDE_SETTINGS[1]); const prev = existsSync(to) ? readFileSync(to, 'utf8') : null;
  const next = mergeClaudeSettings(readFileSync(join(source, CLAUDE_SETTINGS[0]), 'utf8'), prev);
  if (next !== null) { mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, next); }
  return next !== null;
}
export const emptyAnchors = [['v10/trust/allowed_signers', '# Vacío: el titular registra su clave una vez (npm run v10:trust-init) y trust-apply.mjs la añade aquí.\n'], ['v10/trust/roles.json', JSON.stringify({ schema: 'lss-web-v10/roles/1', principals: {} }, null, 2) + '\n']];

export function targetMustBeSeparate(source, target) {
  if (inside(source, target) || inside(target, source)) throw new Error('TARGET_MUST_BE_SEPARATE_PROJECT (el destino no puede contener ni estar dentro del repositorio canónico)');
}

/** Copia el núcleo. Devuelve la lista de destinos. Falla (sin escribir) si algún destino ya existe. */
export function installCore({ source, target, apply, anchors = null }) {
  const plan = corePlan(source);
  const generated = anchors ? [['v10/trust/allowed_signers', anchors.allowedSigners], ['v10/trust/roles.json', anchors.roles]] : emptyAnchors;
  const dests = [...plan.map((p) => p[1]), ...generated.map((g) => g[0])];
  const conflicts = dests.filter((d) => existsSync(join(target, d)));
  if (conflicts.length) throw new Error('BOOTSTRAP BLOCKED: existen archivos:\n' + conflicts.slice(0, 20).join('\n'));
  if (!apply) return { dests, applied: false };
  for (const [s, d] of plan) { const to = join(target, d); mkdirSync(dirname(to), { recursive: true }); copyFileSync(s, to); }
  for (const [d, c] of generated) { const to = join(target, d); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, c); }
  applyClaudeSettings(source, target);
  return { dests, applied: true };
}

/** Copia el andamio de sitio (v10/templates/site) sustituyendo {{slug}}, {{name}} y {{locale}}. No sobrescribe nada existente. */
export const STACKS = { astro: 'site-astro', next: 'site' };
export function scaffoldSite({ source, target, vars, stack = 'astro' }) {
  if (!STACKS[stack]) throw new Error(`STACK_UNKNOWN: ${stack} (usa astro o next)`);
  const tplDir = join('v10', 'templates', STACKS[stack]);
  const tpl = join(source, tplDir); const made = [];
  for (const f of walk(source, tplDir)) {
    const rel = relative(tpl, join(source, f)).replace(/\\/g, '/');
    const dest = join(target, rel === '_gitignore' ? '.gitignore' : rel);
    if (existsSync(dest)) throw new Error('SCAFFOLD_CONFLICT: ya existe ' + rel);
    mkdirSync(dirname(dest), { recursive: true });
    let t = readFileSync(join(source, f));
    if (/\.(json|mjs|ts|tsx|css|md|astro)$|_gitignore$/.test(rel)) { let s = t.toString('utf8'); for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{{${k}}}`, v); t = Buffer.from(s); }
    writeFileSync(dest, t); made.push(rel);
  }
  return made;
}
export const isEmptyDir = (d) => !existsSync(d) || (statSync(d).isDirectory() && readdirSync(d).filter((x) => x !== '.git').length === 0);
