#!/usr/bin/env node
// LSS WEB V10 — preflight de las 10 skills especializadas obligatorias (falla cerrado). Ver v10/lib/skills-preflight.mjs.
//   node v10/scripts/skills-preflight.mjs [--check] [--agent both|any|claude|codex]  (por defecto both) [--json]
//   node v10/scripts/skills-preflight.mjs --ensure [--agent …] (por defecto both) [--source-fixture <dir>]
// --check  (por defecto): exit 0 solo si las 10 existen, con SKILL.md real, nombre correcto y sha256 aprobado, sin colisión.
// --ensure: instala únicamente las que faltan Y tienen fuente aprobada (commit + sha256 por archivo, revisión de symlinks/extensiones/licencia).
//           Sin fuente aprobada o con la red caída → SKILL_SOURCE_REVIEW_REQUIRED (exit 3) con URLs candidatas para revisión humana.
//           Nunca ejecuta nada descargado, nunca sobrescribe, nunca repara copias alteradas, nunca actualiza solo.
// --home / V10_SKILLS_HOME: raíz de usuario alternativa (pruebas). --source-fixture: fuente local en lugar de GitHub (pruebas offline).
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSkills, ensureSkills, renderCheck, renderEnsure, fixtureProvider, defaultProvider, defaultHome } from '../lib/skills-preflight.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const root = resolve(val('--root', resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')));
const home = resolve(val('--home', defaultHome())); const agent = val('--agent', 'both');
if (!['any', 'both', 'claude', 'codex'].includes(agent)) { console.error('--agent debe ser any|both|claude|codex'); process.exit(2); }
if (has('--ensure') && has('--check')) { console.error('Usa --check o --ensure, no ambos.'); process.exit(2); }

if (has('--ensure')) {
  const fx = val('--source-fixture');
  const e = await ensureSkills({ root, home, agent, provider: fx ? fixtureProvider(fx) : defaultProvider() });
  if (has('--json')) console.log(JSON.stringify({ ok: e.ok, installed: e.installed, reviewRequired: e.reviewRequired, blocked: e.blocked, problems: e.check.problems }, null, 1));
  else { if (e.installed.length) console.log('Instaladas desde fuente aprobada:\n  ' + e.installed.join('\n  ')); console.log(renderCheck(e.check)); const r = renderEnsure(e); if (r) console.error(r); }
  console.log(e.ok ? 'SKILLS PREFLIGHT PASS (ensure)' : 'SKILLS PREFLIGHT BLOCKED (ensure)');
  process.exit(e.ok ? 0 : e.reviewRequired.length ? 3 : 1);
}
const c = checkSkills({ root, home, agent });
if (has('--json')) console.log(JSON.stringify({ ok: c.ok, skills: c.skills.map(({ skill, status, detail }) => ({ skill, status, detail })), problems: c.problems }, null, 1));
else console.log(renderCheck(c));
console.log(c.ok ? `SKILLS PREFLIGHT PASS (${c.skills.length} skills)` : 'SKILLS PREFLIGHT BLOCKED: ejecuta --ensure o revisa las fuentes (docs: v10/docs/SKILLS-ORDEN-ABASTECIMIENTO.md)');
process.exit(c.ok ? 0 : 1);
