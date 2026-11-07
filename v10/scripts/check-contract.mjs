// LSS WEB V10 — verificación del contrato y de la instalación. Incluye la guarda "sin controles decorativos":
// toda clave del contrato debe ser consumida por código ejecutable (lib/ o scripts/). Es una guarda por referencia
// (no prueba semántica): la semántica la prueban los tests adversariales.
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const required = [
  'AGENTS.md', 'CLAUDE.md', 'v10/README.md', 'v10/contract.json', 'v10/qa.config.json', 'v10/rubric/rubric.json',
  '.agents/skills/lss-web-v10/SKILL.md', '.claude/skills/lss-web-v10/SKILL.md',
  'v10/lib/util.mjs', 'v10/lib/git.mjs', 'v10/lib/validate.mjs', 'v10/lib/trust.mjs', 'v10/lib/pins.mjs', 'v10/lib/qa-eval.mjs', 'v10/lib/qa-verify.mjs', 'v10/lib/review.mjs', 'v10/lib/derive.mjs',
  'v10/scripts/run-qa.mjs', 'v10/scripts/verify-run.mjs', 'v10/scripts/init-run.mjs', 'v10/scripts/check-release.mjs', 'v10/scripts/check-contract.mjs', 'v10/scripts/bootstrap-project.mjs',
  'v10/trust/allowed_signers', 'v10/trust/roles.json', 'v10/docs/TRUST-MODEL.md', 'v10/tests/fixture.mjs', 'v10/tests/adversarial.mjs',
  'v10/skill/SKILL.md', 'v10/scripts/sync-skills.mjs', 'v10/docs/RISKS.md', 'v10/benchmark/atlas.json', 'v10/benchmark/PROTOCOL.md',
  'v10/references/research.md', 'v10/references/creative-direction.md', 'v10/references/motion-design.md', 'v10/references/cinematic-web.md', 'v10/references/frontend-engineering.md', 'v10/references/seo-technical.md', 'v10/references/conversion.md', 'v10/references/review-protocol.md', 'v10/references/benchmark.md',
  'v10/playbooks/premium-commercial.md', 'v10/playbooks/signature-studio.md', 'v10/playbooks/cinematic-flagship.md', 'v10/templates/AGENTS.client.md', 'v10/templates/CLAUDE.client.md',
];
const failures = [];
for (const rel of required) { const full = join(root, rel); if (!existsSync(full) || !statSync(full).isFile() || (statSync(full).size === 0 && !rel.endsWith('allowed_signers'))) failures.push('MISSING: ' + rel); }
for (const stale of ['v10/scripts/selftest.mjs', 'v10/scripts/run-tech-qa.mjs']) if (existsSync(join(root, stale))) failures.push('STALE_SCRIPT_WITH_OLD_SEMANTICS: ' + stale);
if (!failures.length) {
  const c = JSON.parse(readFileSync(join(root, 'v10/contract.json'), 'utf8'));
  if (c.schema !== 'lss-web-v10/2') failures.push('CONTRACT_SCHEMA');
  for (const [m, list] of Object.entries(c.modes)) for (const g of list) if (!c.gates[g]) failures.push(`UNDEFINED_GATE: ${m}/${g}`);
  for (const [g, d] of Object.entries(c.gates)) {
    if (!c.kinds[d.kind]) failures.push(`UNKNOWN_KIND: ${g}`);
    for (const r of d.requires || []) if (!c.gates[r]) failures.push(`UNDEFINED_DEPENDENCY: ${g}->${r}`);
    if (!c.stateOrder.includes(d.satisfiedAt)) failures.push(`BAD_SATISFIED_AT: ${g}`);
    if (['document', 'auto'].includes(d.kind) && d.satisfiedAt === 'APPROVED') failures.push(`KIND_CANNOT_REACH_APPROVED: ${g}`);
  }
  for (const m of c.modeOrder) if (!c.modes[m]) failures.push(`MODE_ORDER_UNKNOWN: ${m}`);
  for (const [p, d] of Object.entries(c.profiles)) for (const g of d.extraGates) if (!c.gates[g]) failures.push(`PROFILE_GATE_UNDEFINED: ${p}/${g}`);
  // Guarda: sin controles decorativos
  const code = ['v10/lib', 'v10/scripts'].flatMap((d) => readdirSync(join(root, d)).filter((f) => f.endsWith('.mjs')).map((f) => readFileSync(join(root, d, f), 'utf8'))).join('\n');
  const used = (k) => new RegExp(`\\b${k}\\b`).test(code);
  const keys = new Set(['kind', 'artifact', 'requires', 'satisfiedAt', 'stateOrder', 'states', 'modes', 'modeOrder', 'modeFloor', 'riskFloorByPath', 'riskEscalation', 'gates', 'profiles', 'trust']);
  const walk = (o) => { for (const [k, v] of Object.entries(o)) { keys.add(k); if (v && typeof v === 'object' && !Array.isArray(v)) walk(v); } };
  for (const g of Object.values(c.gates)) walk(g);
  for (const p of Object.values(c.profiles)) walk(p);
  for (const k of ['modeFloor', 'trust']) walk(c[k]);
  for (const k of keys) if (!used(k)) failures.push(`INERT_CONTRACT_KEY: ${k}`);
  const [a, b, canon] = ['.agents/skills/lss-web-v10/SKILL.md', '.claude/skills/lss-web-v10/SKILL.md', 'v10/skill/SKILL.md'].map((n) => readFileSync(join(root, n), 'utf8').replace(/\r\n/g, '\n'));
  if (a !== canon || b !== canon) failures.push('SKILL_MIRRORS_DIVERGED_FROM_CANONICAL');
  if (!canon.includes('sistema ' + c.version)) failures.push('SKILL_VERSION_MISMATCH');
  if (!a.startsWith('---\nname: lss-web-v10\n') || !a.includes('description:')) failures.push('INVALID_SKILL_FRONTMATTER');
  if (!readFileSync(join(root, 'AGENTS.md'), 'utf8').includes('LSS WEB V10')) failures.push('AGENT_CONTRACT_MISSING');
  const old = 'v' + (5 + 3);
  for (const p of ['docs/' + old, '.' + old, 'V' + (5 + 3) + '_DELIVERY_EVIDENCE.json']) if (existsSync(join(root, p))) failures.push('OBSOLETE_ACTIVE_PATH: ' + p);
  const forbidden = new RegExp('\\b' + old + '\\b', 'i');
  for (const rel of ['AGENTS.md', 'CLAUDE.md', 'v10/README.md', '.agents/skills/lss-web-v10/SKILL.md']) if (forbidden.test(readFileSync(join(root, rel), 'utf8'))) failures.push('OBSOLETE_ACTIVE_TEXT: ' + rel);
}
if (failures.length) { console.error('V10 CONTRACT BLOCKED\n' + failures.join('\n')); process.exit(1); }
console.log('V10 CONTRACT PASS: archivos, modos, dependencias, kinds, sin claves inertes, skills sincronizadas, sin rutas obsoletas');
