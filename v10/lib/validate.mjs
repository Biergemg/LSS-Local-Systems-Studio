// LSS WEB V10 — validadores estructurales y de consistencia cruzada. Verifican FORMA y coherencia verificable,
// NUNCA veracidad del contenido (eso exige juicio humano: gates creativos/revisión/aprobación).
import { deflateSync } from 'node:zlib';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, isoOk } from './util.mjs';
import { git, blobText } from './git.mjs';

// Marcadores de relleno. Los tokens técnicos solo cuentan en MAYÚSCULAS y como palabra completa: «todo», «método» o «tbd» en prosa española NO son
// marcadores (el patrón anterior, insensible a mayúsculas, rechazaba documentos legítimos en español). Las frases de relleno se detectan sin importar mayúsculas.
const PLACEHOLDER_TOKEN = /(?<![\p{L}\p{N}])(REPLACE|TODO|TBD|FIXME|PLACEHOLDER)(?![\p{L}\p{N}])/u;
const PLACEHOLDER_PHRASE = /lorem ipsum|pendiente de redactar|completar aqu[ií]|<[^>]*(nombre|completar|insertar)[^>]*>/i;
const PLACEHOLDER = { test: (t) => PLACEHOLDER_TOKEN.test(t) || PLACEHOLDER_PHRASE.test(t) };
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export function splitSections(text) {
  const out = []; let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^#{1,4}\s+(.+?)\s*$/);
    if (m) { cur = { title: norm(m[1]), body: [] }; out.push(cur); } else if (cur) cur.body.push(line);
  }
  return out.map((s) => ({ title: s.title, words: (s.body.join(' ').match(/[\p{L}\p{N}]+/gu) || []).length }));
}

export function checkDoc(text, spec, F, label) {
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes < spec.minBytes) F.err('DOC_TOO_SHORT', `${label}: ${bytes}<${spec.minBytes}`);
  if (PLACEHOLDER.test(text)) F.err('DOC_PLACEHOLDER', label);
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []; const uniq = new Set(words);
  if (uniq.size < 40) F.err('DOC_FILLER_FEW_UNIQUE_WORDS', `${label}: ${uniq.size}`);
  if (words.length >= 60 && uniq.size / words.length < 0.25) F.err('DOC_FILLER_LOW_ENTROPY', label);
  if (bytes > 300 && deflateSync(Buffer.from(text)).length / bytes < 0.3) F.err('DOC_FILLER_COMPRESSIBLE', label);
  const secs = splitSections(text);
  for (const h of spec.headings || []) {
    const s = secs.find((x) => x.title.includes(norm(h)));
    if (!s) F.err('DOC_SECTION_MISSING', `${label}: ${h}`);
    else if (s.words < 25) F.err('DOC_SECTION_EMPTY', `${label}: ${h} (${s.words} palabras)`);
  }
}

const SRC_TYPES = ['official', 'peer-review', 'meta-analysis', 'press', 'vendor', 'community', 'opinion'];
const BAD_HOSTS = /^(localhost|127\.|10\.|192\.168\.|example\.(com|org|net)|.*\.local)$/i;
export function validateSources(buf, spec, F, now = Date.now()) {
  let j; try { j = JSON.parse(buf.toString('utf8')); } catch { F.err('SOURCES_JSON_INVALID'); return; }
  const list = Array.isArray(j) ? j : j.sources;
  if (!Array.isArray(list)) { F.err('SOURCES_JSON_INVALID', 'sources'); return; }
  const urls = new Set(), domains = new Set(); let ab = 0;
  for (const [i, s] of list.entries()) {
    let u; try { u = new URL(s.url); } catch { F.err('SOURCE_URL_INVALID', `#${i}`); continue; }
    if (u.protocol !== 'https:' || BAD_HOSTS.test(u.hostname)) F.err('SOURCE_URL_NOT_PUBLIC_HTTPS', `#${i}:${u.hostname}`);
    if (urls.has(u.href)) F.err('SOURCE_DUPLICATE', u.href); urls.add(u.href); domains.add(u.hostname.replace(/^www\./, ''));
    if (typeof s.title !== 'string' || s.title.trim().length < 8) F.err('SOURCE_TITLE_TOO_SHORT', `#${i}`);
    if (!isoOk(s.retrievedAt) || Date.parse(s.retrievedAt) > now + 60_000) F.err('SOURCE_DATE_INVALID', `#${i}`);
    if (!SRC_TYPES.includes(s.type)) F.err('SOURCE_TYPE_INVALID', `#${i}`);
    if (!spec.grades.includes(s.grade)) F.err('SOURCE_GRADE_INVALID', `#${i}`);
    if (s.grade === 'A' && !['official', 'peer-review'].includes(s.type)) F.err('SOURCE_GRADE_INFLATED', `#${i}: A requiere official|peer-review`);
    if (s.grade === 'B' && !['official', 'peer-review', 'meta-analysis'].includes(s.type)) F.err('SOURCE_GRADE_INFLATED', `#${i}: B requiere official|peer-review|meta-analysis`);
    if (s.grade === 'A' || s.grade === 'B') ab++;
  }
  if (list.length < spec.minSources) F.err('SOURCES_TOO_FEW', `${list.length}<${spec.minSources}`);
  if (domains.size < spec.minDomains) F.err('SOURCES_TOO_FEW_DOMAINS', `${domains.size}<${spec.minDomains}`);
  if (ab < spec.minGradeAB) F.err('SOURCES_TOO_FEW_GRADE_AB', `${ab}<${spec.minGradeAB}`);
}

