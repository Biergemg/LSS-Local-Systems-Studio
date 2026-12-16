// LSS WEB V10 — evaluadores de resultados CRUDOS de QA. Reconstruyen el veredicto; nunca leen "status: PASS" de un manifiesto.
import { readFileSync, existsSync } from 'node:fs';
import { safeJoin, sha256, isFiniteNumber, median } from './util.mjs';

/** Lee un artefacto declarado en el registro, comprobando existencia, tamaño y hash. */
export function readArtifact(qaDir, rec, name, F, label) {
  const a = (rec.artifacts || []).find((x) => x.path === name);
  if (!a) { F.err('ARTIFACT_NOT_DECLARED', `${label}:${name}`); return null; }
  const p = safeJoin(qaDir, name);
  if (!p || !existsSync(p)) { F.err('ARTIFACT_MISSING', `${label}:${name}`); return null; }
  const buf = readFileSync(p);
  if (buf.length !== a.bytes || sha256(buf) !== a.sha256) { F.err('ARTIFACT_HASH_MISMATCH', `${label}:${name}`); return null; }
  return buf;
}

/** kind=exit: exit code real de cada paso, patrones obligatorios en la salida, duración mínima verosímil. */
export function evalExit(check, cfg, qaDir, F) {
  const logs = [];
  for (const [i, step] of check.steps.entries()) {
    if (step.exitCode !== 0 || step.signal || step.timedOut) F.err('CHECK_FAILED', `${check.id} paso ${i}: exit=${step.exitCode} signal=${step.signal} timeout=${step.timedOut}`);
    const out = safeJoin(qaDir, step.stdoutFile);
    if (!out || !existsSync(out)) { F.err('LOG_MISSING', `${check.id}:${step.stdoutFile}`); continue; }
    const b = readFileSync(out);
    if (sha256(b) !== step.stdoutSha256) F.err('LOG_HASH_MISMATCH', `${check.id}:${step.stdoutFile}`);
    logs.push(b.toString('utf8'));
  }
  const all = logs.join('\n');
  for (const pat of cfg.mustMatch || []) if (!new RegExp(pat).test(all)) F.err('OUTPUT_PATTERN_MISSING', `${check.id}: /${pat}/`);
  for (const pat of cfg.mustNotMatch || []) if (new RegExp(pat, 'i').test(all)) F.err('OUTPUT_FORBIDDEN_PATTERN', `${check.id}: /${pat}/`);
  const dur = check.steps.reduce((s, x) => s + (x.durationMs || 0), 0);
  if (cfg.minDurationMs && dur < cfg.minDurationMs) F.err('SUSPICIOUS_DURATION', `${check.id}: ${dur}ms < ${cfg.minDurationMs}ms`);
}

function walkSpecs(suites, out) {
  for (const s of suites || []) {
    for (const sp of s.specs || []) for (const t of sp.tests || []) out.push({ title: sp.title, project: t.projectName, status: t.status, last: t.results?.[t.results.length - 1]?.status, msg: String(t.results?.[t.results.length - 1]?.error?.message || '').slice(0, 400) });
    walkSpecs(s.suites, out);
  }
}

/** Playwright (reporter json): deriva sub-checks por etiqueta [tag] y por proyecto (navegador×viewport). */
export function evalPlaywright(buf, spec, F) {
  let j; try { j = JSON.parse(buf.toString('utf8')); } catch { F.err('PLAYWRIGHT_JSON_INVALID'); return {}; }
  const st = j.stats || {};
  for (const k of ['expected', 'unexpected', 'flaky', 'skipped']) if (!isFiniteNumber(st[k])) F.err('INVALID_METRIC', `playwright.stats.${k}`);
  if (st.unexpected !== 0) F.err('PLAYWRIGHT_FAILURES', String(st.unexpected));
  if (st.flaky !== 0) F.err('PLAYWRIGHT_FLAKY', String(st.flaky));
  if (st.skipped !== 0) F.err('PLAYWRIGHT_SKIPPED', String(st.skipped));
  const cases = []; walkSpecs(j.suites, cases);
  // Separación infraestructura / sitio: un navegador que no arranca no dice nada sobre el sitio. Se etiqueta aparte
  // (BROWSER_UNAVAILABLE) y NUNCA cuenta como aprobado: el check queda sin verificar, pero la causa no se atribuye al sitio.
  const unavailable = (c) => /browserType\.launch|Failed to launch the browser|Executable doesn't exist/i.test(c.msg || '');
  const unavailProjects = [...new Set(cases.filter(unavailable).map((c) => c.project))];
  if (unavailProjects.length) F.err('BROWSER_UNAVAILABLE', unavailProjects.join(','));
  // Un fallo que NO es de arranque del navegador se atribuye siempre al sitio (aunque la prueba no lleve etiqueta de sub-check):
  // sin esto, `isInfraOnly` podría confundir un fallo real sin etiqueta con una caída de infraestructura.
  for (const c of cases) if (c.status !== 'skipped' && (c.status === 'unexpected' || (c.last && c.last !== 'passed')) && !unavailable(c)) F.err('SITE_TEST_FAILED', `${c.project}: ${c.title}`);
  const derived = {};
  for (const p of spec.provides || []) {
    const local = new Findings0();
    for (const proj of p.projects) {
      const rel = cases.filter((c) => c.project === proj && c.title.includes(`[${p.tag}]`));
      if (rel.length < p.minPerProject) local.err('COVERAGE_TOO_LOW', `${p.id}@${proj}: ${rel.length}<${p.minPerProject}`);
      for (const c of rel) if (c.status !== 'expected' || c.last !== 'passed') local.err(unavailable(c) ? 'BROWSER_UNAVAILABLE' : 'TEST_NOT_PASSED', `${p.id}@${proj}: ${c.title} (${c.status}/${c.last})`);
    }
    derived[p.id] = local.errors;
  }
  return derived;
}

