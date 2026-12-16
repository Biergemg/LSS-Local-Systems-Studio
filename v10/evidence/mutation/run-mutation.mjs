// LSS WEB V10 — pruebas de MUTACIÓN del verificador. Herramienta de evidencia (no forma parte del contrato ni del QA canónico).
// Para cada mutante: copia el repositorio a un directorio temporal, aplica UN cambio exacto en v10/lib y ejecuta la suite adversarial de esa copia:
//   etapa 1 = solo las pruebas que deberían detectarlo (V10_ONLY) con fail-fast; etapa 2 (solo si sobrevive) = suite completa con fail-fast.
// Un mutante «muere» si alguna prueba falla. Un mutante superviviente en la suite completa es una debilidad REAL de la suite (o un cambio equivalente).
// Control: una «mutación» idéntica debe sobrevivir (verifica que la copia es completa y la suite pasa fuera del árbol original).
// Esto mide la ADECUACIÓN de pruebas propias; NO es una certificación independiente.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';

const REPO = resolve(process.argv[2]);
const OUT = resolve(process.argv[3]);
const CONC = Number(process.argv[4] || 3);
const only = process.argv[5] ? new Set(process.argv[5].split(',')) : null;

const L = 'v10/lib/';
const M = [
  { id: 'M00', desc: 'CONTROL: cambio idéntico (debe sobrevivir)', file: L + 'trust.mjs', find: "if (v.status !== 0) continue;", rep: "if (v.status !== 0) continue;", killers: ['T00', 'T00b', 'T02', 'T05a', 'T06b', 'T07b', 'T25', 'T31'] },
  { id: 'M01', desc: 'trust: se elimina la separación de funciones constructor/titular', file: L + 'trust.mjs', find: "if (r.includes('builder') && (r.includes('owner') || r.includes('reviewer'))) issues.push(`SEPARATION_OF_DUTIES_VIOLATION:${p}`);", rep: '', killers: ['T05d'] },
  { id: 'M02', desc: 'trust: se acepta cualquier firma aunque ssh-keygen verify falle', file: L + 'trust.mjs', find: 'if (v.status !== 0) continue;', rep: 'if (false) continue;', killers: ['T27', 'T28', 'T29', 'T06a'] },
  { id: 'M03', desc: 'trust: el constructor puede firmar como titular/revisor', file: L + 'trust.mjs', find: "if (r.includes('builder') || builderIds.includes(principal)) return { ok: false, reason: `SIGNER_IS_BUILDER:${principal}`, principal };", rep: '', killers: ['T05a', 'T05d', 'T40'] },
  { id: 'M04', desc: 'trust: no se exige el rol esperado de la firma', file: L + 'trust.mjs', find: "if (!r.includes(expectedRole)) return { ok: false, reason: `ROLE_MISSING:${principal}:${expectedRole}`, principal };", rep: '', killers: ['T04a', 'T12', 'T17b', 'T23', 'T05a', 'T28'] },
  { id: 'M05', desc: 'pins: la deriva respecto a los pins firmados se ignora', file: L + 'pins.mjs', find: "return drift.length ? { state: 'DRIFT'", rep: "return false ? { state: 'DRIFT'", killers: ['T22', 'T26', 'T33', 'T37'] },
  { id: 'M06', desc: 'pins: pins sin firma válida se aceptan', file: L + 'pins.mjs', find: "if (!sv.ok) return { state: 'UNSIGNED', reason: sv.reason };", rep: '', killers: ['T22', 'T00b', 'T26', 'T33', 'T41'] },
  { id: 'M07', desc: 'qa-verify: no se detecta QA obsoleto tras cambio de código', file: L + 'qa-verify.mjs', find: "if (mdRec !== mdHead) F.err('QA_STALE_AFTER_CODE_CHANGE', 'el código material cambió después del QA');", rep: '', killers: ['T07b', 'T07c'] },
  { id: 'M08', desc: 'qa-verify: no se detecta digest de material falsificado', file: L + 'qa-verify.mjs', find: "if (rec.materialDigest?.digest !== mdRec) F.err('QA_MATERIAL_DIGEST_FORGED');", rep: '', killers: ['T07a', 'T14', 'T03a', 'T42'] },
  { id: 'M09', desc: 'qa-verify: la cadena de hashes no recalcula el hash de cada registro', file: L + 'qa-verify.mjs', find: "if (c.prevHash !== prev || c.recordHash !== chainHash(c, prev)) F.err('QA_CHAIN_BROKEN', c.id);", rep: "if (c.prevHash !== prev) F.err('QA_CHAIN_BROKEN', c.id);", killers: ['T06b', 'T13', 'T03b'] },
  { id: 'M10', desc: 'qa-verify: se acepta un comando que no está en qa.config.json', file: L + 'qa-verify.mjs', find: "if (JSON.stringify(st.argvTemplate) !== JSON.stringify(tpl)) CF.err('COMMAND_NOT_IN_CONFIG'", rep: "if (false) CF.err('COMMAND_NOT_IN_CONFIG'", killers: ['T02'] },
  { id: 'M11', desc: 'qa-verify: tolerancia de duración de paso 250 ms → 250 s', file: L + 'qa-verify.mjs', find: 'Math.abs(e - s - st.durationMs) > 250 ||', rep: 'Math.abs(e - s - st.durationMs) > 250000 ||', killers: ['T08'] },
  { id: 'M12', desc: 'qa-verify: se permite un registro de QA fechado en el futuro', file: L + 'qa-verify.mjs', find: "if (e > now + 60_000) F.err('QA_TIME_IN_FUTURE');", rep: '', killers: ['T08'] },
  { id: 'M13', desc: 'qa-eval: no se verifica el hash del log de cada paso', file: L + 'qa-eval.mjs', find: "if (sha256(b) !== step.stdoutSha256) F.err('LOG_HASH_MISMATCH', `${check.id}:${step.stdoutFile}`);", rep: '', killers: ['T06b', 'T13'] },
  { id: 'M14', desc: 'qa-eval: las pruebas omitidas (skipped) no invalidan', file: L + 'qa-eval.mjs', find: "if (st.skipped !== 0) F.err('PLAYWRIGHT_SKIPPED', String(st.skipped));", rep: '', killers: ['T36', 'T10'] },
  { id: 'M15', desc: 'qa-eval: los presupuestos de Lighthouse no se aplican', file: L + 'qa-eval.mjs', find: "if (b[k] !== undefined && v > b[k]) F.err('BUDGET_EXCEEDED',", rep: "if (false) F.err('BUDGET_EXCEEDED',", killers: ['T09', 'T10'] },
  { id: 'M16', desc: 'qa-eval: las violaciones de axe se ignoran', file: L + 'qa-eval.mjs', find: "for (const v of r.violations) F.err('AXE_VIOLATION',", rep: "for (const v of []) F.err('AXE_VIOLATION',", killers: ['T34', 'T09', 'T10'] },
  { id: 'M17', desc: 'derive: la publicación siempre figura como AUTORIZADA', file: L + 'derive.mjs', find: "publication: st('publication-authorization') === 'APPROVED' ? 'AUTHORIZED' : 'NOT_AUTHORIZED',", rep: "publication: 'AUTHORIZED',", killers: ['T00b', 'T05c', 'T24b', 'T22'] },
  { id: 'M18', desc: 'qa-verify: un árbol de trabajo sucio no invalida el QA', file: L + 'qa-verify.mjs', find: "if (!allowDirty && dirtyMaterial(root).length) F.err('WORKTREE_DIRTY',", rep: "if (false) F.err('WORKTREE_DIRTY',", killers: ['T16b', 'T43'] },
  { id: 'M19', desc: 'qa-verify: no se exige atestación de CI cuando se requiere', file: L + 'qa-verify.mjs', find: "if (requireCi && provenance !== 'CI_ATTESTED') F.err('QA_CI_ATTESTATION_REQUIRED', provenance);", rep: '', killers: ['T24b', 'T25', 'T44'] },
  { id: 'M20', desc: 'qa-verify: no se detecta un QA anterior a la existencia del commit', file: L + 'qa-verify.mjs', find: "if (s < commitTimeMs(root, rec.commit) - 300_000) F.err('QA_BEFORE_COMMIT_EXISTED');", rep: '', killers: ['T08'] },
].filter((m) => !only || only.has(m.id));

