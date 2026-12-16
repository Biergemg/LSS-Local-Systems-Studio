// LSS WEB V10 — PREFLIGHT DE SKILLS ESPECIALIZADAS (bloqueo programático, falla cerrado).
// Antes de crear un cliente (new-client.mjs) o un expediente (init-run.mjs) las 10 skills obligatorias deben existir con SKILL.md real,
// frontmatter coherente y sha256 APROBADO en v10/skills/approved-sources.json. Nada se descarga sin fuente aprobada:
//   · solo `source.commit` fijado (nunca ramas ni "latest") y solo los archivos del manifiesto, cada uno con su sha256;
//   · solo extensiones .md/.json/.txt, sin symlinks, sin ejecutables, con la licencia declarada presente;
//   · no se ejecuta nada de lo descargado, ni curl|sh, ni npx, ni actualizaciones automáticas; no se sobrescribe una copia existente.
// Sin fuente aprobada o sin red → SKILL_SOURCE_REVIEW_REQUIRED con URLs candidatas (NO aprobadas): un humano revisa y edita approved-sources.json.
// Alcance honesto: verifica integridad frente a hashes fijados; no audita el contenido semántico de la skill ni demuestra su calidad.
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { join, dirname, resolve, relative, isAbsolute, posix } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { createHash } from 'node:crypto';

export const APPROVED_SCHEMA = 'lss-web-v10/approved-sources/1';
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const lf = (b) => Buffer.from(b.toString('utf8').replace(/\r\n/g, '\n'));
const frontName = (text) => { const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text); const r = m && /^name:\s*(.+)$/m.exec(m[1]); return r ? r[1].trim().replace(/^["']|["']$/g, '') : null; };
const SAFE_REL = (p) => typeof p === 'string' && p.length > 0 && !p.startsWith('/') && !p.includes('\\') && !p.split('/').some((s) => s === '..' || s === '' || s === '.') && !/^[a-zA-Z]:/.test(p);

export function loadApproved(root) {
  const p = join(root, 'v10', 'skills', 'approved-sources.json');
  if (!existsSync(p)) return { error: 'APPROVED_SOURCES_MISSING' };
  let a; try { a = JSON.parse(readFileSync(p, 'utf8')); } catch { return { error: 'APPROVED_SOURCES_UNREADABLE' }; }
  if (a.schema !== APPROVED_SCHEMA || !Array.isArray(a.requiredSkills) || !a.requiredSkills.length || !a.skills) return { error: 'APPROVED_SOURCES_SCHEMA' };
  for (const s of a.requiredSkills) if (!Array.isArray(a.skills[s]?.acceptedSkillSha256) || !a.skills[s].acceptedSkillSha256.length) return { error: `APPROVED_SOURCES_NO_HASH:${s}` };
  return { approved: a };
}

/** Raíces de descubrimiento por ruta de agente. `home` es inyectable (pruebas); por defecto V10_SKILLS_HOME o el home real. */
export function routeRoots({ root, home }) {
  return {
    claude: [join(home, '.claude', 'skills'), join(root, '.claude', 'skills')],
    codex: [join(home, '.agents', 'skills'), join(home, '.codex', 'skills'), join(root, '.agents', 'skills')],
  };
}
export const defaultHome = () => process.env.V10_SKILLS_HOME || homedir();

function walkFiles(dir, base = dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name); const rel = relative(base, p).split('\\').join('/');
    if (e.isSymbolicLink()) out.push({ rel, symlink: true });
    else if (e.isDirectory()) out.push(...walkFiles(p, base));
    else out.push({ rel, abs: p });
  }
  return out;
}

/** Inspecciona una copia instalada. Devuelve { sha, findings:[código…] }. */
function inspectCopy(dir, skill, def) {
  const findings = []; const st = lstatSync(dir);
  if (st.isSymbolicLink()) return { findings: ['SKILL_SYMLINK'] };
  const md = join(dir, 'SKILL.md');
  if (!existsSync(md) || lstatSync(md).isSymbolicLink() || !lstatSync(md).isFile()) return { findings: ['SKILL_MD_MISSING'] };
  const bytes = readFileSync(md); const sha = sha256(bytes);
  if (frontName(bytes.toString('utf8')) !== skill) findings.push('SKILL_NAME_MISMATCH');
  if (!def.acceptedSkillSha256.includes(sha)) findings.push('SKILL_HASH_NOT_APPROVED');
  if (def.source) { // fuente aprobada con manifiesto: archivos exactos, sin scripts ni symlinks
    const manifest = new Map(def.source.files.map((f) => [f.path, f])); const seen = new Set();
    for (const f of walkFiles(dir)) {
      if (f.symlink) { findings.push(`SKILL_SYMLINK_FILE:${f.rel}`); continue; }
      const m = manifest.get(f.rel);
      if (!m) { findings.push(`SKILL_UNEXPECTED_FILE:${f.rel}`); continue; }
      seen.add(f.rel);
      if (sha256(lf(readFileSync(f.abs))) !== m.sha256) findings.push(`SKILL_FILE_ALTERED:${f.rel}`);
    }
    for (const p of manifest.keys()) if (!seen.has(p)) findings.push(`SKILL_FILE_MISSING:${p}`);
  }
  return { sha, findings };
}

