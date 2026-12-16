// LSS WEB V10 — máquina de estados DERIVADA de la evidencia.
// Nada se "marca": el estado de cada gate es una función de los archivos, firmas y registros presentes.
// NOT_STARTED → IN_PROGRESS → EVIDENCE_READY → VERIFIED → APPROVED   (+ BLOCKED, REJECTED explícitos)
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, canonicalHash, isoOk, safeJoin, Findings, readJson } from './util.mjs';
import { head, resolveCommit, isAncestor, mergeBase, materialDigest, changedFiles, blobText, blobDigest, commitTimeMs } from './git.mjs';
import { checkDoc, validateSources, validateAssets, validateStyleframes, validateCreativeExploration, validateCaptures, declaredRisk, classifyChange, riskIndex } from './validate.mjs';
import { verifySigned, trustStatus } from './trust.mjs';
import { pinsStatus } from './pins.mjs';
import { verifyQa } from './qa-verify.mjs';
import { classifyReason, isPublicationOnly } from './qa-eval.mjs';
import { evaluateReviews } from './review.mjs';
import { validateSkillRuns } from './skills.mjs';

const MANIFEST_SCHEMA = 'lss-web-v10/run/2';
const rank = (c, s) => c.stateOrder.indexOf(s);
const satisfied = (c, state, at) => rank(c, state) >= rank(c, at) && !['BLOCKED', 'REJECTED'].includes(state);

export function validateManifest(root, contract, m, F) {
  if (m?.schema !== MANIFEST_SCHEMA) F.err('MANIFEST_SCHEMA');
  if (!/^[a-z0-9][a-z0-9-]{5,63}$/.test(m?.runId || '')) F.err('MANIFEST_RUN_ID');
  if (!contract.modes[m?.mode]) F.err('MANIFEST_MODE_UNKNOWN');
  if (!contract.profiles[m?.profile]) F.err('MANIFEST_PROFILE_UNKNOWN');
  if (typeof m?.builderId !== 'string' || m.builderId.length < 2 || /^REPLACE/i.test(m.builderId)) F.err('MANIFEST_BUILDER_MISSING');
  if (!/^[a-f0-9]{40}$/.test(m?.commit || '') || !resolveCommit(root, m.commit)) F.err('MANIFEST_COMMIT_INVALID');
  if (!/^[a-f0-9]{40}$/.test(m?.baseCommit || '') || !resolveCommit(root, m.baseCommit)) F.err('MANIFEST_BASE_INVALID');
}

function effectiveGateList(contract, m, risk) {
  const set = new Set([...(contract.modes[m.mode] || []), ...(contract.profiles[m.profile]?.extraGates || []), ...(contract.riskEscalation[risk] || [])]);
  if (m.mode === 'research') for (const g of [...set]) if (!contract.modes.research.includes(g)) set.delete(g);
  return Object.keys(contract.gates).filter((g) => set.has(g));
}

function checkStatement(st, expect, F, tag) {
  if (st?.schema !== 'lss-web-v10/approval/1') F.err('APPROVAL_SCHEMA', tag);
  if (!['approve', 'reject'].includes(st?.decision)) F.err('APPROVAL_DECISION_INVALID', tag);
  if (!isoOk(st?.issuedAt) || Date.parse(st.issuedAt) > Date.now() + 60_000) F.err('APPROVAL_TIMESTAMP_INVALID', tag);
  for (const [k, v] of Object.entries(expect)) if (st?.[k] !== v) F.err('APPROVAL_BINDING_MISMATCH', `${tag}:${k}`);
}