export function pngInfo(buf) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 45 || !buf.subarray(0, 8).equals(sig) || buf.subarray(12, 16).toString('latin1') !== 'IHDR') return null;
  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  if (!buf.subarray(buf.length - 12).equals(iend)) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

export function validateStyleframes(runDir, text, spec, F) {
  const dir = join(runDir, spec.dir);
  const files = existsSync(dir) ? readdirSync(dir) : [];
  for (const [kind, s] of [['desktop', spec.desktop], ['mobile', spec.mobile]]) {
    const imgs = files.filter((f) => f.startsWith(s.prefix) && f.endsWith('.png'));
    if (!imgs.length) F.err('STYLEFRAME_IMAGE_MISSING', kind);
    for (const f of imgs) {
      const b = readFileSync(join(dir, f)); const info = pngInfo(b);
      if (!info) F.err('STYLEFRAME_NOT_VALID_PNG', f);
      else if (info.width < s.minWidth) F.err('STYLEFRAME_TOO_SMALL', `${f}: ${info.width}<${s.minWidth}`);
      if (b.length < 8000) F.err('STYLEFRAME_SUSPICIOUSLY_SMALL', f);
      if (!text.includes(f)) F.err('STYLEFRAME_NOT_REFERENCED_IN_DOC', f);
    }
  }
}

/** Exploración creativa (gate concepts): referencias con URL y fecha, keyframes renderizados por territorio × escena × ancho y storyboards.
 *  Controla PRESENCIA y forma verificable; NO juzga calidad ni originalidad (eso corresponde al titular y a la revisión humana). */
export function validateCreativeExploration(runDir, text, spec, F) {
  const rp = join(runDir, spec.referencesFile);
  if (!existsSync(rp)) F.err('EXPLORATION_REFERENCES_MISSING', spec.referencesFile);
  else {
    const r = readFileSync(rp, 'utf8');
    const urls = new Set((r.match(/https?:\/\/[^\s)|>\]]+/g) || []).map((u) => u.replace(/[.,;]+$/, '')));
    if (urls.size < spec.minReferences) F.err('EXPLORATION_REFERENCES_TOO_FEW', `${urls.size}<${spec.minReferences}`);
    if (!/20\d{2}-\d{2}-\d{2}/.test(r)) F.err('EXPLORATION_REFERENCES_NO_DATE');
  }
  const dir = join(runDir, spec.keyframesDir);
  const files = existsSync(dir) ? readdirSync(dir) : [];
  const seen = new Map();
  for (const f of files) {
    const m = /^kf-([a-z0-9]+)-([a-z0-9]+)-(\d+)\.png$/.exec(f); if (!m) continue;
    const [, terr, scene, w] = m; if (!seen.has(terr)) seen.set(terr, new Set()); seen.get(terr).add(`${scene}-${w}`);
    const b = readFileSync(join(dir, f)); const info = pngInfo(b);
    if (!info) F.err('EXPLORATION_KEYFRAME_NOT_VALID_PNG', f);
    else if (info.width < Number(w)) F.err('EXPLORATION_KEYFRAME_TOO_SMALL', `${f}: ${info.width}<${w}`);
    if (b.length < 8000) F.err('EXPLORATION_KEYFRAME_SUSPICIOUSLY_SMALL', f);
    if (!text.includes(f)) F.err('EXPLORATION_KEYFRAME_NOT_CITED', f);
  }
  const need = spec.scenes.flatMap((s) => spec.widths.map((w) => `${s}-${w}`));
  const complete = [...seen.entries()].filter(([, set]) => need.every((n) => set.has(n))).map(([k]) => k);
  if (complete.length < spec.minTerritories) F.err('EXPLORATION_KEYFRAMES_INCOMPLETE', `territorios completos=${complete.length}<${spec.minTerritories}; se exigen ${need.length} keyframes por territorio (kf-<territorio>-<escena>-<ancho>.png)`);
  const sbDir = join(runDir, spec.storyboardDir);
  const sb = existsSync(sbDir) ? readdirSync(sbDir).filter((f) => /^storyboard-.*\.png$/.test(f)) : [];
  if (sb.length < spec.minStoryboards) F.err('EXPLORATION_STORYBOARDS_MISSING', `${sb.length}<${spec.minStoryboards}`);
}

