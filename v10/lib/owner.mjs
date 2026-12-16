// LSS WEB V10 — identidad del TITULAR reutilizable entre proyectos.
// El titular registra UNA vez su clave (trust-init.mjs, con frase de contraseña). Aquí solo se lee la parte PÚBLICA (owner.json): es lo único que un proyecto nuevo
// necesita para tener anclas de confianza. La clave privada nunca se lee, copia ni transmite por código de V10 salvo para firmar con `ssh-keygen` por orden del titular.
import { existsSync, readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from './util.mjs';

export const OWNER_SCHEMA = 'lss-web-v10/owner/1';
export const ownerDir = () => process.env.V10_OWNER_DIR || join(homedir(), '.lss-v10');
export const ownerKeyPath = () => join(ownerDir(), 'owner_ed25519');
export const ownerFile = () => join(ownerDir(), 'owner.json');

/** @returns {{principal:string, publicKey:string, keyType:string, createdAt:string, keyFile:string, fingerprint:string|null}|null} */
export function readOwner() {
  if (!existsSync(ownerFile())) return null;
  let j; try { j = JSON.parse(readFileSync(ownerFile(), 'utf8')); } catch { return null; }
  if (j.schema !== OWNER_SCHEMA || typeof j.publicKey !== 'string' || !/^(sk-)?(ssh-ed25519|ecdsa-sha2-\S+|ssh-rsa|sk-\S+)(@openssh\.com)? \S+/.test(j.publicKey)) return null;
  if (/PRIVATE KEY/.test(j.publicKey)) return null; // defensa: jamás aceptar material privado en este archivo
  const [keyType, key] = j.publicKey.trim().split(/\s+/);
  return { principal: /^[a-z0-9][a-z0-9._-]{1,31}$/.test(j.principal || '') ? j.principal : 'owner', publicKey: `${keyType} ${key}`, keyType, createdAt: j.createdAt || null, keyFile: j.keyFile || ownerKeyPath(), fingerprint: fingerprintOf(`${keyType} ${key}`) };
}

export function fingerprintOf(publicKey) {
  const dir = mkdtempSync(join(tmpdir(), 'v10-fp-'));
  try { const f = join(dir, 'k.pub'); writeFileSync(f, publicKey + '\n'); const r = run('ssh-keygen', ['-lf', f]); return r.status === 0 ? (r.stdout.trim().split(/\s+/)[1] || null) : null; }
  finally { rmSync(dir, { recursive: true, force: true }); }
}

/** Anclas de confianza de un proyecto a partir de la clave pública registrada por el titular. */
export function anchorsFromOwner(owner, namespace = 'lss-web-v10') {
  return {
    allowedSigners: `# Anclas de confianza de este proyecto. Origen: clave pública del titular registrada con trust-init (${owner.fingerprint || 'huella N/D'}).\n${owner.principal} namespaces="${namespace}" ${owner.publicKey}\n`,
    roles: JSON.stringify({ schema: 'lss-web-v10/roles/1', principals: { [owner.principal]: { roles: ['owner'] } } }, null, 2) + '\n',
  };
}