/**
 * check: devuelve { ok, skills:[{skill,status,detail:[…],copies:[…]}], problems:[…] }.
 * agent: any (≥1 ruta válida) | both | claude | codex. Cualquier copia presente en las rutas consideradas debe estar íntegra y aprobada.
 */
export function checkSkills({ root, home = defaultHome(), agent = 'any' }) {
  const { approved, error } = loadApproved(root);
  if (error) return { ok: false, skills: [], problems: [error] };
  const routes = routeRoots({ root, home }); const considered = agent === 'claude' ? ['claude'] : agent === 'codex' ? ['codex'] : ['claude', 'codex'];
  const skills = []; const problems = [];
  for (const skill of approved.requiredSkills) {
    const def = approved.skills[skill]; const detail = []; const copies = []; const routeOk = {};
    for (const route of considered) {
      let clean = 0; const shas = new Set();
      for (const base of routes[route]) {
        const dir = join(base, skill); if (!existsSync(dir) && !(() => { try { return lstatSync(dir).isSymbolicLink(); } catch { return false; } })()) continue;
        const r = inspectCopy(dir, skill, def); copies.push({ route, dir, sha256: r.sha || null });
        if (r.findings.length) for (const f of r.findings) detail.push(`${f} (${dir})`); else { clean++; shas.add(r.sha); }
      }
      if (shas.size > 1) detail.push(`SKILL_COLLISION: ${route} contiene copias con SKILL.md distintos`);
      routeOk[route] = clean > 0 && shas.size === 1;
    }
    const present = considered.filter((r) => routeOk[r]);
    const enough = agent === 'any' ? present.length > 0 : considered.every((r) => routeOk[r]);
    if (!enough && !copies.length) detail.push(`SKILL_MISSING (rutas ${considered.join('+')})`);
    else if (!enough && !detail.length) detail.push(`SKILL_MISSING_IN_ROUTE: ${considered.filter((r) => !routeOk[r]).join(', ')}`);
    const ok = enough && !detail.length;
    skills.push({ skill, status: ok ? 'OK' : 'FAIL', detail, copies, routeOk });
    if (!ok) problems.push(...detail.map((d) => `${skill}: ${d}`));
  }
  return { ok: !problems.length, skills, problems };
}