/** Capturas reales del sitio que corre (gate critique): PNG válidos, con su hash, del código actual, de árbol limpio y citadas por nombre. NO juzga su calidad. */
export function validateCaptures(runDir, text, spec, F, ctx) {
  const dir = join(runDir, spec.dir); const mp = join(dir, spec.manifest);
  if (!existsSync(mp)) { F.err('CAPTURES_MANIFEST_MISSING', `${spec.dir}/${spec.manifest} (ejecuta node v10/scripts/capture.mjs)`); return; }
  let m; try { m = JSON.parse(readFileSync(mp, 'utf8')); } catch { F.err('CAPTURES_MANIFEST_INVALID'); return; }
  if (m.schema !== 'lss-web-v10/captures/1' || !Array.isArray(m.shots)) { F.err('CAPTURES_MANIFEST_INVALID', 'forma'); return; }
  if (m.runId !== ctx.runId) F.err('CAPTURES_RUN_MISMATCH');
  if (Array.isArray(m.dirty) && m.dirty.length) F.err('CAPTURES_FROM_DIRTY_TREE', m.dirty.slice(0, 3).join(','));
  if (m.materialDigest !== ctx.mdHead) F.err('CAPTURES_STALE_AFTER_CODE_CHANGE', 'el código cambió después de capturar: vuelve a ejecutar capture.mjs');
  if (Array.isArray(m.horizontalOverflow) && m.horizontalOverflow.length) F.err('CAPTURE_HORIZONTAL_OVERFLOW', m.horizontalOverflow.slice(0, 3).join(','));
  if (m.shots.length < spec.minShots) F.err('CAPTURES_TOO_FEW', `${m.shots.length}<${spec.minShots}`);
  let cited = 0; const seenVp = new Set(); const citedVp = new Set();
  for (const s of m.shots) {
    const name = String(s.file || '');
    if (!name || name !== name.replace(/[\\/]/g, '') || !existsSync(join(dir, name))) { F.err('CAPTURE_FILE_MISSING', name); continue; }
    const b = readFileSync(join(dir, name)); const info = pngInfo(b);
    if (!info) { F.err('CAPTURE_NOT_VALID_PNG', name); continue; }
    if (sha256(b) !== s.sha256) F.err('CAPTURE_HASH_MISMATCH', name);
    if (b.length < 8000) F.err('CAPTURE_SUSPICIOUSLY_SMALL', name);
    seenVp.add(info.width);
    if (text.includes(name)) { cited++; citedVp.add(info.width); }
  }
  for (const w of spec.viewports) {
    if (![...seenVp].some((x) => x === w || x === w * 2)) F.err('CAPTURE_VIEWPORT_MISSING', String(w));
    else if (![...citedVp].some((x) => x === w || x === w * 2)) F.err('CAPTURE_VIEWPORT_NOT_REVIEWED', String(w));
  }
  if (cited < spec.minShots) F.err('CAPTURES_NOT_CITED_IN_DOC', `${cited}<${spec.minShots}`);
}

