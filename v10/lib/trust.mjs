// LSS WEB V10 — autenticidad de aprobaciones mediante firmas SSH (ssh-keygen -Y).
// Una aprobación vale solo si (a) la firma verifica contra allowed_signers, (b) el firmante tiene el rol requerido en roles.json
// y (c) NO es el constructor. Las anclas se leen del commit BASE protegido (`ref`), no del candidato: un agente que modifica
// allowed_signers en su propia rama no puede usar esa modificación para autorizar su propio release.
// Las claves privadas humanas no pueden estar al alcance del agente (FIDO2 con verificación de usuario o frase desconocida): gobernanza externa.
import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { run, canonical, sha256 } from './util.mjs';
import { blobText } from './git.mjs';

export function parseAllowedSigners(text) {
  const out = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(\S+)\s+(?:(\S+=\S+|\S+="[^"]*")(?:,\S+)*\s+)?((?:sk-)?(?:ssh-ed25519|ecdsa-sha2-\S+|ssh-rsa|sk-\S+)(?:@openssh\.com)?)\s+(\S+)/);
    if (!m) { out.push({ invalid: line }); continue; }
    const optsMatch = line.match(/namespaces="([^"]*)"/);
    out.push({ principals: m[1].split(','), keyType: m[3], key: m[4], namespaces: optsMatch ? optsMatch[1].split(',') : null });
  }
  return out;
}

/** Carga anclas desde el commit `ref` (recomendado: base protegida) o, sin ref, desde el árbol de trabajo. */
export function loadTrust(root, contract, ref = null) {
  let signersText = '', rolesJson = { principals: {} };
  if (ref) {
    signersText = blobText(root, ref, contract.trust.allowedSigners) ?? '';
    try { rolesJson = JSON.parse(blobText(root, ref, contract.trust.roles) ?? '{"principals":{}}'); } catch { rolesJson = { principals: {}, invalid: true }; }
  } else {
    const s = resolve(root, contract.trust.allowedSigners), r = resolve(root, contract.trust.roles);
    signersText = existsSync(s) ? readFileSync(s, 'utf8') : '';
    try { rolesJson = existsSync(r) ? JSON.parse(readFileSync(r, 'utf8')) : { principals: {} }; } catch { rolesJson = { principals: {}, invalid: true }; }
  }
  return { signersText, rolesJson };
}

/** Evalúa si existen anclas humanas utilizables. Nunca "inventa" confianza. */
export function trustStatus(root, contract, ref = null) {
  const { signersText, rolesJson } = loadTrust(root, contract, ref);
  const issues = []; const signers = parseAllowedSigners(signersText);
  if (rolesJson.invalid) issues.push('ROLES_JSON_INVALID');
  if (signers.some((s) => s.invalid)) issues.push('ALLOWED_SIGNERS_INVALID_LINE');
  const humans = [];
  for (const s of signers.filter((x) => !x.invalid)) for (const p of s.principals) {
    const r = rolesJson.principals?.[p]?.roles || [];
    if (!rolesJson.principals?.[p]) issues.push(`PRINCIPAL_WITHOUT_ROLE:${p}`);
    if (r.includes('builder') && (r.includes('owner') || r.includes('reviewer'))) issues.push(`SEPARATION_OF_DUTIES_VIOLATION:${p}`);
    if (s.namespaces && !s.namespaces.includes(contract.trust.namespace)) issues.push(`NAMESPACE_MISMATCH:${p}`);
    if (r.includes('owner') || r.includes('reviewer')) humans.push({ principal: p, roles: r, keyType: s.keyType, hardwareKey: s.keyType.startsWith('sk-') });
  }
  const configured = humans.length > 0 && !issues.some((i) => /^(SEPARATION|ALLOWED_SIGNERS_INVALID|ROLES_JSON_INVALID)/.test(i));
  return { configured, humans, issues, signersText, rolesJson, ref };
}

/** Verifica una firma sobre `statement`. Devuelve {ok, principal, reason}. */
export function verifySigned({ root, contract, statement, signature, expectedRole, builderIds = [], trustRef = null }) {
  const ts = trustStatus(root, contract, trustRef);
  if (!ts.configured) return { ok: false, reason: 'TRUST_ANCHORS_NOT_CONFIGURED' };
  if (typeof signature !== 'string' || !signature.includes('BEGIN SSH SIGNATURE')) return { ok: false, reason: 'SIGNATURE_MALFORMED' };
  const dir = mkdtempSync(join(tmpdir(), 'v10-sig-'));
  try {
    const sigFile = join(dir, 'stmt.sig'), signers = join(dir, 'allowed_signers');
    writeFileSync(sigFile, signature.endsWith('\n') ? signature : signature + '\n'); writeFileSync(signers, ts.signersText);
    const payload = Buffer.from(canonical(statement), 'utf8');
    const fp = run('ssh-keygen', ['-Y', 'find-principals', '-f', signers, '-s', sigFile]);
    const candidates = fp.status === 0 ? fp.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
    if (!candidates.length) return { ok: false, reason: 'SIGNER_UNKNOWN' };
    for (const principal of candidates) {
      const v = run('ssh-keygen', ['-Y', 'verify', '-f', signers, '-I', principal, '-n', contract.trust.namespace, '-s', sigFile], { input: payload });
      if (v.status !== 0) continue;
      const r = ts.rolesJson.principals?.[principal]?.roles || [];
      if (!r.includes(expectedRole)) return { ok: false, reason: `ROLE_MISSING:${principal}:${expectedRole}`, principal };
      if (r.includes('builder') || builderIds.includes(principal)) return { ok: false, reason: `SIGNER_IS_BUILDER:${principal}`, principal };
      return { ok: true, principal, hardwareKey: ts.humans.find((h) => h.principal === principal)?.hardwareKey === true, signatureSha256: sha256(signature) };
    }
    return { ok: false, reason: 'SIGNATURE_INVALID' };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
