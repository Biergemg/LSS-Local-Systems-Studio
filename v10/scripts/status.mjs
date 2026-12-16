#!/usr/bin/env node
// LSS WEB V10 — estado y bloqueos en lenguaje llano. Detecta qué falta, quién puede resolverlo y con qué comando, para que el titular no tenga que interpretar códigos.
//   node v10/scripts/status.mjs <runId> [--json]
// Regla: lo que bloquea el PROTOTIPO lo resuelve el agente. Lo que bloquea la PUBLICACIÓN es del titular (firmas) y nunca impide explorar ni construir.
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson } from '../lib/util.mjs';
import { deriveRun } from '../lib/derive.mjs';
import { readOwner } from '../lib/owner.mjs';

const argv = process.argv.slice(2);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const runId = argv.find((a) => !a.startsWith('--'));
if (!runId) { console.error('Uso: node v10/scripts/status.mjs <runId> [--json]'); process.exit(2); }
const contract = readJson(join(root, 'v10', 'contract.json'));
const r = deriveRun({ root, runDir: join(root, 'v10', 'runs', runId), contract });
const owner = readOwner();

// código → { who, fix }
const RULES = [
  [/^DOC_(SECTION_MISSING|SECTION_EMPTY|TOO_SHORT|PLACEHOLDER|FILLER|DUPLICATE)/, 'agent', (g) => `Completa ${contract.gates[g].artifact}: el validador espera las secciones ${(contract.gates[g].doc?.headings || []).join(' · ')} con contenido real.`],
  [/^SOURCE/, 'agent', () => 'Corrige sources.json (≥5 fuentes https, ≥3 dominios, ≥2 de grado A/B, fechas válidas).'],
  [/^STYLEFRAME_/, 'agent', () => 'Genera las imágenes con node v10/scripts/capture.mjs --run <id> --styleframes y cítalas por nombre en styleframes.md.'],
  [/^CAPTURE/, 'agent', () => 'Confirma los cambios en git y ejecuta node v10/scripts/capture.mjs --run <id>; después cita las capturas por nombre en critique.md.'],
  [/^ASSET_/, 'agent', () => 'Declara cada archivo multimedia de public/ en assets.json con origen, licencia permitida y prueba.'],
  [/^(IMPACT_|RISK_UNDERSTATED)/, 'agent', () => 'Corrige impact.md: declara «Riesgo: …» igual o mayor al mínimo calculado del diff.'],
  [/^IMPLEMENTATION_/, 'agent', () => 'Regenera implementation.json con el commit y la base actuales y un resumen ≥ 40 caracteres.'],
  [/^(QA_RECORD_MISSING|CHECK_NOT_EXECUTED|QA_STALE|QA_MATERIAL|QA_TOO_OLD|WORKTREE_DIRTY)/, 'agent', () => 'Confirma los cambios (git commit) y ejecuta node v10/scripts/run-qa.mjs --run <id> --mode new-build.'],
  [/^(CHECK_NOT_VERIFIED|CHECK_FAILED|BUDGET_EXCEEDED|AXE_VIOLATION|PLAYWRIGHT_|LINKS|OUTPUT_PATTERN)/, 'agent', () => 'Hay un hallazgo real del sitio en el QA: abre v10/runs/<id>/qa/*.log, corrige el sitio y repite run-qa.'],
  [/^SKILL_/, 'agent', () => 'Falta ejecutar de verdad una skill especializada: invócala con la herramienta Skill, ejecuta su procedimiento con node v10/scripts/skill-run.mjs exec, y registra con skill-run.mjs record (ver v10/references/skill-orchestration.md). Mencionarla en un documento no cuenta.'],
  [/^OWNER_REJECTED_DESIGN/, 'owner', () => 'El titular rechazó esta dirección: no se publica ni cuenta como éxito artístico. Abre un expediente nuevo con otra dirección; no retoques este.'],
  [/^BROWSER_UNAVAILABLE/, 'agent', () => 'El navegador de QA no arranca: instala el motor (npx playwright install chromium dentro de v10/qa) o usa V10_BROWSER_CHANNEL=chrome.'],
  [/^ROUTES_/, 'agent', () => 'Ajusta v10/project.json (routes.require / lighthouse) o el sitio construido: las rutas auditadas son las que existen.'],
  [/^MODE_BELOW_FLOOR/, 'agent', () => 'Declara un modo mayor: el diff real exige al menos el modo indicado.'],
  [/^DEP_INCOMPLETE/, 'dep', () => 'Primero resuelve el gate anterior que se indica.'],
  [/^(AWAITING_HUMAN_DECISION|APPROVAL_|AUTHENTICITY_NOT_CERTIFIED|TRUST_ANCHORS_NOT_CONFIGURED|AWAITING_HUMAN_REVIEWS|PROVENANCE_NOT_ATTESTED|VERIFIER_PINS_|SIGN|REVIEW)/, 'owner', () => 'Solo para PUBLICAR: la firma la hace el titular (no bloquea el prototipo).'],
];
const classify = (reason, gate) => { const code = String(reason).split(/[:\s]/)[0]; for (const [re, who, fix] of RULES) if (re.test(code)) return { who, fix: fix(gate) }; return { who: 'agent', fix: 'Revisa el detalle con node v10/scripts/verify-run.mjs ' + runId + '.' }; };

