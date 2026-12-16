#!/usr/bin/env node
// LSS WEB V10 — registro ÚNICO del titular. Se ejecuta UNA vez por persona (no por cliente) y lo hace un HUMANO en una terminal:
//   node v10/scripts/trust-init.mjs            (o: npm run v10:trust-init)
// Crea una clave ed25519 protegida por frase de contraseña en ~/.lss-v10 (o usa tu clave FIDO2 con --sk) y publica solo la parte PÚBLICA en owner.json.
// Todos los proyectos nuevos heredan esa clave pública como ancla de confianza (new-client.mjs). Ningún agente puede crear esta identidad: exige terminal interactiva
// y frase de contraseña, y se niega a registrar una clave sin protección.
import { existsSync, mkdirSync, writeFileSync, readFileSync, chmodSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { hostname } from 'node:os';
import { ownerDir, ownerKeyPath, ownerFile, readOwner, fingerprintOf, OWNER_SCHEMA } from '../lib/owner.mjs';

const argv = process.argv.slice(2);
const sk = argv.includes('--sk');
const principal = (() => { const i = argv.indexOf('--principal'); return i >= 0 ? argv[i + 1] : 'owner'; })();
if (!/^[a-z0-9][a-z0-9._-]{1,31}$/.test(principal)) { console.error('--principal inválido (minúsculas, números, . _ -)'); process.exit(2); }
const existing = readOwner();
if (existing) { console.log(`Ya hay un titular registrado: ${existing.principal}\n  huella: ${existing.fingerprint}\n  clave pública: ${ownerFile()}\nNo se sobrescribe. Para cambiarlo, elimina ${ownerDir()} conscientemente y vuelve a ejecutar.`); process.exit(0); }
if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('trust-init requiere una terminal interactiva: la frase de contraseña la escribe una persona. Ejecútalo tú en tu terminal (npm run v10:trust-init); un agente no puede hacerlo por ti.');
  process.exit(4);
}
mkdirSync(ownerDir(), { recursive: true });
const key = ownerKeyPath();
if (existsSync(key)) { console.error(`Existe ${key} pero no owner.json. Revisa ese archivo; por seguridad no se sobrescribe.`); process.exit(5); }
console.log(`Vas a crear tu clave de titular en ${key}.\nSe te pedirá una FRASE DE CONTRASEÑA (obligatoria). Quien la conozca puede firmar publicaciones en tu nombre: no la compartas con ningún agente.\n`);
const args = sk ? ['-t', 'ed25519-sk', '-O', 'verify-required', '-C', `lss-v10-owner@${hostname()}`, '-f', key] : ['-t', 'ed25519', '-a', '64', '-C', `lss-v10-owner@${hostname()}`, '-f', key];
const g = spawnSync('ssh-keygen', args, { stdio: 'inherit' });
if (g.status !== 0) { console.error('ssh-keygen no completó la creación de la clave.'); process.exit(6); }
// Rechazar claves sin frase: si se puede derivar la pública con frase vacía, la privada no está protegida.
if (!sk) {
  const probe = spawnSync('ssh-keygen', ['-y', '-P', '', '-f', key], { encoding: 'utf8' });
  if (probe.status === 0) { console.error('\nLa clave quedó SIN frase de contraseña. Eso permitiría a cualquier programa firmar como tú. No se registra. Elimínala y repite:\n  ' + key + '\n  ' + key + '.pub'); process.exit(7); }
}
try { chmodSync(key, 0o600); } catch { /* en Windows el modo no aplica */ }
const pub = readFileSync(key + '.pub', 'utf8').trim().split(/\s+/);
const publicKey = `${pub[0]} ${pub[1]}`;
writeFileSync(ownerFile(), JSON.stringify({ schema: OWNER_SCHEMA, principal, publicKey, keyFile: key, createdAt: new Date().toISOString() }, null, 2) + '\n');
console.log(`\nTitular registrado.\n  principal: ${principal}\n  huella:    ${fingerprintOf(publicKey)}\n  pública:   ${ownerFile()}\nLos proyectos nuevos heredarán esta clave pública automáticamente. Para un proyecto ya creado: node v10/scripts/trust-apply.mjs`);