/* ---------- Proveedores de fuente (inyectables) ---------- */
const GH_HOSTS = ['raw.githubusercontent.com', 'api.github.com'];
const SAFE_REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/; const SHA40 = /^[0-9a-f]{40}$/;
/** Proveedor GitHub: árbol vía API y contenido vía raw, ambos sobre el commit fijado. Sin credenciales ni datos del proyecto en las peticiones. */
export function githubProvider({ fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const get = async (url) => {
    if (!GH_HOSTS.includes(new URL(url).hostname)) throw new Error('HOST_NOT_ALLOWED');
    const res = await fetchImpl(url, { headers: { 'User-Agent': 'v10-skills-preflight', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(timeoutMs), redirect: 'error' });
    if (!res.ok) throw new Error(`HTTP_${res.status}`); return res;
  };
  return {
    name: 'github',
    async listTree(repo, commit, path) {
      const r = await (await get(`https://api.github.com/repos/${repo}/git/trees/${commit}?recursive=1`)).json();
      if (r.truncated) throw new Error('TREE_TRUNCATED');
      return r.tree.filter((t) => t.path.startsWith(path + '/')).map((t) => ({ path: t.path.slice(path.length + 1), type: t.type === 'blob' ? 'file' : t.type, mode: t.mode }));
    },
    async getFile(repo, commit, path) { return Buffer.from(await (await get(`https://raw.githubusercontent.com/${repo}/${commit}/${path}`)).arrayBuffer()); },
  };
}
/** Proveedor sin red: falla de inmediato. Se activa con V10_SKILLS_OFFLINE=1 (pruebas); conserva el bloqueo fail-closed y nunca descarga nada. */
export function offlineProvider() {
  const fail = async () => { throw new Error('HTTP_OFFLINE: V10_SKILLS_OFFLINE=1, sin red'); };
  return { name: 'offline', listTree: fail, getFile: fail };
}
export const defaultProvider = () => (process.env.V10_SKILLS_OFFLINE === '1' ? offlineProvider() : githubProvider());

/** Proveedor de fixture local para pruebas offline: <dir>/<owner>/<repo>/<commit>/<path…>. Los symlinks se reportan con mode 120000. */
export function fixtureProvider(dir) {
  const base = (repo, commit) => join(resolve(dir), ...repo.split('/'), commit);
  return {
    name: 'fixture',
    async listTree(repo, commit, path) {
      const d = join(base(repo, commit), ...path.split('/')); if (!existsSync(d)) throw new Error('FIXTURE_PATH_MISSING');
      const out = []; const walk = (cur) => { for (const e of readdirSync(cur, { withFileTypes: true })) { const p = join(cur, e.name); const rel = relative(d, p).split('\\').join('/');
        if (e.isSymbolicLink()) out.push({ path: rel, type: 'file', mode: '120000' }); else if (e.isDirectory()) walk(p); else out.push({ path: rel, type: 'file', mode: '100644' }); } };
      walk(d); return out;
    },
    async getFile(repo, commit, path) { const p = join(base(repo, commit), ...path.split('/')); if (!existsSync(p)) throw new Error('FIXTURE_FILE_MISSING'); return readFileSync(p); },
  };
}

/** Descarga a un directorio temporal VACÍO y revisa todo antes de tocar el destino. Lanza Error con código estable si algo no cuadra. */
async function stageApproved(skill, def, provider) {
  const s = def.source;
  if (!s || s.type !== 'github' || !SAFE_REPO.test(s.repo) || !SHA40.test(s.commit) || !SAFE_REL(s.path) || !Array.isArray(s.files) || !s.files.length) throw new Error('SOURCE_NOT_PINNED');
  const tree = await provider.listTree(s.repo, s.commit, s.path);
  const manifest = new Map(s.files.map((f) => [f.path, f]));
  for (const t of tree) {
    if (t.type !== 'file') continue; // los directorios no llevan contenido
    if (t.mode === '120000') throw new Error(`SYMLINK_IN_SOURCE:${t.path}`);
    if (t.mode !== '100644') throw new Error(`NON_REGULAR_FILE:${t.path}:${t.mode}`);
    if (!manifest.has(t.path)) throw new Error(`UNEXPECTED_FILE:${t.path}`);
  }
  const have = new Set(tree.filter((t) => t.type === 'file').map((t) => t.path));
  const allowed = new Set(['.md', '.json', '.txt']);
  const stage = mkdtempSync(join(tmpdir(), `v10-skill-${skill}-`)); const dest = join(stage, skill); mkdirSync(dest);
  try {
    for (const f of s.files) {
      if (!SAFE_REL(f.path)) throw new Error(`UNSAFE_PATH:${f.path}`);
      const ext = posix.extname(f.path).toLowerCase(); if (!allowed.has(ext)) throw new Error(`EXTENSION_NOT_ALLOWED:${f.path}`);
      if (!have.has(f.path)) throw new Error(`FILE_MISSING_IN_SOURCE:${f.path}`);
      const buf = await provider.getFile(s.repo, s.commit, `${s.path}/${f.path}`);
      if (sha256(lf(buf)) !== f.sha256) throw new Error(`FILE_HASH_MISMATCH:${f.path}`);
      const to = join(dest, ...f.path.split('/')); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, buf);
    }
    const md = readFileSync(join(dest, 'SKILL.md'));
    if (!def.acceptedSkillSha256.includes(sha256(md))) throw new Error('SKILL_HASH_NOT_APPROVED');
    if (frontName(md.toString('utf8')) !== skill) throw new Error('SKILL_NAME_MISMATCH');
    if (s.licenseFile && !existsSync(join(dest, s.licenseFile))) throw new Error('LICENSE_FILE_MISSING');
    if (!s.license) throw new Error('LICENSE_NOT_DECLARED');
    return { stage, dest };
  } catch (e) { rmSync(stage, { recursive: true, force: true }); throw e; }
}

/**
 * ensure: instala SOLO lo que falta y tiene fuente aprobada; nunca sobrescribe ni repara copias alteradas/en colisión.
 * Devuelve { ok, installed:[…], reviewRequired:[{skill,reason,candidateUrls}], check }.
 */
export async function ensureSkills({ root, home = defaultHome(), agent = 'any', provider = defaultProvider() }) {
  const first = checkSkills({ root, home, agent }); const installed = []; const reviewRequired = []; const blocked = [];
  if (first.ok || !first.skills.length) return { ok: first.ok, installed, reviewRequired, blocked, check: first };
  const { approved } = loadApproved(root);
  for (const r of first.skills.filter((x) => x.status === 'FAIL')) {
    const onlyMissing = r.detail.every((d) => d.startsWith('SKILL_MISSING'));
    if (!onlyMissing) { blocked.push({ skill: r.skill, reason: 'ALTERED_OR_COLLISION: no se repara automáticamente; revisa y retira o aprueba la copia', detail: r.detail }); continue; }
    const def = approved.skills[r.skill];
    if (!def.source) { reviewRequired.push({ skill: r.skill, reason: 'NO_APPROVED_SOURCE', candidateUrls: def.candidateUrls || [] }); continue; }
    let st;
    try { st = await stageApproved(r.skill, def, provider); }
    catch (e) { reviewRequired.push({ skill: r.skill, reason: /^HTTP_|fetch|ENOTFOUND|ECONN|timeout|abort|network|EAI_AGAIN|FIXTURE_/i.test(e.message) || /^HTTP_|TREE_TRUNCATED/.test(e.message) ? `SOURCE_UNREACHABLE: ${e.message}` : `SOURCE_REJECTED: ${e.message}`, candidateUrls: [`https://github.com/${def.source.repo}/tree/${def.source.commit}/${def.source.path}`] }); continue; }
    try {
      const routes = routeRoots({ root, home }); const targets = (agent === 'claude' ? ['claude'] : agent === 'codex' ? ['codex'] : ['claude', 'codex']).map((x) => routes[x][0]);
      for (const base of new Set(targets)) { const to = join(base, r.skill); if (existsSync(to)) continue; mkdirSync(base, { recursive: true }); cpSync(st.dest, to, { recursive: true, errorOnExist: true, force: false }); installed.push(to); }
    } finally { rmSync(st.stage, { recursive: true, force: true }); }
  }
  const check = checkSkills({ root, home, agent });
  return { ok: check.ok && !reviewRequired.length && !blocked.length, installed, reviewRequired, blocked, check };
}

/** Formatea un resultado para consola. */
export function renderCheck(c) {
  const lines = c.skills.map((s) => `${s.status === 'OK' ? 'OK  ' : 'FAIL'} ${s.skill}${s.detail.length ? '\n       ' + s.detail.join('\n       ') : ''}`);
  if (!c.skills.length) lines.push(...c.problems.map((p) => `FAIL ${p}`));
  return lines.join('\n');
}

/** Texto de revisión humana para fuentes sin aprobar / inalcanzables / copias alteradas. */
export function renderEnsure(e) {
  const out = [];
  for (const r of e.reviewRequired) out.push(`SKILL_SOURCE_REVIEW_REQUIRED: ${r.skill} — ${r.reason}\n       Candidatas (NO aprobadas; busca en la web, revisa la fuente y autoriza repo+commit+sha256 en v10/skills/approved-sources.json): ${(r.candidateUrls || []).join(' , ') || 'ninguna'}`);
  for (const b of e.blocked) out.push(`SKILL_REPAIR_REFUSED: ${b.skill} — ${b.reason}`);
  return out.join('\n');
}

/**
 * Guarda para scripts que crean carpetas. Devuelve null si todo está bien; si no, el texto de error y el código de salida:
 * el script debe abortar SIN efectos (ni carpetas ni expediente). ensure=true intenta instalar solo desde fuentes aprobadas.
 */
export async function requireSkills({ root, home, agent = 'both', ensure = true, provider = defaultProvider() }) {
  let c = checkSkills({ root, home, agent }); let extra = ''; let code = 1;
  if (!c.ok && ensure) { const e = await ensureSkills({ root, home, agent, provider }); c = e.check; extra = renderEnsure(e); if (e.reviewRequired.length) code = 3; if (e.installed.length) extra = `Instaladas: ${e.installed.join(', ')}\n` + extra; }
  if (c.ok) return null;
  const hint = ensure ? '' : '\nIntenta: node v10/scripts/skills-preflight.mjs --ensure (solo instala fuentes aprobadas con commit y hashes fijados).';
  return { code, text: `BLOCKED: SKILLS_PREFLIGHT_FAILED — faltan o difieren skills obligatorias; no se creó ninguna carpeta ni expediente.\n${renderCheck(c)}${extra ? '\n' + extra : ''}${hint}` };
}