/** Inventario de activos: cada archivo multimedia del commit debe estar declarado con licencia, y el hash debe coincidir. */
export function validateAssets(root, commit, buf, spec, F) {
  let j; try { j = JSON.parse(buf.toString('utf8')); } catch { F.err('ASSETS_JSON_INVALID'); return; }
  const list = Array.isArray(j) ? j : j.assets;
  if (!Array.isArray(list)) { F.err('ASSETS_JSON_INVALID', 'assets'); return; }
  const exts = new Set(spec.mediaExt);
  const actual = git(root, ['ls-tree', '-r', '--name-only', '-z', commit, '--', ...spec.inventoryDirs]).stdout.split('\0').filter(Boolean)
    .filter((p) => exts.has(p.split('.').pop().toLowerCase()));
  const declared = new Map(list.map((a) => [a.path, a]));
  for (const p of actual) {
    const a = declared.get(p);
    if (!a) { F.err('ASSET_UNDECLARED', p); continue; }
    const r = git(root, ['show', `${commit}:${p}`], { encoding: 'buffer' });
    if (sha256(r.stdout) !== a.sha256) F.err('ASSET_HASH_MISMATCH', p);
    if (!spec.allowedLicenses.includes(a.license)) F.err('ASSET_LICENSE_NOT_ALLOWED', `${p}: ${a.license}`);
    if (typeof a.origin !== 'string' || a.origin.trim().length < 5) F.err('ASSET_ORIGIN_MISSING', p);
    if (typeof a.proof !== 'string' || a.proof.trim().length < 5) F.err('ASSET_LICENSE_PROOF_MISSING', p);
  }
  for (const p of declared.keys()) if (!actual.includes(p)) F.err('ASSET_DECLARED_BUT_ABSENT', p);
}

const RISK = ['low', 'medium', 'high', 'critical'];
const RISK_ES = { bajo: 'low', medio: 'medium', alto: 'high', critico: 'critical', crítico: 'critical' };
export const riskIndex = (r) => RISK.indexOf(r);

export function declaredRisk(text) {
  const m = text.match(/^\s*[*_]*riesgo[*_]*\s*[:：]\s*[*_]*\s*(bajo|medio|alto|cr[ií]tico|low|medium|high|critical)/im);
  if (!m) return null;
  const v = m[1].toLowerCase(); return RISK_ES[v] || v;
}

/** Piso de modo y de riesgo calculados a partir del diff REAL contra la base, no de lo que declare el manifiesto. */
export function classifyChange(contract, files) {
  const f = files.filter((x) => !/^v10\/runs\//.test(x.path));
  const lines = f.reduce((s, x) => s + x.added + x.deleted, 0);
  const A = (re) => f.filter((x) => x.status === 'A' && re.test(x.path)).length;
  const nf = contract.modeFloor.newBuildIf;
  let mode = 'hotfix'; const reasons = [];
  const forbid = contract.modeFloor.hotfixForbidTouch.map((r) => new RegExp(r));
  if (f.length > contract.modeFloor.hotfixMax.files) { mode = 'revision'; reasons.push(`archivos=${f.length}`); }
  if (lines > contract.modeFloor.hotfixMax.changedLines) { mode = 'revision'; reasons.push(`líneas=${lines}`); }
  if (f.some((x) => forbid.some((r) => r.test(x.path)))) { mode = 'revision'; reasons.push('toca rutas sensibles'); }
  if (A(/^(app\/.*page\.tsx|src\/pages\/.*\.(astro|md|mdx))$/) >= nf.newRoutePages || A(/^(src\/)?components\//) >= nf.newComponentFiles || A(/^public\/.*\.(png|jpe?g|webp|avif|svg|mp4|webm|glb)$/i) >= nf.newPublicMedia) { mode = 'new-build'; reasons.push('rutas/componentes/activos nuevos'); }
  let risk = 'low';
  for (const lvl of ['critical', 'high', 'medium']) {
    const res = (contract.riskFloorByPath[lvl] || []).map((r) => new RegExp(r));
    if (f.some((x) => res.some((r) => r.test(x.path)))) { risk = lvl; break; }
  }
  return { modeFloor: mode, riskFloor: risk, reasons, files: f.length, lines };
}