/** Calcula el estado completo de un expediente. */
export function deriveRun({ root, runDir, contract, now = Date.now(), allowDirty = false, requireCi = false }) {
  const G = new Findings(); const gates = {}; const out = { global: G, gates, effective: [], release: null, risk: null, floors: null };
  const mPath = join(runDir, 'manifest.json');
  if (!existsSync(mPath)) { G.err('MANIFEST_MISSING'); return out; }
  let m; try { m = readJson(mPath); } catch { G.err('MANIFEST_UNREADABLE'); return out; }
  validateManifest(root, contract, m, G);
  if (!G.ok) return out;
  const headC = head(root); const mdHead = materialDigest(root, headC).digest;
  // Anclas y pins se leen del commit BASE protegido: modificarlos en la rama candidata no autoriza el release de esa rama.
  const trustRef = m.mode === 'research' ? headC : m.baseCommit;
  const ts = trustStatus(root, contract, trustRef); out.trustRef = trustRef;
  const pins = pinsStatus({ root, contract, commit: headC, trustRef, pinsText: blobText(root, headC, contract.trust.pins) }); out.pins = pins;
  // Piso de modo/riesgo desde el diff real (no desde el manifiesto)
  let floors = { modeFloor: 'hotfix', riskFloor: 'low', reasons: [] };
  if (m.mode !== 'research') {
    const mainRef = resolveCommit(root, 'main') ? 'main' : resolveCommit(root, 'origin/main') ? 'origin/main' : null;
    if (!mainRef) G.err('BASE_REF_NOT_FOUND');
    else {
      const expected = mergeBase(root, m.commit, mainRef);
      if (expected !== m.baseCommit) G.err('MANIFEST_BASE_FORGED', `esperado ${expected}`);
      floors = classifyChange(contract, changedFiles(root, m.baseCommit, m.commit));
      if (contract.modeOrder.indexOf(m.mode) < contract.modeOrder.indexOf(floors.modeFloor)) G.err('MODE_BELOW_FLOOR', `declarado=${m.mode} mínimo=${floors.modeFloor} (${floors.reasons.join('; ')})`);
    }
  }
  out.floors = floors;
  // Riesgo efectivo = máx(piso calculado, declarado en impact.md)
  let declared = null; const impactPath = safeJoin(runDir, 'impact.md');
  if (impactPath && existsSync(impactPath)) declared = declaredRisk(readFileSync(impactPath, 'utf8'));
  const risk = riskIndex(declared) > riskIndex(floors.riskFloor) ? declared : floors.riskFloor;
  out.risk = { floor: floors.riskFloor, declared, effective: risk };
  const eff = effectiveGateList(contract, m, risk); out.effective = eff;
  // Rechazo del titular: bloquear nunca exige firma (aprobar sí). Un diseño rechazado no pasa a publicación ni cuenta como éxito artístico.
  const rejections = []; { const dir = join(runDir, 'approvals'); if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^rejection..+.json$/.test(f)) { try { const r = readJson(join(dir, f)); if (r?.schema === 'lss-web-v10/rejection/1' && r.runId === m.runId && String(r.quote || '').length >= 10) rejections.push({ file: f, scope: r.scope, recordedAt: r.recordedAt }); } catch { G.err('REJECTION_UNREADABLE', f); } } }
  out.rejections = rejections;
  const digestOf = {}; const seenArtifact = new Map();
  const upstream = (id, deps) => canonicalHash(Object.fromEntries(deps.map((d) => [d, digestOf[d] || null])));

  for (const id of eff) {
    const def = contract.gates[id]; const reasons = []; let state = 'NOT_STARTED'; let digest = null; let detail = {};
    let deps = (def.requires || []).filter((d) => eff.includes(d));
    if (def.kind === 'approval') deps = [...new Set([...deps, ...eff.filter((g) => contract.gates[g].kind !== 'approval' && g !== id), ...(id === 'publication-authorization' ? ['owner-acceptance'] : [])])];
    // Explorar y construir avanzan con la evidencia de un gate creativo (proceedAt); su aprobación firmada solo condiciona la publicación (kind approval).
    const needAt = (d) => (def.kind === 'approval' ? contract.gates[d].satisfiedAt : (contract.gates[d].proceedAt || contract.gates[d].satisfiedAt));
    const unmet = deps.filter((d) => !satisfied(contract, gates[d].state, needAt(d)));
    const up = upstream(id, deps);
    const art = safeJoin(runDir, def.artifact);
    const exists = art && existsSync(art);
    const F = new Findings();

    if (def.requiresExecutedTests) {
      const q = verifyQa({ root, runDir, manifest: m, mode: m.mode, now, allowDirty, requireCi, pinnedFiles: pins.files || null });
      // Separación de causas: infraestructura (navegador que no arranca) ≠ hallazgo del sitio ≠ pendiente humano (axe «incomplete»).
      const infra = [], site = [];
      for (const [k, v] of Object.entries(q.perCheck)) for (const e of v) (classifyReason(e) === 'infrastructure' ? infra : site).push(`${k}: ${e}`);
      detail = { provenance: q.provenance, metrics: q.metrics, perCheck: Object.fromEntries(Object.entries(q.perCheck).map(([k, v]) => [k, v.length ? (v.every((e) => classifyReason(e) === 'infrastructure') ? 'BLOCKED_INFRASTRUCTURE' : 'FAIL') : 'OK'])),
        infrastructure: infra.length, siteFindings: site.length, manualPending: q.manualPending || [] };
      if (!q.record) state = 'NOT_STARTED'; else {
        state = q.F.ok ? 'VERIFIED' : 'BLOCKED'; reasons.push(...q.F.errors); digest = canonicalHash({ final: q.record.finalDigest, md: q.record.materialDigest?.digest });
        // Solo infraestructura (navegador que no arranca) y/o presupuesto de rendimiento excedido: el prototipo avanza, pero NO se declara VERIFIED y la publicación sigue bloqueada.
        if (state === 'BLOCKED' && isPublicationOnly(q.perCheck, q.F.errors)) { state = 'EVIDENCE_READY'; reasons.push(`PUBLICATION_PENDING: ${infra.length} verificaciones sin ejecutar por infraestructura y/o presupuesto de rendimiento excedido; no bloquea el prototipo, SÍ bloquea publicar`); }
      }
    } else if (def.kind === 'review') {
      const rubricText = blobText(root, headC, def.rubric);
      if (rubricText === null) { state = 'BLOCKED'; reasons.push('RUBRIC_MISSING'); }
      else {
        const rubric = JSON.parse(rubricText); const prof = contract.profiles[m.profile];
        const r = evaluateReviews({ root, contract, trustRef, runDir, manifest: m, rubric, rubricDigest: blobDigest(root, headC, def.rubric), materialDigestHead: mdHead, minReviewers: prof.humanReviewers, blind: prof.blindReview });
        state = r.state; reasons.push(...r.reasons); detail = r.detail; digest = r.digest;
        if (!ts.configured && state !== 'NOT_STARTED') { state = 'EVIDENCE_READY'; reasons.push('AUTHENTICITY_NOT_CERTIFIED'); }
      }
    } else if (def.kind === 'approval') {
      state = exists ? 'IN_PROGRESS' : 'NOT_STARTED';
      const humanDigest = canonicalHash(Object.fromEntries(eff.filter((g) => ['document', 'creative', 'review'].includes(contract.gates[g].kind)).map((g) => [g, digestOf[g] || null])));
      // Lo que el titular debe firmar para este gate (lo consume sign.mjs; así nadie reconstruye el JSON a mano).
      detail = { bind: { scope: def.approval.scope, ...Object.fromEntries(def.approval.bindsTo.map((k) => [k, { materialDigest: mdHead, humanEvidenceDigest: humanDigest }[k]])) } };
      if (exists) {
        const doc = readJson(art); const st = doc.statement || {};
        checkStatement(st, { runId: m.runId, mode: m.mode, profile: m.profile, scope: def.approval.scope, ...Object.fromEntries(def.approval.bindsTo.map((k) => [k, { materialDigest: mdHead, humanEvidenceDigest: humanDigest }[k]])) }, F, id);
        const sv = verifySigned({ root, contract, trustRef, statement: st, signature: doc.signature, expectedRole: def.approval.role, builderIds: [m.builderId] });
        if (!sv.ok) F.err('APPROVAL_SIGNATURE_REJECTED', sv.reason);
        if (F.ok) {
          state = st.decision === 'approve' ? 'APPROVED' : 'REJECTED'; detail = { ...detail, principal: sv.principal, hardwareKey: sv.hardwareKey };
          if (id === 'publication-authorization' && state === 'APPROVED') {
            const prov = gates['technical-qa']?.detail?.provenance;
            const exc = join(runDir, 'approvals', 'exception-local-provenance.json');
            let waived = false;
            if (existsSync(exc)) { const e = readJson(exc); const ev = verifySigned({ root, contract, trustRef, statement: e.statement || {}, signature: e.signature, expectedRole: 'owner', builderIds: [m.builderId] });
              waived = ev.ok && e.statement?.scope === 'exception:local-provenance' && e.statement?.materialDigest === mdHead && e.statement?.runId === m.runId; }
            if (prov !== 'CI_ATTESTED' && !waived) { state = 'EVIDENCE_READY'; reasons.push(`PROVENANCE_NOT_ATTESTED:${prov}`); }
            else if (waived) detail.provenanceException = true;
            if (pins.state !== 'SIGNED') { state = 'EVIDENCE_READY'; reasons.push(`VERIFIER_PINS_${pins.state}${pins.drift ? ':' + pins.drift.slice(0, 3).join(',') : ''}`); }
          }
        } else { reasons.push(...F.errors); state = state === 'IN_PROGRESS' && F.has('APPROVAL_SIGNATURE_REJECTED') && sv.reason === 'TRUST_ANCHORS_NOT_CONFIGURED' ? 'EVIDENCE_READY' : 'BLOCKED'; if (state === 'EVIDENCE_READY') reasons.push('AUTHENTICITY_NOT_CERTIFIED'); }
      }
      digest = canonicalHash({ id, md: mdHead, state });
    } else { // document | creative
      if (exists) {
        const bytes = readFileSync(art); const text = bytes.toString('utf8'); digest = sha256(bytes);
        if (seenArtifact.has(digest)) F.err('DOC_DUPLICATE_ACROSS_GATES', `${id}=${seenArtifact.get(digest)}`); else seenArtifact.set(digest, id);
        if (def.doc) checkDoc(text, def.doc, F, id);
        if (def.skillRuns && m.mode !== 'research') detail = { ...detail, skills: validateSkillRuns(def.skillRuns, { root, runDir, gateId: id, commit: m.commit, now, stage: def.stage }, F) };
        if (def.sourceRequired) { const sp = safeJoin(runDir, def.sourceRequired.file); if (!sp || !existsSync(sp)) F.err('SOURCES_FILE_MISSING'); else { validateSources(readFileSync(sp), def.sourceRequired, F, now); digest = sha256(Buffer.concat([bytes, readFileSync(sp)])); } }
        if (def.requiredImages) validateStyleframes(runDir, text, def.requiredImages, F);
        if (def.explorationRequired) validateCreativeExploration(runDir, text, def.explorationRequired, F);
        if (def.capturesRequired) validateCaptures(runDir, text, def.capturesRequired, F, { runId: m.runId, mdHead });
        if (def.licenseRequired) validateAssets(root, m.commit, bytes, def.licenseRequired, F);
        if (def.riskBased) { const d = declaredRisk(text); if (!d) F.err('IMPACT_RISK_UNDECLARED'); else if (riskIndex(d) < riskIndex(floors.riskFloor)) F.err('RISK_UNDERSTATED', `declarado=${d} mínimo=${floors.riskFloor}`); }
        if (def.commitRequired) {
          let j; try { j = JSON.parse(text); } catch { F.err('IMPLEMENTATION_JSON_INVALID'); j = {}; }
          if (j.commit !== m.commit) F.err('IMPLEMENTATION_COMMIT_MISMATCH');
          if (j.baseCommit !== m.baseCommit) F.err('IMPLEMENTATION_BASE_MISMATCH');
          if (typeof j.summary !== 'string' || j.summary.trim().length < 40) F.err('IMPLEMENTATION_SUMMARY_TOO_SHORT');
          if (m.commit !== headC && !isAncestor(root, m.commit, headC)) F.err('IMPLEMENTATION_NOT_ANCESTOR_OF_HEAD');
          if (materialDigest(root, m.commit).digest !== mdHead) F.err('IMPLEMENTATION_CODE_CHANGED_AFTER');
        }
        digest = canonicalHash({ self: digest, up, skills: detail.skills || null });
        state = F.ok ? (def.kind === 'creative' ? 'EVIDENCE_READY' : 'VERIFIED') : 'IN_PROGRESS'; reasons.push(...F.errors);
        if (def.kind === 'creative' && F.ok) {
          detail = { ...detail, bind: { scope: def.humanDecision.scope, artifactSha256: sha256(bytes), upstreamDigest: up } };
          const dir = join(runDir, 'approvals'); const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(id + '.') && f.endsWith('.json')) : [];
          const ok = new Set(); let rejected = false;
          for (const f of files) {
            const A = new Findings(); const doc = readJson(join(dir, f)); const st = doc.statement || {};
            checkStatement(st, { runId: m.runId, mode: m.mode, profile: m.profile, scope: def.humanDecision.scope, artifactSha256: sha256(bytes), upstreamDigest: up }, A, f);
            const sv = verifySigned({ root, contract, trustRef, statement: st, signature: doc.signature, expectedRole: 'owner', builderIds: [m.builderId] });
            if (!sv.ok) { A.err('APPROVAL_SIGNATURE_REJECTED', sv.reason); if (sv.reason === 'TRUST_ANCHORS_NOT_CONFIGURED' && !reasons.includes('AUTHENTICITY_NOT_CERTIFIED')) reasons.push('AUTHENTICITY_NOT_CERTIFIED'); }
            if (A.ok) { if (st.decision === 'approve') ok.add(sv.principal); else rejected = true; } else reasons.push(...A.errors);
          }
          if (rejected) state = 'REJECTED'; else if (ok.size >= def.humanDecision.minApprovers) state = 'APPROVED'; else reasons.push(files.length ? 'APPROVAL_NOT_VALID' : 'AWAITING_HUMAN_DECISION');
        }
      }
    }
    if (unmet.length && state !== 'NOT_STARTED') { reasons.push(...unmet.map((d) => `DEP_INCOMPLETE:${d}:${gates[d].state}`)); state = 'BLOCKED'; }
    if (!contract.states.includes(state)) G.err('STATE_UNKNOWN', `${id}:${state}`);
    if (rejections.length && def.kind === 'approval') { state = 'BLOCKED'; reasons.push('OWNER_REJECTED_DESIGN'); }
    digestOf[id] = digest; gates[id] = { state, kind: def.kind, satisfiedAt: def.satisfiedAt, reasons: [...new Set(reasons)], detail };
  }
  out.digests = digestOf; out.materialDigest = mdHead;
  out.humanEvidenceDigest = canonicalHash(Object.fromEntries(eff.filter((g) => ['document', 'creative', 'review'].includes(contract.gates[g].kind)).map((g) => [g, digestOf[g] || null])));
  // Autorización por capas: nunca una sola etiqueta PASS
  const st = (id) => gates[id]?.state || 'N/A';
  const tq = gates['technical-qa'];
  const art = ['independent-review', 'device-qa', 'concepts', 'styleframes', 'motion'].filter((g) => gates[g]).map(st);
  // Capa PROTOTIPO (explorar + construir): no exige firmas ni anclas de confianza. Nunca equivale a publicación.
  const protoStages = contract.layers.prototype;
  const protoGates = eff.filter((g) => protoStages.includes(contract.gates[g].stage));
  const protoPending = protoGates.filter((g) => !satisfied(contract, gates[g].state, contract.gates[g].proceedAt || contract.gates[g].satisfiedAt));
  const protoBlocked = protoGates.some((g) => ['BLOCKED', 'REJECTED'].includes(gates[g].state));
  out.release = {
    prototype: protoGates.length && !protoPending.length ? 'READY' : protoBlocked ? 'BLOCKED' : 'IN_PROGRESS',
    prototypePending: protoPending, prototypeGates: protoGates,
    technical: !tq ? 'N/A' : tq.state === 'VERIFIED' ? `VERIFIED (${tq.detail.provenance})` : tq.state,
    artisticReview: rejections.length ? 'REJECTED' : !art.length ? 'N/A' : art.every((s) => s === 'APPROVED') ? 'APPROVED' : art.some((s) => ['BLOCKED', 'REJECTED'].includes(s)) ? 'BLOCKED' : 'PENDING',
    // «ELITE» solo se admite con revisión independiente humana APROBADA, sin rechazo del titular y con perfil de estudio; las pruebas automáticas nunca lo otorgan.
    elite: rejections.length ? 'NOT_ELITE (rechazado por el titular)' : gates['independent-review']?.state === 'APPROVED' && ['signature-studio', 'cinematic-flagship'].includes(m.profile) ? 'ELIGIBLE_BY_INDEPENDENT_REVIEW' : 'NOT_CERTIFIED',
    ownerAcceptance: st('owner-acceptance'), publication: st('publication-authorization') === 'APPROVED' ? 'AUTHORIZED' : 'NOT_AUTHORIZED',
    authenticity: ts.configured ? 'ANCHORS_CONFIGURED' : 'NOT_CERTIFIED', trustIssues: ts.issues, verifierPins: pins.state,
    manualPending: (tq?.detail?.manualPending || []).length, // revisión humana que la automatización no puede cerrar (axe «incomplete», lector de pantalla, dispositivos)
    allGatesSatisfied: eff.every((g) => satisfied(contract, gates[g].state, contract.gates[g].satisfiedAt)),
  };
  return out;
}