const agent = [], dep = [], ownerItems = [];
for (const g of r.effective) {
  const s = r.gates[g]; const proceed = contract.gates[g].proceedAt || contract.gates[g].satisfiedAt;
  const done = contract.stateOrder.indexOf(s.state) >= contract.stateOrder.indexOf(proceed) && !['BLOCKED', 'REJECTED'].includes(s.state);
  const inProto = contract.layers.prototype.includes(contract.gates[g].stage);
  for (const reason of s.reasons) {
    const c = classify(reason, g);
    if (c.who === 'owner') { if (!ownerItems.some((o) => o.gate === g)) ownerItems.push({ gate: g, state: s.state, reason, fix: c.fix }); continue; }
    if (c.who === 'dep') { dep.push({ gate: g, reason }); continue; }
    if (!done || !inProto) agent.push({ gate: g, state: s.state, reason, fix: c.fix, layer: inProto ? 'prototype' : 'later' });
  }
  if (s.state === 'NOT_STARTED' && inProto) agent.push({ gate: g, state: s.state, reason: 'NOT_STARTED', fix: `Produce ${contract.gates[g].artifact} (módulo de referencia en v10/references/).`, layer: 'prototype' });
}
const trust = { anchorsAtBase: r.release?.authenticity, ownerRegistered: !!owner, ownerFingerprint: owner?.fingerprint || null };
const publishSteps = [];
if (!trust.ownerRegistered) publishSteps.push('UNA vez en la vida (no por cliente): npm run v10:trust-init  → registra tu clave de titular con frase de contraseña.');
if (trust.anchorsAtBase !== 'ANCHORS_CONFIGURED') publishSteps.push(trust.ownerRegistered ? 'Este proyecto aún no tiene tu clave como ancla: node v10/scripts/trust-apply.mjs, confírmalo en main y abre corrida nueva con --from.' : 'Después de registrarte: node v10/scripts/trust-apply.mjs en cada proyecto que quieras publicar.');
publishSteps.push('Para cada decisión: npm run v10:sign -- --run ' + runId + ' --gate <concepts|styleframes|motion|owner-acceptance|publication-authorization>');
publishSteps.push('Una vez por proyecto: npm run v10:sign -- --pins  (fija el código del verificador que juzga la publicación).');

const tq = r.gates['technical-qa'];
const techPending = (tq?.reasons || []).some((x) => String(x).startsWith('PUBLICATION_PENDING')) ? Object.entries(tq.detail?.perCheck || {}).filter(([, v]) => v !== 'OK').map(([k, v]) => `${k}: ${v === 'BLOCKED_INFRASTRUCTURE' ? 'no se pudo ejecutar por infraestructura (navegador)' : 'no cumple'}`).concat((tq.reasons || []).filter((x) => /BUDGET_EXCEEDED/.test(x)).map((x) => String(x).replace(/^CHECK_NOT_VERIFIED: /, ''))) : [];
// 10.4.2: el flujo completo de skills (research → copy → cro → concepts → critique → seo). Un expediente que se detiene en concepts
// no aplicó impeccable ni las de SEO; se muestra siempre, aunque el modo de la corrida no incluya esos gates.
const skillFlowIncomplete = [];
for (const [g, def] of Object.entries(contract.gates)) {
  if (!def.skillRuns?.length) continue; const s = r.gates[g]; const proceed = def.proceedAt || def.satisfiedAt;
  const done = s && contract.stateOrder.indexOf(s.state) >= contract.stateOrder.indexOf(proceed) && !['BLOCKED', 'REJECTED'].includes(s.state) && !(s.reasons || []).some((x) => String(x).startsWith('SKILL_'));
  if (!done) skillFlowIncomplete.push({ gate: g, artifact: def.artifact, skills: def.skillRuns.map((x) => x.skill), state: s ? s.state : 'NOT_IN_THIS_RUN' });
}
const out = { runId, skillFlowIncomplete, techPending, prototype: r.release?.prototype, prototypePending: r.release?.prototypePending, technical: r.release?.technical, publication: r.release?.publication, agentBlockers: agent, ownerBlockers: ownerItems, publishSteps, trust, global: r.global.errors };
if (argv.includes('--json')) { console.log(JSON.stringify(out, null, 2)); process.exit(0); }
console.log(`V10 · ${runId}\n`);
console.log(`PROTOTIPO PRIVADO (sin firmas): ${out.prototype}${out.prototypePending?.length ? '   falta: ' + out.prototypePending.join(', ') : ''}`);
console.log(`Código técnico: ${out.technical}   ·   Publicación: ${out.publication}\n`);
if (r.global.errors.length) console.log('Problemas globales:\n  ' + r.global.errors.join('\n  ') + '\n');
if (agent.length) { console.log('LO QUE RESUELVE EL AGENTE (nada que hacer por tu parte):'); const seen = new Set(); for (const a of agent) { const k = a.gate + a.fix; if (seen.has(k)) continue; seen.add(k); console.log(`  · [${a.gate}] ${a.fix}`); } console.log(''); }
else console.log('Nada pendiente para el prototipo.\n');
if (skillFlowIncomplete.length) { console.log('SKILLS PENDIENTES DEL FLUJO (el sitio no está hecho con V10 completo hasta aplicarlas; invoca cada skill ANTES de escribir su documento):'); for (const k of skillFlowIncomplete) console.log(`  · [${k.gate}] ${k.skills.join(' → ')} → ${k.artifact} (${k.state === 'NOT_IN_THIS_RUN' ? 'este expediente no incluye ese gate' : k.state})`); console.log(''); }
if (techPending.length) { console.log('PENDIENTE TÉCNICO PARA PUBLICAR (no impide el prototipo; SÍ impide publicar hasta resolverlo):'); for (const t of techPending) console.log('  · ' + t); console.log(''); }
console.log('SOLO PARA PUBLICAR (titular; no impide explorar ni construir):');
for (const s of publishSteps) console.log('  · ' + s);
if (owner) console.log(`\nTitular registrado: ${owner.principal} · huella ${owner.fingerprint}`);
