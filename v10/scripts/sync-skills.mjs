#!/usr/bin/env node
// LSS WEB V10 — una sola fuente canónica de la skill (v10/skill/SKILL.md) y verificación de todas sus copias.
// Uso: node v10/scripts/sync-skills.mjs [--check] [--apply] [--global]
//   --check   (por defecto) compara copias del repo; con --global también las de usuario y detecta skills en conflicto.
//   --apply   copia la fuente canónica a las copias del repo (y a las globales solo con --global).
import { readFileSync, existsSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2); const apply = argv.includes('--apply'); const glob = argv.includes('--global');
const norm = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const src = join(root, 'v10', 'skill', 'SKILL.md');
if (!existsSync(src)) { console.error('SYNC FAIL: falta v10/skill/SKILL.md'); process.exit(1); }
const canon = norm(src); const problems = [];
const version = JSON.parse(readFileSync(join(root, 'v10', 'contract.json'), 'utf8')).version;
if (!canon.includes(`sistema ${version}`)) problems.push(`VERSION_MISMATCH: la skill no declara "sistema ${version}"`);
if (!canon.startsWith('---\nname: lss-web-v10\n') || !canon.includes('\ndescription:')) problems.push('INVALID_SKILL_FRONTMATTER');
const h = homedir();
const targets = [join(root, '.agents/skills/lss-web-v10/SKILL.md'), join(root, '.claude/skills/lss-web-v10/SKILL.md')];
if (glob) targets.push(join(h, '.claude/skills/lss-web-v10/SKILL.md'), join(h, '.agents/skills/lss-web-v10/SKILL.md'));
for (const t of targets) {
  if (apply) { mkdirSync(dirname(t), { recursive: true }); copyFileSync(src, t); }
  if (!existsSync(t)) { problems.push(`MISSING_COPY: ${t}`); continue; }
  const ok = norm(t) === canon; console.log(`${ok ? 'OK  ' : 'DIFF'} ${sha(norm(t))} ${t}`); if (!ok) problems.push(`COPY_DIVERGED: ${t}`);
}
if (glob) { // skills de versiones anteriores descubribles por Claude Code o Codex
  const dirs = [join(h, '.claude/skills'), join(h, '.codex/skills'), join(h, '.agents/skills')];
  for (const d of dirs) if (existsSync(d)) for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && /prompt-maestro|v8-orchestrator/i.test(e.name)) problems.push(`CONFLICTING_SKILL_DISCOVERABLE: ${join(d, e.name)}`);
}
console.log(`canónica ${sha(canon)} (${src})`);
if (problems.length) { console.error('SYNC BLOCKED\n' + problems.join('\n')); process.exit(1); }
console.log(`SKILL SYNC OK (${targets.length} copias${glob ? ', incl. globales y sin skills en conflicto' : ''})`);
