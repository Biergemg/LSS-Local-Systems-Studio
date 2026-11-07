// LSS WEB V10 — validadores estructurales y de consistencia cruzada. Verifican FORMA y coherencia verificable,
// NUNCA veracidad del contenido (eso exige juicio humano: gates creativos/revisión/aprobación).
import { deflateSync } from 'node:zlib';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, isoOk } from './util.mjs';
import { git, blobText } from './git.mjs';

const PLACEHOLDER = /(REPLACE|TODO\b|TBD\b|FIXME|lorem ipsum|pendiente de redactar|PLACEHOLDER|completar aqu[ií]|<[^>]*(nombre|completar|insertar)[^>]*>)/i;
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
  if (A(/^app\/.*page\.tsx$/) >= nf.newRoutePages || A(/^components\//) >= nf.newComponentFiles || A(/^public\/.*\.(png|jpe?g|webp|avif|svg|mp4|webm|glb)$/i) >= nf.newPublicMedia) { mode = 'new-build'; reasons.push('rutas/componentes/activos nuevos'); }
  let risk = 'low';
  for (const lvl of ['critical', 'high', 'medium']) {
    const res = (contract.riskFloorByPath[lvl] || []).map((r) => new RegExp(r));
    if (f.some((x) => res.some((r) => r.test(x.path)))) { risk = lvl; break; }
  }
  return { modeFloor: mode, riskFloor: risk, reasons, files: f.length, lines };
}
