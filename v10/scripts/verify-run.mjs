#!/usr/bin/env node
// LSS WEB V10 — verificador de expediente. Deriva estados desde la evidencia; no confía en etiquetas escritas por el agente.
// Salida por capas: prototipo (privado, sin firmas) · técnica · artística · titular · publicación. Nunca colapsa todo en un único PASS.
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import { readJson } from '../lib/util.mjs';
import { deriveRun } from '../lib/derive.mjs';

const argv = process.argv.slice(2);
const flag = (k) => argv.includes(k);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const root = resolve(val('--root', resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')));
const runId = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--root' && argv[argv.indexOf(a) - 1] !== '--require');
const need = val('--require', 'publication');
const LAYERS = ['prototype', 'technical', 'artistic', 'owner', 'publication'];
if (!runId || !LAYERS.includes(need)) {
  console.error(`Uso: node v10/scripts/verify-run.mjs <runId> [--require ${LAYERS.join('|')}] [--allow-dirty] [--require-ci] [--json] [--write]`);
  process.exit(2);
}
const contract = readJson(join(root, 'v10', 'contract.json'));
const runDir = join(root, 'v10', 'runs', runId);
const r = deriveRun({ root, runDir, contract, allowDirty: flag('--allow-dirty'), requireCi: flag('--require-ci') });
const summary = { runId, global: r.global.errors, risk: r.risk, floors: r.floors && { modeFloor: r.floors.modeFloor, riskFloor: r.floors.riskFloor }, gates: r.gates, release: r.release };
if (flag('--write')) writeFileSync(join(runDir, 'verification.json'), JSON.stringify(summary, null, 2) + '\n');
if (flag('--json')) console.log(JSON.stringify(summary, null, 2));
else {
  console.log(`LSS WEB V10 — expediente ${runId}`);
  if (r.global.errors.length) console.log('GLOBAL:\n  ' + r.global.errors.join('\n  '));
  for (const g of r.effective) { const s = r.gates[g]; console.log(`  ${g.padEnd(26)} ${s.state.padEnd(15)} ${s.reasons.slice(0, 3).join(' | ')}`); }
  if (r.release) {
    console.log(`\n  Prototipo privado (sin firmas): ${r.release.prototype}${r.release.prototypePending.length ? '  pendiente: ' + r.release.prototypePending.join(', ') : ''}`);
    console.log(`  Código técnicamente verificado : ${r.release.technical}`);
    console.log(`  Revisión artística             : ${r.release.artisticReview}`);
    console.log(`  Aceptación del titular         : ${r.release.ownerAcceptance}`);
    console.log(`  Publicación                    : ${r.release.publication}`);
    console.log(`  Autenticidad de aprobaciones   : ${r.release.authenticity}`);
    if (r.release.publication !== 'AUTHORIZED') console.log('\n  AVISO: esto es un prototipo privado. Ninguna capa anterior autoriza publicar; la publicación exige firmas humanas verificadas.');
  }
}
if (!r.global.ok || !r.release) process.exit(3);
const ok = { prototype: () => r.release.prototype === 'READY', technical: () => r.release.technical.startsWith('VERIFIED'), artistic: () => r.release.technical.startsWith('VERIFIED') && r.release.artisticReview !== 'PENDING' && r.release.artisticReview !== 'BLOCKED',
  owner: () => r.release.ownerAcceptance === 'APPROVED', publication: () => r.release.publication === 'AUTHORIZED' && r.release.allGatesSatisfied }[need]();
process.exit(ok ? 0 : 1);
