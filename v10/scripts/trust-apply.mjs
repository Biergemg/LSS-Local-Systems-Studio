#!/usr/bin/env node
// LSS WEB V10 — aplica a un proyecto YA creado la clave pública del titular (registrada con trust-init) como ancla de confianza.
// Escribe v10/trust/allowed_signers y roles.json en el árbol de trabajo y NO confirma nada: el titular revisa el cambio y lo confirma en `main`
// (las anclas se leen de la base protegida). Se niega a sobrescribir anclas que ya existan.
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readOwner, anchorsFromOwner } from '../lib/owner.mjs';
import { parseAllowedSigners } from '../lib/trust.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const owner = readOwner();
if (!owner) { console.error('No hay titular registrado. Ejecuta una vez: npm run v10:trust-init (lo hace una persona, con frase de contraseña).'); process.exit(3); }
const sp = join(root, 'v10', 'trust', 'allowed_signers'), rp = join(root, 'v10', 'trust', 'roles.json');
const current = existsSync(sp) ? parseAllowedSigners(readFileSync(sp, 'utf8')).filter((s) => !s.invalid) : [];
if (current.length) { console.error(`Este proyecto ya tiene ${current.length} ancla(s) de confianza. No se modifican desde un script; edítalas conscientemente.`); process.exit(4); }
const a = anchorsFromOwner(owner);
mkdirSync(dirname(sp), { recursive: true });
writeFileSync(sp, a.allowedSigners); writeFileSync(rp, a.roles);
console.log(`Anclas escritas para el titular ${owner.principal} (huella ${owner.fingerprint}).\nRevisa 'git diff v10/trust' y confírmalo en la rama main. Después abre una corrida nueva: node v10/scripts/init-run.mjs --builder <id> --mode new-build --profile <perfil> --from <corridaAnterior>`);
