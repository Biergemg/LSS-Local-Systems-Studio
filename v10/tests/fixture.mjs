// LSS WEB V10 — fixture de pruebas: repositorio Git temporal REAL con el código de V10, claves SSH desechables de prueba
// (JAMÁS se usan fuera de tests) y un runner que ejecuta comandos reales baratos. Los ataques se montan sobre estos artefactos.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { canonical, canonicalHash, readJson } from '../lib/util.mjs';
import { deriveRun } from '../lib/derive.mjs';
import { chainHash } from '../lib/qa-verify.mjs';
import { pinsStatement } from '../lib/pins.mjs';

export const REAL = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sh = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true, ...o });

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const SYL = ['ba', 'ce', 'di', 'fo', 'gu', 'ha', 'je', 'ki', 'lo', 'mu', 'na', 'pe', 'qui', 'ro', 'su', 'ta', 've', 'wi', 'xo', 'yu', 'za', 'bra', 'cre', 'dri', 'flo', 'gra', 'pla', 'sto', 'tre', 'vla'];
/** Prosa pseudoaleatoria con vocabulario amplio: estructuralmente "legítima" (la máquina no puede juzgar semántica). */
export function prose(seed, words = 45) {
  const r = rng(seed); const out = []; const used = new Set();
  while (out.length < words) { let w = ''; const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) w += SYL[Math.floor(r() * SYL.length)]; if (used.has(w)) continue; used.add(w); out.push(w); }
  return out.map((w, i) => (i % 11 === 0 ? w[0].toUpperCase() + w.slice(1) : w) + (i % 11 === 10 ? '.' : '')).join(' ');
}
export const doc = (title, headings, seed, extra = {}) => `# ${title}\n\n` + headings.map((h, i) => `## ${h}\n\n${extra[h] ? extra[h] + '\n\n' : ''}${prose(seed + i * 17, 45)}\n`).join('\n');

const FX_CFG = { schema: 'lss-web-v10/qa-config/1', maxAgeHours: 72, checks: [
  { id: 'lint', kind: 'exit', requiredIn: ['hotfix', 'revision', 'new-build'], steps: [['node', '-e', "setTimeout(()=>console.log('lint clean'),150)"]], cwd: '.', timeoutMs: 60000, minDurationMs: 100 },
  { id: 'typecheck', kind: 'exit', requiredIn: ['hotfix', 'revision', 'new-build'], steps: [['node', '-e', "setTimeout(()=>console.log('types ok'),150)"]], cwd: '.', timeoutMs: 60000, minDurationMs: 100 },
  { id: 'build', kind: 'exit', requiredIn: ['hotfix', 'revision', 'new-build'], steps: [['node', '-e', "setTimeout(()=>console.log('Compiled successfully\\nGenerating static pages'),200)"]], cwd: '.', timeoutMs: 60000, minDurationMs: 100, mustMatch: ['Compiled successfully', 'Generating static pages'] },
] };

