// LSS WEB V10 — pins: digests del verificador, runner, contrato, configuración de QA y anclas, firmados por el titular.
// Objetivo: que el código que juzga el release sea el que un humano aprobó (mitiga R-02 junto con CODEOWNERS/branch protection).
// La firma se verifica con anclas del commit BASE protegido; modificar allowed_signers en el candidato no la valida.
import { git, blobDigest } from './git.mjs';
import { canonical, readJson } from './util.mjs';
import { verifySigned } from './trust.mjs';

const PINNED_PREFIXES = ['v10/lib/', 'v10/scripts/', 'v10/qa/tests/', 'v10/qa/scripts/', 'v10/skill/'];
const PINNED_FILES = ['v10/contract.json', 'v10/qa.config.json', 'v10/rubric/rubric.json', 'v10/trust/roles.json', 'v10/trust/allowed_signers', 'v10/qa/playwright.config.mjs', 'v10/qa/package.json', 'v10/qa/package-lock.json', '.github/workflows/ci.yml', '.github/CODEOWNERS', 'AGENTS.md', 'CLAUDE.md'];

export function computePins(root, commit) {
  const names = git(root, ['ls-tree', '-r', '--name-only', '-z', commit]).stdout.split('\0').filter(Boolean);
  const files = names.filter((n) => PINNED_FILES.includes(n) || PINNED_PREFIXES.some((p) => n.startsWith(p))).sort();
  return Object.fromEntries(files.map((f) => [f, blobDigest(root, commit, f)]));
}

/** @returns {{state:'MISSING'|'UNSIGNED'|'DRIFT'|'SIGNED', reason?:string, drift?:string[]}} */
export function pinsStatus({ root, contract, commit, trustRef, pinsText }) {
  if (!pinsText) return { state: 'MISSING' };
  let doc; try { doc = JSON.parse(pinsText); } catch { return { state: 'UNSIGNED', reason: 'PINS_JSON_INVALID' }; }
  const sv = verifySigned({ root, contract, statement: doc.statement || {}, signature: doc.signature, expectedRole: 'owner', trustRef });
  if (!sv.ok) return { state: 'UNSIGNED', reason: sv.reason };
  const now = computePins(root, commit); const want = doc.statement?.files || {};
  const keys = new Set([...Object.keys(now), ...Object.keys(want)]);
  const drift = [...keys].filter((k) => now[k] !== want[k]);
  return drift.length ? { state: 'DRIFT', drift, principal: sv.principal, files: want } : { state: 'SIGNED', principal: sv.principal, files: want };
}
export const pinsStatement = (root, commit) => ({ schema: 'lss-web-v10/pins/1', files: computePins(root, commit), issuedAt: new Date().toISOString() });
export { canonical, readJson };
