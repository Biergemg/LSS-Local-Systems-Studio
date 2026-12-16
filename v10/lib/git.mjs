// LSS WEB V10 — acceso a Git y política de "árbol material".
// Identidad de un release = digest del árbol MATERIAL (todo lo versionado salvo archivos generados y expedientes),
// no el hash del commit: así agregar aprobaciones/expedientes no invalida lo aprobado, pero cualquier cambio de código sí.
import { run, sha256 } from './util.mjs';

export function git(root, args, opts = {}) {
  const r = run('git', args, { cwd: root, ...opts });
  if (r.status !== 0 && !opts.allowFail) throw new Error(`git ${args.join(' ')} falló: ${r.stderr.trim()}`);
  return r;
}
export const head = (root) => git(root, ['rev-parse', 'HEAD']).stdout.trim();
export const resolveCommit = (root, ref) => {
  const r = git(root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { allowFail: true });
  return r.status === 0 ? r.stdout.trim() : null;
};
export const isAncestor = (root, a, b) => git(root, ['merge-base', '--is-ancestor', a, b], { allowFail: true }).status === 0;
export const mergeBase = (root, a, b) => {
  const r = git(root, ['merge-base', a, b], { allowFail: true });
  return r.status === 0 ? r.stdout.trim() : null;
};
export const commitTimeMs = (root, c) => Number(git(root, ['show', '-s', '--format=%ct', c]).stdout.trim()) * 1000;

/** Rutas que NO forman parte del árbol material (generadas o expedientes de ejecución). */
export const GENERATED = [/^v10\/runs\//, /^v10\/evidence\//, /^\.ai-context\//, /\.tsbuildinfo$/, /^next-env\.d\.ts$/];
export const isGenerated = (p) => GENERATED.some((r) => r.test(p));

export function materialDigest(root, commit) {
  const out = git(root, ['ls-tree', '-r', '-z', '--full-tree', commit]).stdout;
  const lines = out.split('\0').filter(Boolean).map((l) => {
    const [meta, path] = l.split('\t');
    const [mode, , sha] = meta.split(' ');
    return { mode, sha, path };
  }).filter((e) => !isGenerated(e.path)).map((e) => `${e.mode} ${e.sha} ${e.path}`).sort();
  return { digest: sha256(lines.join('\n')), files: lines.length };
}

/** Archivos materiales con cambios sin confirmar (rastreados modificados o no rastreados no ignorados). */
export function dirtyMaterial(root) {
  const tracked = git(root, ['diff', '--name-only', '-z', 'HEAD']).stdout.split('\0').filter(Boolean);
  const untracked = git(root, ['ls-files', '--others', '--exclude-standard', '-z']).stdout.split('\0').filter(Boolean);
  return [...new Set([...tracked, ...untracked])].filter((p) => !isGenerated(p));
}

export function blobText(root, commit, path) {
  const r = git(root, ['show', `${commit}:${path}`], { allowFail: true });
  return r.status === 0 ? r.stdout : null;
}
export const blobDigest = (root, commit, path) => {
  const t = blobText(root, commit, path);
  return t === null ? null : sha256(t.replace(/\r\n/g, '\n'));
};

/** Cambios entre base y commit: [{path, added, deleted, status}] */
export function changedFiles(root, base, commit) {
  const num = git(root, ['diff', '--numstat', '-z', '--no-renames', `${base}..${commit}`]).stdout.split('\0').filter(Boolean);
  const st = git(root, ['diff', '--name-status', '-z', '--no-renames', `${base}..${commit}`]).stdout.split('\0').filter(Boolean);
  const status = {};
  for (let i = 0; i + 1 < st.length; i += 2) status[st[i + 1]] = st[i];
  return num.map((l) => {
    const [a, d, ...p] = l.split('\t');
    const path = p.join('\t');
    return { path, added: a === '-' ? 0 : Number(a), deleted: d === '-' ? 0 : Number(d), binary: a === '-', status: status[path] || 'M' };
  });
}