const SKIP = new Set(['node_modules', '.next', 'test-results', '.git']);
const filter = (src) => { const rel = src.slice(REPO.length); const parts = rel.split(sep); return !parts.some((p) => SKIP.has(p)) && !rel.includes(`${sep}v10${sep}runs`); };

function runSuite(dir, env) {
  return new Promise((res) => {
    const t0 = Date.now(); let out = '';
    const p = spawn(process.execPath, ['v10/tests/adversarial.mjs'], { cwd: dir, env: { ...process.env, ...env }, windowsHide: true });
    const to = setTimeout(() => { p.kill(); }, 40 * 60_000);
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
    p.on('close', (code) => { clearTimeout(to); res({ code, ms: Date.now() - t0, out }); });
  });
}
const firstFail = (out) => { const i = out.split('\n').findIndex((l) => l.startsWith('FAIL')); return i < 0 ? null : out.split('\n').slice(i, i + 2).join(' ').slice(0, 260); };

async function one(m) {
  const dir = mkdtempSync(join(tmpdir(), `v10mut-${m.id}-`));
  const rec = { id: m.id, desc: m.desc, file: m.file, killers: m.killers };
  try {
    cpSync(REPO, dir, { recursive: true, filter });
    const f = join(dir, m.file); const src = readFileSync(f, 'utf8');
    const n = src.split(m.find).length - 1;
    if (n !== 1) { rec.status = 'ERROR'; rec.detail = `el fragmento aparece ${n} veces (se esperaba 1)`; return rec; }
    writeFileSync(f, src.replace(m.find, () => m.rep));
    const s1 = await runSuite(dir, { V10_ONLY: m.killers.join(','), V10_FAILFAST: '1' });
    rec.stage1 = { exit: s1.code, ms: s1.ms, firstFail: firstFail(s1.out), tail: s1.code === 0 ? s1.out.split('\n').filter(Boolean).slice(-2).join(' | ').slice(0, 200) : undefined };
    if (s1.code === 1) { rec.status = m.id === 'M00' ? 'CONTROL_FALLA' : 'KILLED'; return rec; }
    if (s1.code !== 0) { rec.status = 'ERROR'; rec.detail = `salida inesperada ${s1.code}: ${s1.out.slice(-300)}`; return rec; }
    if (m.id === 'M00') { rec.status = 'CONTROL_OK'; return rec; }
    const s2 = await runSuite(dir, { V10_FAILFAST: '1' });
    rec.stage2 = { exit: s2.code, ms: s2.ms, firstFail: firstFail(s2.out) };
    rec.status = s2.code === 1 ? 'KILLED_BY_OTHER_TEST' : s2.code === 0 ? 'SURVIVED' : 'ERROR';
    return rec;
  } catch (e) { rec.status = 'ERROR'; rec.detail = String(e.message).slice(0, 300); return rec; }
  finally { try { rmSync(dir, { recursive: true, force: true }); } catch { /* best-effort */ } }
}