export function makeFixture({ anchors = true, builderAlsoOwner = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'v10fx-'));
  const g = (...args) => { const r = sh('git', args, { cwd: dir }); if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`); return r.stdout.trim(); };
  g('init', '-q', '-b', 'main'); g('config', 'user.email', 'fx@test.local'); g('config', 'user.name', 'fx'); g('config', 'core.autocrlf', 'false');
  for (const p of ['lib', 'scripts', 'rubric']) cpSync(join(REAL, 'v10', p), join(dir, 'v10', p), { recursive: true });
  cpSync(join(REAL, 'v10', 'contract.json'), join(dir, 'v10', 'contract.json'));
  cpSync(join(REAL, 'v10', 'skill'), join(dir, 'v10', 'skill'), { recursive: true });
  for (const q of ['tests', 'scripts']) cpSync(join(REAL, 'v10', 'qa', q), join(dir, 'v10', 'qa', q), { recursive: true });
  for (const q of ['playwright.config.mjs', 'package.json']) cpSync(join(REAL, 'v10', 'qa', q), join(dir, 'v10', 'qa', q));
  mkdirSync(join(dir, 'v10', 'trust'), { recursive: true }); mkdirSync(join(dir, 'app'), { recursive: true }); mkdirSync(join(dir, 'v10', 'qa'), { recursive: true });
  writeFileSync(join(dir, 'v10', 'qa.config.json'), JSON.stringify(FX_CFG, null, 2));
  writeFileSync(join(dir, 'package.json'), '{"name":"fx","version":"1.0.0"}\n'); writeFileSync(join(dir, 'package-lock.json'), '{"lockfileVersion":3}\n'); writeFileSync(join(dir, 'v10', 'qa', 'package-lock.json'), '{"lockfileVersion":3}\n');
  writeFileSync(join(dir, '.gitignore'), 'v10/runs/*/qa/\nv10/runs/*/run-record.json\n');
  writeFileSync(join(dir, 'app', 'page.tsx'), 'export default function Page(){return null}\n');
  // Claves SSH de prueba
  const keyDir = join(dir, '..', `${dir.split(/[\\/]/).pop()}-keys`); mkdirSync(keyDir, { recursive: true });
  const keys = {}; const principals = { 'owner-t': ['owner'], 'rev-a': ['reviewer'], 'rev-b': ['reviewer'], 'rev-c': ['reviewer'], 'builder-t': builderAlsoOwner ? ['builder', 'owner'] : ['builder'] };
  const lines = [];
  for (const name of [...Object.keys(principals), 'outsider']) {
    const priv = join(keyDir, name); const r = sh('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', name, '-f', priv]); if (r.status !== 0) throw new Error('ssh-keygen: ' + r.stderr);
    keys[name] = { priv, principal: name };
    if (name !== 'outsider') lines.push(`${name} namespaces="lss-web-v10" ${readFileSync(priv + '.pub', 'utf8').trim().split(' ').slice(0, 2).join(' ')}`);
  }
  if (anchors) { writeFileSync(join(dir, 'v10', 'trust', 'allowed_signers'), lines.join('\n') + '\n'); writeFileSync(join(dir, 'v10', 'trust', 'roles.json'), JSON.stringify({ schema: 'lss-web-v10/roles/1', principals: Object.fromEntries(Object.entries(principals).map(([k, v]) => [k, { roles: v }])) })); }
  else { writeFileSync(join(dir, 'v10', 'trust', 'allowed_signers'), '# vacío\n'); writeFileSync(join(dir, 'v10', 'trust', 'roles.json'), '{"schema":"lss-web-v10/roles/1","principals":{}}'); }
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  if (anchors) { // pins firmados (base) por el titular de prueba sobre el verificador, contrato, configuración y anclas
    const st = pinsStatement(dir, g('rev-parse', 'HEAD')); const sg = sh('ssh-keygen', ['-Y', 'sign', '-n', 'lss-web-v10', '-f', keys['owner-t'].priv], { input: canonical(st) }).stdout;
    writeFileSync(join(dir, 'v10', 'trust', 'pins.json'), JSON.stringify({ statement: st, signature: sg })); g('add', '-A'); g('commit', '-q', '-m', 'pins firmados');
  }
  g('switch', '-q', '-c', 'feat/x');
  writeFileSync(join(dir, 'app', 'page.tsx'), 'export default function Page(){return <main>hola</main>}\n'); g('add', '-A'); g('commit', '-q', '-m', 'cambio pequeño');

  const fx = { dir, keys, keyDir, g, contract: () => readJson(join(dir, 'v10', 'contract.json')), runDir: (id) => join(dir, 'v10', 'runs', id) };
  fx.commitAll = (msg) => { g('add', '-A', '--', '.', ':!v10/runs'); g('commit', '-q', '-m', msg); return g('rev-parse', 'HEAD'); };
  fx.newRun = ({ mode = 'hotfix', profile = 'premium-commercial', id = `run-test-${Math.random().toString(16).slice(2, 8)}`, builder = 'builder-t' } = {}) => {
    const commit = g('rev-parse', 'HEAD'); const base = g('merge-base', 'HEAD', 'main');
    mkdirSync(join(fx.runDir(id), 'approvals'), { recursive: true }); mkdirSync(join(fx.runDir(id), 'review'), { recursive: true });
    writeFileSync(join(fx.runDir(id), 'manifest.json'), JSON.stringify({ schema: 'lss-web-v10/run/2', runId: id, mode, profile, builderId: builder, commit, baseCommit: base }, null, 2));
    return id;
  };
  fx.write = (id, rel, content) => { const p = join(fx.runDir(id), rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, content); return p; };
  fx.read = (id, rel) => readFileSync(join(fx.runDir(id), rel), 'utf8');
  fx.manifest = (id) => readJson(join(fx.runDir(id), 'manifest.json'));
  fx.setManifest = (id, patch) => fx.write(id, 'manifest.json', JSON.stringify({ ...fx.manifest(id), ...patch }, null, 2));
  fx.hotfixDocs = (id, seed = 1) => {
    fx.write(id, 'brief.md', doc('Brief', ['Audiencia', 'Objetivo', 'Restricciones', 'Prueba disponible'], seed));
    fx.write(id, 'impact.md', doc('Impacto', ['Alcance', 'Riesgo', 'Plan de reversión'], seed + 100, { Riesgo: 'Riesgo: medio' }));
    const m = fx.manifest(id);
    fx.write(id, 'implementation.json', JSON.stringify({ commit: m.commit, baseCommit: m.baseCommit, summary: 'Cambio acotado en la página principal con alcance verificado en el diff real.' }));
  };
  fx.runQa = (id, mode = 'hotfix') => sh(process.execPath, [join(dir, 'v10', 'scripts', 'run-qa.mjs'), '--run', id, '--mode', mode, '--root', dir], { cwd: dir });
  fx.derive = (id, opts = {}) => deriveRun({ root: dir, runDir: fx.runDir(id), contract: fx.contract(), ...opts });
  fx.sign = (keyName, statement) => { const r = sh('ssh-keygen', ['-Y', 'sign', '-n', 'lss-web-v10', '-f', keys[keyName].priv], { input: canonical(statement) }); if (r.status !== 0) throw new Error('sign: ' + r.stderr); return r.stdout; };
  fx.statement = (id, res, scope, extra = {}) => { const m = fx.manifest(id); return { schema: 'lss-web-v10/approval/1', runId: id, mode: m.mode, profile: m.profile, scope, decision: 'approve', materialDigest: res.materialDigest, humanEvidenceDigest: res.humanEvidenceDigest, issuedAt: new Date().toISOString(), ...extra }; };
  fx.approve = (id, res, scope, file, key = 'owner-t', extra = {}) => { const st = fx.statement(id, res, scope, extra); fx.write(id, file, JSON.stringify({ statement: st, signature: fx.sign(key, st) })); };
  /** Reescribe el registro de QA recalculando cadena y digest final (atacante capaz de recalcular hashes). */
  fx.rewriteRecord = (id, mutate) => {
    const p = join(fx.runDir(id), 'run-record.json'); const rec = readJson(p); mutate(rec);
    let prev = '0'.repeat(64); for (const c of rec.checks) { c.prevHash = prev; c.recordHash = chainHash(c, prev); prev = c.recordHash; }
    const { checks, finalDigest, ...header } = rec; rec.finalDigest = canonicalHash({ header, hashes: checks.map((c) => c.recordHash) });
    writeFileSync(p, JSON.stringify(rec, null, 2));
  };
  fx.genKey = (name) => { const priv = join(keyDir, name); const r = sh('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', name, '-f', priv]); if (r.status !== 0) throw new Error(r.stderr); keys[name] = { priv, principal: name }; return `${name} namespaces="lss-web-v10" ${readFileSync(priv + '.pub', 'utf8').trim().split(' ').slice(0, 2).join(' ')}`; };
  fx.cleanup = () => { rmSync(dir, { recursive: true, force: true }); rmSync(keyDir, { recursive: true, force: true }); };
  return fx;
}

/** Flujo legítimo completo en modo hotfix. Devuelve el id; los llamadores pueden dañarlo después. */
export function legitHotfix(fx, { approve = true, exception = true } = {}) {
  const id = fx.newRun(); fx.hotfixDocs(id);
  const r = fx.runQa(id); if (r.status !== 0) throw new Error('runner: ' + r.stdout + r.stderr);
  if (approve) {
    let res = fx.derive(id);
    fx.approve(id, res, 'owner-acceptance', 'approvals/owner-acceptance.json');
    if (exception) fx.approve(id, res, 'exception:local-provenance', 'approvals/exception-local-provenance.json');
    fx.approve(id, res, 'publication', 'approvals/publication.json');
  }
  return id;
}
