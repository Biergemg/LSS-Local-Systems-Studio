#!/usr/bin/env node
// LSS WEB V10 — firma de decisiones por el TITULAR, con un solo comando (nadie arma JSON a mano).
//   node v10/scripts/sign.mjs --run <id> --gate <concepts|styleframes|motion|device-qa|owner-acceptance|publication-authorization> [--decision approve|reject]
//   node v10/scripts/sign.mjs --pins          (firma los digests del verificador/QA/contrato para autorizar la publicación)
// Solo un HUMANO puede ejecutarlo: exige terminal interactiva y la frase de contraseña de su clave (registrada con trust-init). Un agente no puede firmar por el titular.
// La aprobación queda atada al contenido exacto (hash del documento, evidencia aguas arriba, digest del código): si algo cambia después, la firma deja de aplicar.
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { readJson, canonical } from '../lib/util.mjs';
import { deriveRun } from '../lib/derive.mjs';
import { head } from '../lib/git.mjs';
import { pinsStatement } from '../lib/pins.mjs';
import { readOwner, ownerKeyPath } from '../lib/owner.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const root = resolve(val('--root', resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')));
const contract = readJson(join(root, 'v10', 'contract.json'));
const interactive = process.stdin.isTTY && process.stdout.isTTY;
if (!interactive && process.env.V10_ALLOW_NON_TTY !== '1') {
  console.error('sign requiere una terminal interactiva: lo firma una persona con su frase de contraseña. Ejecútalo tú (npm run v10:sign -- --run <id> --gate <gate>); un agente no puede firmar por el titular.');
  process.exit(4);
}
const owner = readOwner();
const keyPath = val('--key', owner?.keyFile || ownerKeyPath());
const principal = val('--principal', owner?.principal || 'owner');
if (!existsSync(keyPath)) { console.error(`No existe la clave de firma ${keyPath}. Regístrate primero: npm run v10:trust-init`); process.exit(5); }

function signPayload(payload) {
  const dir = mkdtempSync(join(tmpdir(), 'v10-sign-'));
  try {
    const f = join(dir, 'payload'); writeFileSync(f, payload);
    const r = spawnSync('ssh-keygen', ['-Y', 'sign', '-n', contract.trust.namespace, '-f', keyPath, f], { stdio: 'inherit' }); // la frase se pide aquí, en la terminal del titular
    if (r.status !== 0) throw new Error('ssh-keygen no pudo firmar (¿frase incorrecta?)');
    return readFileSync(f + '.sig', 'utf8');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
async function confirm(text) {
  if (!interactive) return true; // solo el modo de pruebas automatizadas con V10_ALLOW_NON_TTY=1
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const a = (await rl.question(`${text}\nEscribe SI para firmar: `)).trim(); rl.close();
  return /^si$/i.test(a);
}

if (argv.includes('--pins')) {
  const st = pinsStatement(root, head(root));
  console.log(`Vas a firmar ${Object.keys(st.files).length} archivos del verificador, el QA, el contrato y las anclas (pins).`);
  if (!(await confirm('Esto fija QUÉ código juzga las publicaciones.'))) { console.error('Cancelado.'); process.exit(1); }
  const signature = signPayload(canonical(st));
  writeFileSync(join(root, contract.trust.pins), JSON.stringify({ statement: st, signature }, null, 2) + '\n');
  console.log(`Escrito ${contract.trust.pins}. Confírmalo en git (rama protegida) para que cuente.`); process.exit(0);
}

const runId = val('--run'); const gate = val('--gate'); const decision = val('--decision', 'approve');
if (!runId || !gate || !['approve', 'reject'].includes(decision)) { console.error('Uso: node v10/scripts/sign.mjs --run <id> --gate <gate> [--decision approve|reject]  |  --pins'); process.exit(2); }
const runDir = join(root, 'v10', 'runs', runId);
const r = deriveRun({ root, runDir, contract });
const g = r.gates[gate]; const def = contract.gates[gate];
if (!g || !def) { console.error(`El gate ${gate} no existe en esta corrida (gates: ${r.effective.join(', ')}).`); process.exit(2); }
const bind = g.detail?.bind;
if (!bind) { console.error(`El gate ${gate} aún no tiene evidencia lista para firmar (estado ${g.state}: ${g.reasons.slice(0, 3).join(' | ')}). Corrige eso primero (node v10/scripts/status.mjs ${runId}).`); process.exit(3); }
const m = readJson(join(runDir, 'manifest.json'));
const statement = { schema: 'lss-web-v10/approval/1', decision, issuedAt: new Date().toISOString(), runId: m.runId, mode: m.mode, profile: m.profile, ...bind };
console.log(`\nGate: ${gate}   Decisión: ${decision.toUpperCase()}\nExpediente: ${runId} (${m.mode}, ${m.profile})\nQuedará atada a: ${Object.entries(bind).filter(([k]) => k !== 'scope').map(([k, v]) => `${k}=${String(v).slice(0, 12)}…`).join('  ')}`);
if (!(await confirm('Has revisado el material de este gate (documento y capturas/prototipo).'))) { console.error('Cancelado.'); process.exit(1); }
const signature = signPayload(canonical(statement));
const out = def.kind === 'approval' ? join(root, 'v10', 'runs', runId, def.artifact) : join(runDir, 'approvals', `${gate}.${principal}.json`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ statement, signature }, null, 2) + '\n');
const after = deriveRun({ root, runDir, contract }).gates[gate];
console.log(`\nFirma escrita en ${out}\nEstado del gate ahora: ${after.state}${after.reasons.length ? '  (' + after.reasons.slice(0, 3).join(' | ') + ')' : ''}`);
process.exit(after.state === 'APPROVED' || decision === 'reject' ? 0 : 1);
