// LSS WEB V10 — agregación de revisiones independientes (Fase 7): firmas verificadas, rúbrica fijada en el commit,
// medianas por criterio y acuerdo entre revisores (alfa de Krippendorff, intervalo). La IA se reporta aparte y NO cuenta.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isoOk, canonical, canonicalHash, median, Findings } from './util.mjs';
import { verifySigned } from './trust.mjs';

/** Alfa de Krippendorff para datos de intervalo. ratings: Array<Array<number>> (unidades × valoraciones). */
export function krippendorffAlphaInterval(units) {
  const U = units.filter((u) => u.length >= 2);
  const all = U.flat(); const n = all.length;
  if (n < 2) return null;
  let dO = 0;
  for (const u of U) {
    let s = 0;
    for (let i = 0; i < u.length; i++) for (let j = 0; j < u.length; j++) if (i !== j) s += (u[i] - u[j]) ** 2;
    dO += s / (u.length - 1);
  }
  dO /= n;
  let dE = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) dE += (all[i] - all[j]) ** 2;
  dE /= n * (n - 1);
  if (dE === 0) return 1; // sin varianza global: acuerdo perfecto trivial; se reporta pero la rúbrica exige variación mínima
  return 1 - dO / dE;
}

/** @returns {{state:string, reasons:string[], detail:object, digest:string}} */
export function evaluateReviews({ root, contract, trustRef, runDir, manifest, rubric, rubricDigest, materialDigestHead, minReviewers, blind }) {
  const F = new Findings(); const dir = join(runDir, 'review');
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^reviewer-[\w-]+\.json$/.test(f)).sort() : [];
  const valid = []; let ai = null;
  if (existsSync(join(dir, 'ai-critic.json'))) { try { ai = JSON.parse(readFileSync(join(dir, 'ai-critic.json'), 'utf8')); } catch { /* informativo */ } }
  const principals = new Set();
  for (const f of files) {
    let doc; try { doc = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { F.err('REVIEW_JSON_INVALID', f); continue; }
    const st = doc.statement || {};
    if (st.schema !== 'lss-web-v10/review/1' || st.runId !== manifest.runId) { F.err('REVIEW_STATEMENT_SCHEMA', f); continue; }
    if (st.rubricDigest !== rubricDigest) { F.err('REVIEW_RUBRIC_MISMATCH', f); continue; }
    if (st.materialDigest !== materialDigestHead) { F.err('REVIEW_ON_OTHER_CODE', f); continue; }
    if (!isoOk(st.issuedAt) || Date.parse(st.issuedAt) > Date.now() + 60_000) { F.err('REVIEW_TIMESTAMP_INVALID', f); continue; }
    if (blind && st.blindProtocol !== true) { F.err('REVIEW_NOT_BLIND', f); continue; }
    if (st.aiGenerated === true) { F.err('REVIEW_AI_NOT_COUNTABLE', f); continue; }
    const sv = verifySigned({ root, contract, trustRef, statement: st, signature: doc.signature, expectedRole: 'reviewer', builderIds: [manifest.builderId] });
    if (!sv.ok) { F.err('REVIEW_SIGNATURE_REJECTED', `${f}: ${sv.reason}`); continue; }
    if (principals.has(sv.principal)) { F.err('REVIEW_DUPLICATE_REVIEWER', sv.principal); continue; }
    const crit = rubric.criteria.map((c) => c.id); let bad = false;
    for (const c of crit) {
      const v = st.scores?.[c]; const why = st.rationale?.[c];
      if (!Number.isInteger(v) || v < rubric.scale.min || v > rubric.scale.max) { F.err('REVIEW_SCORE_INVALID', `${f}:${c}`); bad = true; }
      if (typeof why !== 'string' || why.trim().length < rubric.minRationaleChars) { F.err('REVIEW_RATIONALE_TOO_SHORT', `${f}:${c}`); bad = true; }
    }
    if (bad) continue;
    if (st.conflictOfInterest?.knewGenerator === undefined) { F.err('REVIEW_COI_UNDECLARED', f); continue; }
    principals.add(sv.principal); valid.push({ principal: sv.principal, st });
  }
  const detail = { valid: valid.length, required: minReviewers, aiCriticReportedSeparately: ai ? { present: true, counted: false } : { present: false } };
  if (!files.length) return { state: 'NOT_STARTED', reasons: ['AWAITING_HUMAN_REVIEWS'], detail, digest: canonicalHash({ none: true }) };
  if (valid.length < minReviewers) F.err('REVIEWS_INSUFFICIENT', `${valid.length}<${minReviewers}`);
  let state = 'IN_PROGRESS';
  if (valid.length >= minReviewers) {
    const crit = rubric.criteria.map((c) => c.id);
    const med = {}; for (const c of crit) med[c] = median(valid.map((v) => v.st.scores[c]));
    detail.medians = med;
    const units = crit.map((c) => valid.map((v) => v.st.scores[c]));
    const alpha = valid.length >= 2 ? krippendorffAlphaInterval(units) : null;
    detail.krippendorffAlpha = alpha;
    if (valid.length >= 2 && (alpha === null || alpha < rubric.thresholds.minAgreementAlpha)) F.err('REVIEW_LOW_AGREEMENT', `alpha=${alpha}`);
    for (const c of crit) if (med[c] < rubric.thresholds.minMedianPerCriterion) F.err('REVIEW_CRITERION_BELOW_THRESHOLD', `${c}: ${med[c]}`);
    if (valid.some((v) => Object.values(v.st.scores).some((s) => s <= rubric.thresholds.criticalDefectScore))) F.err('REVIEW_CRITICAL_DEFECT_SCORE');
    if (valid.some((v) => v.st.conclusion === 'REJECTED')) F.err('REVIEW_REJECTED_BY_REVIEWER');
    state = F.ok ? 'APPROVED' : 'BLOCKED';
  }
  return { state, reasons: F.errors, detail, digest: canonicalHash(valid.map((v) => ({ p: v.principal, s: canonical(v.st) }))) };
}
