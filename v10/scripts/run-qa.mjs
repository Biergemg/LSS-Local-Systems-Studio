#!/usr/bin/env node
// LSS WEB V10 — runner canónico de QA.
// Ejecuta SOLO los comandos definidos en v10/qa.config.json tal como existe en el commit HEAD (no en el árbol de trabajo),
// registra hechos (comando, tiempos, exit code, log crudo, hashes, estado del árbol) en una cadena de hashes y NO emite veredictos.
// El veredicto lo recalcula verify-run.mjs a partir de estos datos crudos.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { sha256, canonicalHash } from '../lib/util.mjs';
import { head, materialDigest, dirtyMaterial, blobText, blobDigest } from '../lib/git.mjs';
import { RUNNER_FILES, LOCK_FILES, chainHash } from '../lib/qa-verify.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const root = resolve(arg('--root', resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')));
const runId = arg('--run'); const mode = arg('--mode', 'revision'); const all = argv.includes('--all');
if (!/^[a-z0-9][a-z0-9-]{5,63}$/.test(runId || '')) { console.error('Uso: node v10/scripts/run-qa.mjs --run <id> [--mode hotfix|revision|new-build] [--all] [--root <repo>]'); process.exit(2); }

const scriptRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const commit = head(root);
const dirty = dirtyMaterial(root);
if (dirty.length) { console.error('RUNNER REHÚSA: WORKTREE_DIRTY ' + dirty.slice(0, 8).join(', ')); process.exit(3); }
const cfgText = blobText(root, commit, 'v10/qa.config.json');
if (cfgText === null) { console.error('RUNNER REHÚSA: v10/qa.config.json no existe en HEAD'); process.exit(3); }
const cfg = JSON.parse(cfgText);
const runDir = join(root, 'v10', 'runs', runId); const qaDir = join(runDir, 'qa');
if (existsSync(join(runDir, 'run-record.json'))) { console.error('RUNNER REHÚSA: ya existe run-record.json (no se sobrescribe evidencia)'); process.exit(3); }
mkdirSync(qaDir, { recursive: true });

const wanted = (c) => all || (c.requiredIn || []).includes(mode) || (c.provides || []).some((p) => (p.requiredIn || []).includes(mode));
const q = (a) => (/[\s"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);

function execStep(tpl, c, idx) {
  const out = qaDir;
  const av = tpl.map((a) => a.replaceAll('{{out}}', out));
  const env = { ...process.env };
  for (const [k, v] of Object.entries(c.env || {})) env[k] = String(v).replaceAll('{{out}}', out);
  let exe = av[0]; let args = av.slice(1); let shell = false;
  if (process.platform === 'win32' && (exe === 'npm' || exe === 'npx')) { exe += '.cmd'; shell = true; args = args.map(q); }
  const t0 = new Date(); const h0 = process.hrtime.bigint();
  const r = spawnSync(exe, args, { cwd: resolve(root, c.cwd || '.'), env, shell, windowsHide: true, maxBuffer: 512 * 1024 * 1024, timeout: c.timeoutMs || 900000 });
  const durationMs = Number((process.hrtime.bigint() - h0) / 1000000n); const t1 = new Date();
  const logName = `${c.id}.${idx}.log`;
  const body = Buffer.concat([Buffer.from(`$ ${av.join(' ')}\n`), r.stdout || Buffer.alloc(0), Buffer.from('\n--- stderr ---\n'), r.stderr || Buffer.alloc(0)]);
  writeFileSync(join(qaDir, logName), body);
  return { argvTemplate: tpl, argv: av, cwd: c.cwd || '.', startedAt: t0.toISOString(), endedAt: t1.toISOString(), durationMs, exitCode: r.status, signal: r.signal || null, timedOut: r.error?.code === 'ETIMEDOUT', stdoutFile: logName, stdoutSha256: sha256(body) };
}

const startedAt = new Date().toISOString();
const checks = []; let prev = '0'.repeat(64); let anyFail = false;
for (const c of cfg.checks.filter(wanted)) {
  const cStart = new Date().toISOString(); const steps = [];
  for (const [i, tpl] of c.steps.entries()) {
    const s = execStep(tpl, c, i); steps.push(s);
    console.log(`[${c.id}#${i}] exit=${s.exitCode} ${s.durationMs}ms`);
    if (s.exitCode !== 0) { anyFail = true; break; }
  }
  const artifacts = [];
  for (const a of c.artifactFiles || []) {
    const p = join(qaDir, a);
    if (existsSync(p)) { const b = readFileSync(p); artifacts.push({ path: a, sha256: sha256(b), bytes: b.length }); }
  }
  if (head(root) !== commit) { console.error('RUNNER ABORTA: HEAD cambió durante la ejecución'); process.exit(4); }
  const rec = { id: c.id, kind: c.kind, startedAt: cStart, endedAt: new Date().toISOString(), steps, artifacts, dirtyAfter: dirtyMaterial(root) };
  rec.prevHash = prev; rec.recordHash = chainHash(rec, prev); prev = rec.recordHash; checks.push(rec);
}
const gh = process.env.GITHUB_ACTIONS === 'true';
const header = {
  schema: 'lss-web-v10/run-record/1', runId, startedAt, endedAt: new Date().toISOString(), mode,
  executor: { class: gh ? 'ci-github' : 'local-unattested', hostSha256: sha256(os.hostname()), node: process.version, platform: process.platform, arch: process.arch, osRelease: os.release(),
    ci: gh ? { repository: process.env.GITHUB_REPOSITORY, runId: process.env.GITHUB_RUN_ID, runAttempt: process.env.GITHUB_RUN_ATTEMPT, sha: process.env.GITHUB_SHA, workflow: process.env.GITHUB_WORKFLOW_REF, eventHeadSha: (() => { try { return JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).pull_request?.head?.sha || null; } catch { return null; } })() } : null },
  commit, materialDigest: materialDigest(root, commit), configDigest: blobDigest(root, commit, 'v10/qa.config.json'), projectDigest: blobDigest(root, commit, 'v10/project.json'),
  // Digest del código que REALMENTE se está ejecutando (archivos en disco junto a este script), no de lo que haya en el commit examinado.
  runnerDigest: canonicalHash(Object.fromEntries(RUNNER_FILES.map((f) => [f, sha256(readFileSync(join(scriptRoot, f), 'utf8').replace(/\r\n/g, '\n'))]))),
  lockDigests: Object.fromEntries(LOCK_FILES.map((f) => [f, blobDigest(root, commit, f)])),
};
const record = { ...header, checks, finalDigest: canonicalHash({ header, hashes: checks.map((c) => c.recordHash) }) };
writeFileSync(join(runDir, 'run-record.json'), JSON.stringify(record, null, 2) + '\n');
console.log(`REGISTRO ESCRITO (hechos, no veredicto): ${join(runDir, 'run-record.json')}\nVeredicto: node v10/scripts/verify-run.mjs ${runId}`);
process.exit(anyFail ? 1 : 0);