const queue = [...M]; const results = [];
async function worker() { while (queue.length) { const m = queue.shift(); const r = await one(m); results.push(r); console.log(`${r.id} ${r.status} ${r.stage1?.firstFail ?? r.detail ?? ''}`.slice(0, 300)); writeFileSync(OUT, JSON.stringify({ partial: true, results }, null, 2)); } }
console.log(`mutantes=${M.length} concurrencia=${CONC} repo=${REPO}`);
await Promise.all(Array.from({ length: CONC }, worker));
results.sort((a, b) => a.id.localeCompare(b.id));
const real = results.filter((r) => r.id !== 'M00');
const killed = real.filter((r) => r.status === 'KILLED' || r.status === 'KILLED_BY_OTHER_TEST').length;
const summary = { schema: 'lss-web-v10/mutation-results/1', generatedAt: new Date().toISOString(), node: process.version, platform: process.platform,
  note: 'Adecuación de las pruebas adversariales propias frente a mutaciones del verificador; NO es certificación independiente.',
  mutants: real.length, killed, survived: real.filter((r) => r.status === 'SURVIVED').length, errors: real.filter((r) => r.status === 'ERROR').length,
  control: results.find((r) => r.id === 'M00')?.status ?? null, results };
if (!existsSync(join(OUT, '..'))) mkdirSync(join(OUT, '..'), { recursive: true });
writeFileSync(OUT, JSON.stringify(summary, null, 2) + '\n');
console.log(`MUTATION DONE: ${killed}/${real.length} mutantes eliminados; control=${summary.control}; supervivientes=${summary.survived}; errores=${summary.errors}`);
