// LSS WEB V10 — verificación del contrato y de la instalación. Incluye la guarda "sin controles decorativos":
// toda clave del contrato debe ser consumida por código ejecutable (lib/ o scripts/). Es una guarda por referencia
// (no prueba semántica): la semántica la prueban los tests adversariales.
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateHiggsfieldPermission, HIGGSFIELD_QUESTION } from '../lib/higgsfield-policy.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const required = [
  'AGENTS.md', 'CLAUDE.md', 'v10/README.md', 'v10/contract.json', 'v10/qa.config.json', 'v10/rubric/rubric.json',
  '.agents/skills/lss-web-v10/SKILL.md', '.claude/skills/lss-web-v10/SKILL.md',
  'v10/lib/util.mjs', 'v10/lib/git.mjs', 'v10/lib/validate.mjs', 'v10/lib/trust.mjs', 'v10/lib/pins.mjs', 'v10/lib/qa-eval.mjs', 'v10/lib/qa-verify.mjs', 'v10/lib/review.mjs', 'v10/lib/derive.mjs',
  'v10/scripts/run-qa.mjs', 'v10/scripts/verify-run.mjs', 'v10/scripts/init-run.mjs', 'v10/scripts/check-release.mjs', 'v10/scripts/check-contract.mjs', 'v10/scripts/bootstrap-project.mjs',
  'v10/lib/owner.mjs', 'v10/lib/install.mjs', 'v10/scripts/new-client.mjs', 'v10/scripts/status.mjs', 'v10/scripts/sign.mjs', 'v10/scripts/trust-init.mjs', 'v10/scripts/trust-apply.mjs', 'v10/scripts/preview.mjs', 'v10/scripts/capture.mjs',
  'v10/qa/scripts/serve.mjs', 'v10/qa/scripts/discover-routes.mjs', 'v10/qa/scripts/lib/site.mjs', 'v10/qa/scripts/lib/server.mjs', 'v10/qa/tests/lib.mjs', 'v10/qa/tests/site.spec.mjs', 'v10/qa/tests/features/lss-consent.spec.mjs',
  'v10/references/copywriting.md', 'v10/references/critique.md', 'v10/templates/site/package.json', 'v10/templates/site/v10/project.json', 'v10/docs/AUDIT-V8-V10.md',
  'v10/trust/allowed_signers', 'v10/trust/roles.json', 'v10/docs/TRUST-MODEL.md', 'v10/tests/fixture.mjs', 'v10/tests/adversarial.mjs',
  'v10/skill/SKILL.md', 'v10/scripts/sync-skills.mjs', 'v10/docs/RISKS.md', 'v10/benchmark/atlas.json', 'v10/benchmark/PROTOCOL.md',
  'v10/references/research.md', 'v10/references/creative-direction.md', 'v10/references/motion-design.md', 'v10/references/cinematic-web.md', 'v10/references/frontend-engineering.md', 'v10/references/seo-technical.md', 'v10/references/conversion.md', 'v10/references/review-protocol.md', 'v10/references/benchmark.md',
  'v10/playbooks/premium-commercial.md', 'v10/playbooks/signature-studio.md', 'v10/playbooks/cinematic-flagship.md', 'v10/templates/AGENTS.client.md', 'v10/templates/CLAUDE.client.md',
  'v10/lib/higgsfield-policy.mjs', 'v10/scripts/higgsfield-gate.mjs', 'v10/tests/higgsfield-gate.mjs', 'v10/tests/agent-skill-codex.mjs', 'v10/references/higgsfield-opt-in.md',
  'v10/lib/skills-preflight.mjs', 'v10/scripts/skills-preflight.mjs', 'v10/skills/approved-sources.json', 'v10/skills/skills.lock.json', 'v10/tests/skills-preflight.mjs', 'v10/docs/SKILLS-ORDEN-ABASTECIMIENTO.md',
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
  // Coherencia entre contrato, dependencias y capas (los errores de arquitectura que antes solo aparecían al usar V10 en un cliente real)
  const STAGES = ['explore', 'build', 'validate', 'publish'];
  for (const [g, d] of Object.entries(c.gates)) {
    if (!STAGES.includes(d.stage)) failures.push(`GATE_WITHOUT_VALID_STAGE: ${g}`);
    if (d.proceedAt && (!c.stateOrder.includes(d.proceedAt) || c.stateOrder.indexOf(d.proceedAt) > c.stateOrder.indexOf(d.satisfiedAt))) failures.push(`BAD_PROCEED_AT: ${g}`);
    if (d.proceedAt && d.kind !== 'creative' && !(d.kind === 'auto' && d.requiresExecutedTests && d.proceedAt === 'EVIDENCE_READY')) failures.push(`PROCEED_AT_ONLY_FOR_CREATIVE_OR_QA: ${g}`);
    if (d.kind === 'creative' && d.satisfiedAt === 'APPROVED' && !d.proceedAt && d.stage !== 'validate') failures.push(`CREATIVE_GATE_WOULD_BLOCK_PROTOTYPE_ON_SIGNATURE: ${g}`);
  }
  for (const st of c.layers?.prototype || []) if (!STAGES.includes(st)) failures.push(`LAYER_UNKNOWN_STAGE: ${st}`);
  for (const [m, list] of Object.entries(c.modes)) for (const g of list) for (const r of c.gates[g].requires || []) {
    if (!list.includes(r) && c.gates[r].stage !== 'explore') failures.push(`DEPENDENCY_OUTSIDE_MODE: ${m}/${g} requiere ${r}, que no está en el modo`);
  }
  const visiting = new Set(), done = new Set();
  const dfs = (g) => { if (done.has(g)) return; if (visiting.has(g)) { failures.push(`DEPENDENCY_CYCLE: ${g}`); return; } visiting.add(g); for (const r of c.gates[g].requires || []) if (c.gates[r]) dfs(r); visiting.delete(g); done.add(g); };
  for (const g of Object.keys(c.gates)) dfs(g);
  // Cada gate del flujo completo y cada capa debe estar explicado en la skill canónica y en las instrucciones de cliente (si no, la skill contradice al contrato)
  const skillText = readFileSync(join(root, 'v10/skill/SKILL.md'), 'utf8'); const clientText = readFileSync(join(root, 'v10/templates/AGENTS.client.md'), 'utf8');
  for (const g of c.modes['new-build']) if (!skillText.includes('`' + g + '`')) failures.push(`SKILL_OMITS_GATE: ${g}`);
  for (const w of ['prototype', 'technical', 'artistic', 'owner', 'publication', 'new-client.mjs', 'status.mjs', 'capture.mjs', 'sign.mjs', 'trust-init.mjs', 'preview.mjs']) if (!skillText.includes(w)) failures.push(`SKILL_OMITS: ${w}`);
  for (const w of ['new-client.mjs', 'status.mjs', 'prototype']) if (!clientText.includes(w)) failures.push(`CLIENT_TEMPLATE_OMITS: ${w}`);
  // El QA protegido es GENÉRICO: ninguna ruta ni texto de un cliente concreto, y las rutas auditadas salen del sitio construido
  const qaCfg = JSON.parse(readFileSync(join(root, 'v10/qa.config.json'), 'utf8'));
  for (const ck of qaCfg.checks) {
    for (const [k, v] of Object.entries({ axe: ck.axe, lighthouse: ck.lighthouse })) if (v && !['@routes', '@lighthouse'].includes(v.urls)) failures.push(`QA_CONFIG_FIXED_ROUTES: ${ck.id}.${k}.urls debe ser @routes/@lighthouse`);
    for (const mm of ck.requiredIn || []) if (!c.modes[mm]) failures.push(`QA_CONFIG_UNKNOWN_MODE: ${ck.id}/${mm}`);
  }
  if (!qaCfg.checks.some((x) => x.id === 'routes')) failures.push('QA_CONFIG_WITHOUT_ROUTES_CHECK');
  const CLIENT_SPECIFIC = /presencia-digital|\/terminos|lsslocalsystemsstudio|lss-tracking-consent/;
  const qaFiles = ['v10/qa.config.json', ...['v10/qa/scripts', 'v10/qa/scripts/lib', 'v10/qa/tests'].flatMap((d) => readdirSync(join(root, d)).filter((f) => f.endsWith('.mjs')).map((f) => d + '/' + f)), 'v10/qa/playwright.config.mjs'];
  for (const f of qaFiles) if (CLIENT_SPECIFIC.test(readFileSync(join(root, f), 'utf8'))) failures.push(`QA_CLIENT_SPECIFIC_CONTENT: ${f}`);
  for (const [p, d] of Object.entries(c.profiles)) for (const g of d.extraGates) if (!c.gates[g]) failures.push(`PROFILE_GATE_UNDEFINED: ${p}/${g}`);
  // Guarda: sin controles decorativos
  const code = ['v10/lib', 'v10/scripts'].flatMap((d) => readdirSync(join(root, d)).filter((f) => f.endsWith('.mjs')).map((f) => readFileSync(join(root, d, f), 'utf8'))).join('\n');
  const used = (k) => new RegExp(`\\b${k}\\b`).test(code);
  const keys = new Set(['layers', 'kind', 'artifact', 'requires', 'satisfiedAt', 'stateOrder', 'states', 'modes', 'modeOrder', 'modeFloor', 'riskFloorByPath', 'riskEscalation', 'gates', 'profiles', 'trust']);
  const walk = (o) => { for (const [k, v] of Object.entries(o)) { keys.add(k); if (v && typeof v === 'object' && !Array.isArray(v)) walk(v); } };
  for (const g of Object.values(c.gates)) walk(g);
  for (const p of Object.values(c.profiles)) walk(p);
  for (const k of ['modeFloor', 'trust']) walk(c[k]);
  for (const k of keys) if (!used(k)) failures.push(`INERT_CONTRACT_KEY: ${k}`);
  const [a, b, canon] = ['.agents/skills/lss-web-v10/SKILL.md', '.claude/skills/lss-web-v10/SKILL.md', 'v10/skill/SKILL.md'].map((n) => readFileSync(join(root, n), 'utf8').replace(/\r\n/g, '\n'));
  if (a !== canon || b !== canon) failures.push('SKILL_MIRRORS_DIVERGED_FROM_CANONICAL');
  if (!canon.includes('sistema ' + c.version)) failures.push('SKILL_VERSION_MISMATCH');
  // Contrato Agent Skills (una orquestadora) y política de proveedor opt-in real, no meramente decorativa.
  for (const [tag, content] of [['core', canon], ['client', clientText], ['repo', readFileSync(join(root, 'AGENTS.md'), 'utf8')]]) {
    if (!content.includes('Agent Skill')) failures.push(`AGENT_SKILLS_RULE_MISSING: ${tag}`);
    if (!content.includes('Higgsfield')) failures.push(`HIGGSFIELD_OPT_IN_RULE_MISSING: ${tag}`);
    if (!content.includes(HIGGSFIELD_QUESTION)) failures.push(`HIGGSFIELD_REQUIRED_QUESTION_DIVERGED: ${tag}`);
  }
  // Preflight de skills: las 10 obligatorias del contrato = las de approved-sources; el lock las contiene; y el preflight corre ANTES de crear carpetas/expedientes.
  { const ap = JSON.parse(readFileSync(join(root, 'v10/skills/approved-sources.json'), 'utf8')); const lk = JSON.parse(readFileSync(join(root, 'v10/skills/skills.lock.json'), 'utf8'));
    const need = new Set(Object.values(c.gates).flatMap((g) => (g.skillRuns || []).map((s) => s.skill))); const have = new Set(ap.requiredSkills);
    for (const s of need) if (!have.has(s)) failures.push('PREFLIGHT_OMITS_CONTRACT_SKILL: ' + s);
    for (const s of have) if (!need.has(s)) failures.push('PREFLIGHT_REQUIRES_SKILL_NOT_IN_CONTRACT: ' + s);
    { const o = (c.gates.concepts.skillRuns || []).map((s) => s.skill); if (o.indexOf('frontend-design') !== 0 || o.indexOf('ui-ux-pro-max') !== 1) failures.push('CONCEPTS_SKILL_ORDER: frontend-design debe preceder a ui-ux-pro-max en concepts.skillRuns (actual: ' + o.join(',') + ')'); }
    { const o = (c.gates.research.skillRuns || []).map((s) => s.skill); if (o.join() !== 'customer-research,site-architecture') failures.push('RESEARCH_SKILL_ORDER: customer-research antes de site-architecture'); }
    for (const g of Object.values(c.gates)) for (const s of g.skillRuns || []) if (s.required !== true) failures.push('SKILL_RUN_NOT_REQUIRED: ' + s.skill);
    // 10.4.2: cada skill declara las secciones de su formato de salida, con regex válida.
    for (const g of Object.values(c.gates)) for (const s of g.skillRuns || []) {
      if (!Array.isArray(s.outputMarkers) || !s.outputMarkers.length) { failures.push('SKILL_OUTPUT_MARKERS_MISSING: ' + s.skill); continue; }
      for (const m of s.outputMarkers) { try { if (!m.label || !m.re) throw 0; new RegExp(m.re, 'im'); } catch { failures.push('SKILL_OUTPUT_MARKER_INVALID: ' + s.skill + ':' + (m && m.label)); } }
    }
    for (const s of have) for (const h of ap.skills[s]?.acceptedSkillSha256 || []) if (!(lk.skills[s] || []).includes(h)) failures.push('LOCK_MISSING_APPROVED_HASH: ' + s);
    for (const s of have) if (ap.skills[s]?.source && !/^[0-9a-f]{40}$/.test(ap.skills[s].source.commit || '')) failures.push('APPROVED_SOURCE_NOT_PINNED: ' + s);
    for (const [rel, before] of [['v10/scripts/new-client.mjs', 'mkdirSync(target'], ['v10/scripts/init-run.mjs', 'mkdirSync(join(dir']]) {
      const src = readFileSync(join(root, rel), 'utf8'); const a1 = src.indexOf('await requireSkills('); const b1 = src.indexOf(before);
      if (a1 < 0 || b1 < 0 || a1 > b1) failures.push('SKILLS_PREFLIGHT_NOT_BEFORE_SIDE_EFFECTS: ' + rel);
    }
    if (!canon.includes('skills-preflight.mjs') || !clientText.includes('skills-preflight.mjs')) failures.push('SKILLS_PREFLIGHT_NOT_REFERENCED_IN_SKILL_OR_CLIENT');
  }
  if (!canon.includes('higgsfield-gate.mjs') || !clientText.includes('higgsfield-gate.mjs')) failures.push('HIGGSFIELD_GATE_NOT_REFERENCED');
  if (!HIGGSFIELD_QUESTION.includes('¿Quieres que use Higgsfield')) failures.push('HIGGSFIELD_REQUIRED_QUESTION_MISSING');
  if (evaluateHiggsfieldPermission({taskId:'probe', estimatedUsd: 0}).authorized) failures.push('HIGGSFIELD_DEFAULT_ALLOW_FORBIDDEN');
  if (evaluateHiggsfieldPermission({taskId:'probe', decision:{choice:'continue_gold_standard',taskId:'probe'},estimatedUsd:0}).authorized) failures.push('HIGGSFIELD_FALLBACK_MUST_NOT_AUTHORIZE');
  if (!a.startsWith('---\nname: lss-web-v10\n') || !a.includes('description:')) failures.push('INVALID_SKILL_FRONTMATTER');
  if (!readFileSync(join(root, 'AGENTS.md'), 'utf8').includes('LSS WEB V10')) failures.push('AGENT_CONTRACT_MISSING');
  // Coherencia documental: la versión del contrato es la ÚNICA; README y skill la repiten; los playbooks no contradicen el contrato.
  const readmeHead = readFileSync(join(root, 'v10/README.md'), 'utf8').split('\n')[0];
  if (!readmeHead.includes(`(${c.version}`)) failures.push(`README_VERSION_MISMATCH: «${readmeHead.slice(0, 70)}» no declara ${c.version}`);
  const staleVersion = new RegExp('\\b10\\.[0-9]+\\.[0-9]+\\b', 'g');
  for (const rel of ['v10/README.md', 'v10/skill/SKILL.md', 'v10/templates/AGENTS.client.md', 'v10/templates/CLAUDE.client.md']) {
    const stale = (readFileSync(join(root, rel), 'utf8').match(staleVersion) || []).filter((v) => v !== c.version);
    if (stale.length) failures.push(`STALE_VERSION_TEXT: ${rel} menciona ${[...new Set(stale)].join(', ')} (la versión vigente es ${c.version})`);
  }
  const playbookForbidden = [[/firma[^.\n]{0,60}antes de construir/i, 'exige firma antes de construir'], [/exigen firma humana antes/i, 'exige firma antes de construir'], [/Tres territorios/i, 'exige tres territorios (el contrato exige dos)'], [/Preferir continuidad Next/i, 'impone Next.js sin criterio de pila']];
  for (const pb of ['premium-commercial', 'signature-studio', 'cinematic-flagship']) {
    const text = readFileSync(join(root, `v10/playbooks/${pb}.md`), 'utf8');
    for (const [re, why] of playbookForbidden) if (re.test(text)) failures.push(`PLAYBOOK_CONTRADICTS_CONTRACT: ${pb} ${why}`);
    for (const m of text.matchAll(/`([a-z][a-z-]+)`/g)) if (/^(art-direction|motion-recipes|copywriting|conversion|research|creative-direction|motion-design|frontend-engineering|seo-technical|cinematic-web|review-protocol|critique|benchmark|architecture)$/.test(m[1]) && !existsSync(join(root, `v10/references/${m[1]}.md`))) failures.push(`PLAYBOOK_MODULE_MISSING: ${pb} cita «${m[1]}» y no existe v10/references/${m[1]}.md`);
  }
  const old = 'v' + (5 + 3);
  for (const p of ['docs/' + old, '.' + old, 'V' + (5 + 3) + '_DELIVERY_EVIDENCE.json']) if (existsSync(join(root, p))) failures.push('OBSOLETE_ACTIVE_PATH: ' + p);
  const forbidden = new RegExp('\\b' + old + '\\b', 'i');
  for (const rel of ['AGENTS.md', 'CLAUDE.md', 'v10/README.md', '.agents/skills/lss-web-v10/SKILL.md']) if (forbidden.test(readFileSync(join(root, rel), 'utf8'))) failures.push('OBSOLETE_ACTIVE_TEXT: ' + rel);
}
if (failures.length) { console.error('V10 CONTRACT BLOCKED\n' + failures.join('\n')); process.exit(1); }
console.log('V10 CONTRACT PASS: archivos, modos, dependencias, kinds, sin claves inertes, skills sincronizadas, sin rutas obsoletas');
