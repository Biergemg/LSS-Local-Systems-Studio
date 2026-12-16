#!/usr/bin/env node
// Preflight obligatorio antes de CUALQUIER llamada a Higgsfield, incluso gratuita.
// No invoca proveedores. Informa la pregunta exacta y el fallback si no hay opt-in.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { evaluateHiggsfieldPermission } from '../lib/higgsfield-policy.mjs';

const args = process.argv.slice(2);
const get = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
const taskId = get('--task');
const decisionPath = get('--decision');
let decision;
if (decisionPath) {
  try { decision = JSON.parse(readFileSync(resolve(decisionPath), 'utf8')); }
  catch { console.error(JSON.stringify({ status: 'BLOCKED', reason: 'DECISION_FILE_UNREADABLE' })); process.exit(2); }
}
const estimatedUsdRaw = get('--estimated-usd');
const estimatedUsd = estimatedUsdRaw === null ? NaN : Number(estimatedUsdRaw);
const result = evaluateHiggsfieldPermission({
  taskId, decision, estimatedUsd, subscription: args.includes('--subscription'),
});
console.log(JSON.stringify(result, null, 2));
// El exit code 0 autoriza SOLO la llamada de esta tarea. FALLBACK siempre es no-autorizar.
process.exit(result.authorized === true ? 0 : 2);
