// LSS WEB V10 — verificación de un registro de ejecución de QA (procedencia + consistencia + recálculo de veredictos).
// Distingue tres cosas: integridad (hashes), procedencia (comandos del commit ejecutados sobre ese árbol, encadenados,
// con tiempos coherentes) y autenticidad (quién ejecutó: solo certificable si lo ejecutó CI atestado; ver trust.mjs).
import { readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { canonical, canonicalHash, sha256, isoOk, isFiniteNumber, Findings, safeJoin, run } from './util.mjs';
import { head, resolveCommit, isAncestor, commitTimeMs, materialDigest, dirtyMaterial, blobText, blobDigest } from './git.mjs';
import { readArtifact, evalExit, evalPlaywright, evalAxe, evalLighthouse } from './qa-eval.mjs';

export const RUNNER_FILES = ['v10/scripts/run-qa.mjs', 'v10/lib/util.mjs', 'v10/lib/git.mjs', 'v10/lib/qa-eval.mjs'];
export const LOCK_FILES = ['package-lock.json', 'v10/qa/package-lock.json'];

export function chainHash(check, prevHash) {
  const { recordHash, ...rest } = check;
  return sha256(canonical({ ...rest, prevHash }) + prevHash);
}

export function requiredIds(cfg, mode) {
  const ids = [];
  for (const c of cfg.checks) {
    if ((c.requiredIn || []).includes(mode)) ids.push(c.id);
    for (const p of c.provides || []) if ((p.requiredIn || []).includes(mode)) ids.push(p.id);
  }
  return ids;
}

/** Consistencia de routes.json con el proyecto: raíz presente, rutas exigidas existentes, Lighthouse dentro del conjunto y con cobertura mínima. */
export function checkRoutes(doc, project, F) {
  const routes = doc.routes, lh = doc.lighthouse;
  if (doc.schema !== 'lss-web-v10/routes/1' || !Array.isArray(routes) || !Array.isArray(lh)) { F.err('ROUTES_JSON_INVALID', 'forma'); return; }
  if (!routes.every((r) => typeof r === 'string' && r.startsWith('/')) || new Set(routes).size !== routes.length) F.err('ROUTES_INVALID', 'rutas no válidas o repetidas');
  if (!routes.includes('/')) F.err('ROUTES_ROOT_MISSING');
  if (routes.length > 40) F.err('ROUTES_TOO_MANY', String(routes.length));
  for (const req of project.routes?.require || ['/']) if (!routes.includes(req)) F.err('ROUTES_REQUIRED_MISSING', req);
  if (!lh.includes('/') || lh.some((u) => !routes.includes(u))) F.err('ROUTES_LIGHTHOUSE_INVALID');
  if (routes.length > 1 && lh.length < 2) F.err('ROUTES_LIGHTHOUSE_COVERAGE_LOW', `${lh.length} de ${routes.length}`);
}

const templateRe = (t) => new RegExp('^' + t.split(/(\{\{out\}\})/).map((s) => (s === '{{out}}' ? '.+' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$');

/** @returns {{F: Findings, perCheck: Record<string,string[]>, metrics: object, provenance: string, record: object|null}} */
export function verifyQa({ root, runDir, manifest, mode, now = Date.now(), allowDirty = false, requireCi = false, pinnedFiles = null }) {
  const F = new Findings(); const perCheck = {}; let metrics = {}; let provenance = 'NONE'; const manualPending = [];
  const recPath = join(runDir, 'run-record.json');
  if (!existsSync(recPath)) { F.err('QA_RECORD_MISSING'); return { F, perCheck, metrics, provenance, record: null }; }
  let rec; try { rec = JSON.parse(readFileSync(recPath, 'utf8')); } catch { F.err('QA_RECORD_INVALID_JSON'); return { F, perCheck, metrics, provenance, record: null }; }
  if (rec.schema !== 'lss-web-v10/run-record/1') F.err('QA_RECORD_SCHEMA');
  if (rec.runId !== manifest.runId) F.err('QA_RUNID_MISMATCH');
  if (!/^[a-f0-9]{40}$/.test(rec.commit || '') || rec.commit !== manifest.commit) F.err('QA_COMMIT_MISMATCH');
  if (!resolveCommit(root, rec.commit || 'x')) { F.err('QA_COMMIT_UNKNOWN'); return { F, perCheck, metrics, provenance, record: rec }; }
  const headC = head(root);
  if (rec.commit !== headC && !isAncestor(root, rec.commit, headC)) F.err('QA_COMMIT_NOT_ANCESTOR_OF_HEAD');
  const mdHead = materialDigest(root, headC).digest;
  const mdRec = materialDigest(root, rec.commit).digest;
  if (rec.materialDigest?.digest !== mdRec) F.err('QA_MATERIAL_DIGEST_FORGED');
  if (mdRec !== mdHead) F.err('QA_STALE_AFTER_CODE_CHANGE', 'el código material cambió después del QA');
  if (!allowDirty && dirtyMaterial(root).length) F.err('WORKTREE_DIRTY', dirtyMaterial(root).slice(0, 5).join(','));
  // Config, runner y locks tal como existen en el commit examinado
  const cfgText = blobText(root, rec.commit, 'v10/qa.config.json');
  if (cfgText === null) { F.err('QA_CONFIG_MISSING_AT_COMMIT'); return { F, perCheck, metrics, provenance, record: rec }; }
  if (rec.configDigest !== blobDigest(root, rec.commit, 'v10/qa.config.json')) F.err('QA_CONFIG_DIGEST_MISMATCH');
  // El runner que produjo el registro debe ser el que el titular firmó en pins.json (si hay pins firmados) o, como mínimo, el del commit.
  const runnerExpected = Object.fromEntries(RUNNER_FILES.map((f) => [f, pinnedFiles ? pinnedFiles[f] : blobDigest(root, rec.commit, f)]));
  if (canonicalHash(runnerExpected) !== rec.runnerDigest) F.err(pinnedFiles ? 'QA_RUNNER_NOT_PINNED' : 'QA_RUNNER_DIGEST_MISMATCH');
  for (const f of LOCK_FILES) if ((rec.lockDigests || {})[f] !== blobDigest(root, rec.commit, f)) F.err('QA_LOCK_DIGEST_MISMATCH', f);
  const cfg = JSON.parse(cfgText);
  // Configuración propia del proyecto (rutas exigidas, rasgos): no está fijada por pins, pero su digest queda atado al registro.
  const usesRoutes = cfg.checks.some((c) => c.id === 'routes');
  if (usesRoutes && rec.projectDigest !== blobDigest(root, rec.commit, 'v10/project.json')) F.err('QA_PROJECT_DIGEST_MISMATCH', 'v10/project.json cambió o no existe en el commit examinado');
  // Tiempos
  if (![rec.startedAt, rec.endedAt].every(isoOk)) F.err('QA_TIMESTAMP_INVALID');
  else {
    const s = Date.parse(rec.startedAt), e = Date.parse(rec.endedAt);
    if (e < s) F.err('QA_TIME_REVERSED');
    if (e > now + 60_000) F.err('QA_TIME_IN_FUTURE');
    if (s < commitTimeMs(root, rec.commit) - 300_000) F.err('QA_BEFORE_COMMIT_EXISTED');
    if (now - e > (cfg.maxAgeHours || 72) * 3600_000) F.err('QA_TOO_OLD', `>${cfg.maxAgeHours || 72}h`);
  }
  // Procedencia / autenticidad de la ejecución
  const ex = rec.executor || {};
  if (ex.class === 'ci-github') {
    const ci = ex.ci || {};
    if (!ci.repository || !ci.runId || (ci.sha !== rec.commit && ci.eventHeadSha !== rec.commit)) F.err('QA_CI_CLAIM_INCONSISTENT');
    provenance = 'CI_CLAIMED_ATTESTATION_NOT_VERIFIED';
    // La única prueba de que corrió en CI es una atestación Sigstore/GitHub verificable offline con el bundle; las variables de entorno son declarativas.
    const bundle = join(runDir, 'ci-attestation.jsonl');
    if (existsSync(bundle) && ci.repository) {
      const r = run('gh', ['attestation', 'verify', recPath, '--bundle', bundle, '--repo', ci.repository, '--signer-workflow', `${ci.repository}/.github/workflows/ci.yml`, '--deny-self-hosted-runners', '--format', 'json']);
      if (r.status === 0) provenance = 'CI_ATTESTED'; else F.err('QA_CI_ATTESTATION_INVALID', (r.stderr || r.error?.message || '').trim().slice(0, 160));
    }
  } else if (ex.class === 'local-unattested') provenance = 'LOCAL_UNATTESTED';
  else { F.err('QA_EXECUTOR_CLASS_UNKNOWN'); }
  if (requireCi && provenance !== 'CI_ATTESTED') F.err('QA_CI_ATTESTATION_REQUIRED', provenance);
  // Cadena de hashes
  const qaDir = join(runDir, 'qa'); let prev = '0'.repeat(64); let lastEnd = rec.startedAt ? Date.parse(rec.startedAt) : 0;
  const byId = {};
  for (const c of rec.checks || []) {
    if (c.prevHash !== prev || c.recordHash !== chainHash(c, prev)) F.err('QA_CHAIN_BROKEN', c.id);
    prev = c.recordHash; byId[c.id] = c;
  }
  const { checks, finalDigest, ...header } = rec;
  if (finalDigest !== canonicalHash({ header, hashes: (checks || []).map((c) => c.recordHash) })) F.err('QA_FINAL_DIGEST_MISMATCH');
  // Rutas descubiertas en el sitio CONSTRUIDO: lo que se audita es lo que existe, y no puede recortarse ni sustituirse por otra lista.
  let routesDoc = null;
  if (usesRoutes && byId.routes) {
    const RF = new Findings(); const rb = readArtifact(qaDir, byId.routes, 'routes.json', RF, 'routes');
    for (const e of RF.errors) F.err('ROUTES_ARTIFACT', e);
    if (rb) { try { routesDoc = JSON.parse(rb.toString('utf8')); } catch { F.err('ROUTES_JSON_INVALID'); } }
    if (routesDoc) checkRoutes(routesDoc, JSON.parse(blobText(root, rec.commit, 'v10/project.json') || '{}'), F);
  }
  const resolveUrls = (u) => (u === '@routes' ? routesDoc?.routes : u === '@lighthouse' ? routesDoc?.lighthouse : u);
  // Verificación por check
  const need = requiredIds(cfg, mode);
  const cfgById = Object.fromEntries(cfg.checks.map((c) => [c.id, c]));
  for (const c of cfg.checks) {
    const rc = byId[c.id]; const CF = new Findings();
    const isNeeded = (c.requiredIn || []).includes(mode) || (c.provides || []).some((p) => need.includes(p.id));
    if (!rc) { if (isNeeded) CF.err('CHECK_NOT_EXECUTED', c.id); perCheck[c.id] = CF.errors; continue; }
    if (rc.steps?.length !== c.steps.length) CF.err('STEPS_MISMATCH', c.id);
    c.steps.forEach((tpl, i) => {
      const st = rc.steps?.[i]; if (!st) return;
      if (JSON.stringify(st.argvTemplate) !== JSON.stringify(tpl)) CF.err('COMMAND_NOT_IN_CONFIG', `${c.id}: ${JSON.stringify(st.argvTemplate)}`);
      else if (st.argv.length !== tpl.length || !st.argv.every((a, k) => templateRe(tpl[k]).test(a))) CF.err('ARGV_MISMATCH', c.id);
      if (!isoOk(st.startedAt) || !isoOk(st.endedAt)) CF.err('STEP_TIMESTAMP_INVALID', c.id);
      else {
        const s = Date.parse(st.startedAt), e = Date.parse(st.endedAt);
        if (s < lastEnd - 50) CF.err('STEP_OVERLAP_OR_BACKDATED', c.id);
        if (Math.abs(e - s - st.durationMs) > 250 || e < s) CF.err('STEP_DURATION_INCONSISTENT', c.id);
        lastEnd = e;
      }
    });
    if (rc.dirtyAfter?.length) CF.err('CHECK_MUTATED_TREE', rc.dirtyAfter.slice(0, 3).join(','));
    if (c.kind === 'exit' || c.kind === 'playwright' || c.kind === 'axe' || c.kind === 'lighthouse') evalExit(rc, c, qaDir, CF);
    for (const a of c.artifactFiles || []) readArtifact(qaDir, rc, a, CF, c.id);
    if (c.kind === 'playwright') { // se evalúa aunque Playwright haya salido con error: los fallos se atribuyen por etiqueta desde el JSON crudo
      const PF = new Findings(); const buf = readArtifact(qaDir, rc, c.artifactFiles[0], PF, c.id);
      if (buf) { const d = evalPlaywright(buf, c, PF); for (const [id, errs] of Object.entries(d)) perCheck[id] = errs; CF.errors.push(...PF.errors.filter((e) => !CF.errors.includes(e))); }
    }
    if (CF.ok && c.kind === 'axe') { const urls = resolveUrls(c.axe.urls); if (!Array.isArray(urls)) CF.err('ROUTES_UNRESOLVED', c.id); else { const buf = readArtifact(qaDir, rc, c.artifactFiles[0], CF, c.id); if (buf) evalAxe(buf, { ...c.axe, urls }, CF, manualPending); } }
    if (CF.ok && c.kind === 'lighthouse') { const urls = resolveUrls(c.lighthouse.urls); if (!Array.isArray(urls)) CF.err('ROUTES_UNRESOLVED', c.id); else { const buf = readArtifact(qaDir, rc, c.artifactFiles[0], CF, c.id); if (buf) metrics = { ...metrics, ...evalLighthouse(buf, { ...c.lighthouse, urls }, CF) }; } }
    for (const p of c.provides || []) if (!(p.id in perCheck)) perCheck[p.id] = CF.errors.length ? [`PROVIDER_CHECK_FAILED: ${c.id}`] : ['PROVIDER_NOT_EVALUATED'];
    perCheck[c.id] = [...(perCheck[c.id] || []), ...CF.errors];
  }
  for (const id of Object.keys(byId)) if (!cfgById[id]) F.warn('QA_UNKNOWN_CHECK_IGNORED', id);
  for (const id of need) {
    if (!(id in perCheck)) F.err('CHECK_NOT_EXECUTED', id);
    else if (perCheck[id].length) F.err('CHECK_NOT_VERIFIED', `${id}: ${perCheck[id][0]}`);
  }
  return { F, perCheck, metrics, provenance, record: rec, manualPending };
}