/** ¿Todo lo que impide verificar el QA es (a) infraestructura —navegador que no arranca— o (b) presupuesto de rendimiento excedido, y NADA es hallazgo del sitio o de la evidencia?
 *  Solo así `technical-qa` queda EVIDENCE_READY (el prototipo avanza). La capa técnica NO es VERIFIED, el motivo queda escrito y publicar sigue bloqueado.
 *  Un presupuesto no se relaja: se mide siempre y bloquea la publicación; lo que cambia es que no impide construir y revisar un prototipo. */
export function isPublicationOnly(perCheck, topErrors) {
  let pending = 0;
  const consequence = /^(CHECK_FAILED: e2e |PLAYWRIGHT_FAILURES)/; // efectos aguas abajo de que el navegador no arranque
  for (const [k, errs] of Object.entries(perCheck)) for (const e of errs) {
    const c = classifyReason(e);
    if (c === 'infrastructure' || c === 'budget') { pending++; continue; }
    if (k === 'e2e' && consequence.test(e)) continue;
    return false;
  }
  return pending > 0 && topErrors.length > 0 && topErrors.every((e) => e.startsWith('CHECK_NOT_VERIFIED:'));
}

/** Clasifica un código de error de QA: infraestructura de ejecución, pendiente humano o hallazgo del sitio. */
export function classifyReason(reason) {
  const code = String(reason).split(/[:\s]/).find(Boolean) || '';
  if (code === 'BROWSER_UNAVAILABLE') return 'infrastructure';
  if (code === 'BUDGET_EXCEEDED') return 'budget';
  if (code === 'MANUAL_REVIEW_REQUIRED') return 'human';
  return 'site-or-evidence';
}
class Findings0 { constructor() { this.errors = []; } err(c, d) { this.errors.push(`${c}: ${d}`); } }

/** axe-core: cobertura completa ruta×viewport×navegador y cero violaciones en las etiquetas WCAG declaradas. */
export function evalAxe(buf, spec, F, manual = []) {
  let j; try { j = JSON.parse(buf.toString('utf8')); } catch { F.err('AXE_JSON_INVALID'); return; }
  if (!Array.isArray(j.runs)) { F.err('AXE_JSON_INVALID', 'runs'); return; }
  const need = new Set();
  for (const u of spec.urls) for (const v of spec.viewports) need.add(`${u}|${v}`);
  const seen = new Set();
  for (const r of j.runs) {
    seen.add(`${r.url}|${r.viewport}`);
    for (const t of spec.tags) if (!(r.tags || []).includes(t)) F.err('AXE_TAG_NOT_RUN', `${r.url}@${r.viewport}:${t}`);
    if (!Array.isArray(r.violations) || !isFiniteNumber(r.passes)) { F.err('INVALID_METRIC', `axe ${r.url}@${r.viewport}`); continue; }
    if (r.passes < spec.minPasses) F.err('AXE_TOO_FEW_RULES', `${r.url}@${r.viewport}: passes=${r.passes}`);
    for (const v of r.violations) F.err('AXE_VIOLATION', `${r.url}@${r.viewport}: ${v.id} (${v.impact})`);
    // «incomplete» = axe NO pudo decidir (p. ej. contraste sobre degradados/imágenes). No es un aprobado: se expone como pendiente humano.
    for (const inc of Array.isArray(r.incomplete) ? r.incomplete : []) manual.push({ source: 'axe', url: r.url, viewport: r.viewport, rule: inc.id, impact: inc.impact, nodes: inc.nodes });
  }
  for (const k of need) if (!seen.has(k)) F.err('AXE_COVERAGE_MISSING', k);
}

/** Lighthouse: mediana de N corridas por URL×factor de forma; presupuestos desde la configuración fijada en el commit. */
export function evalLighthouse(buf, spec, F) {
  let j; try { j = JSON.parse(buf.toString('utf8')); } catch { F.err('LIGHTHOUSE_JSON_INVALID'); return {}; }
  if (!Array.isArray(j.runs)) { F.err('LIGHTHOUSE_JSON_INVALID', 'runs'); return {}; }
  const metrics = {};
  for (const url of spec.urls) for (const ff of spec.formFactors) {
    const rs = j.runs.filter((r) => r.url === url && r.formFactor === ff);
    if (rs.length < spec.runs) { F.err('LIGHTHOUSE_RUNS_MISSING', `${url}@${ff}: ${rs.length}<${spec.runs}`); continue; }
    const pick = (fn) => rs.map((r) => fn(r.lhr));
    const num = (id) => (l) => l?.audits?.[id]?.numericValue;
    const bytes = (type) => (l) => (l?.audits?.['resource-summary']?.details?.items || []).find((i) => i.resourceType === type)?.transferSize;
    const m = {
      lcpMs: median(pick(num('largest-contentful-paint'))), cls: median(pick(num('cumulative-layout-shift'))),
      tbtMs: median(pick(num('total-blocking-time'))), scriptKB: median(pick(bytes('script'))) / 1024,
      imageKB: median(pick(bytes('image'))) / 1024, totalKB: median(pick(bytes('total'))) / 1024,
    };
    const b = spec.budgets[ff];
    for (const [k, v] of Object.entries(m)) {
      if (!isFiniteNumber(v)) { F.err('INVALID_METRIC', `${url}@${ff}.${k}`); continue; }
      if (b[k] !== undefined && v > b[k]) F.err('BUDGET_EXCEEDED', `${url}@${ff}.${k}: ${v.toFixed(2)} > ${b[k]}`);
    }
    metrics[`${url}@${ff}`] = m;
  }
  return metrics;
}
