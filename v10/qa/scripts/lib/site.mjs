// LSS WEB V10 — resolución del sitio CONSTRUIDO de cualquier proyecto. Nada aquí conoce rutas de un cliente concreto.
// Dos formas de salida: estática (carpeta de HTML, p. ej. `out/` de `next build` con output:'export') o servidor Next (`.next/server/app`).
// La configuración propia de cada proyecto vive en `v10/project.json` (no en el QA protegido).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';

export function readProject(root) {
  const p = join(root, 'v10', 'project.json');
  if (!existsSync(p)) throw new Error('PROJECT_JSON_MISSING: falta v10/project.json (lo crea new-client o se copia de v10/templates/site/v10/project.json)');
  let j; try { j = JSON.parse(readFileSync(p, 'utf8')); } catch { throw new Error('PROJECT_JSON_INVALID'); }
  if (j.schema !== 'lss-web-v10/project/1') throw new Error('PROJECT_JSON_SCHEMA');
  return j;
}

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const SKIP = /(^|\/)(404|_not-found|_global-error|500)(\.html|\/index\.html)?$/;

/** @returns {{kind:'static'|'next', dir:string, project:object, root:string}} */
export function resolveSite(root) {
  const project = readProject(root);
  const want = project.build?.serve || 'auto';
  const outDir = resolve(root, project.build?.dir || 'out');
  if (want !== 'next' && existsSync(join(outDir, 'index.html'))) return { kind: 'static', dir: outDir, project, root };
  const nextApp = join(root, '.next', 'server', 'app');
  if (want !== 'static' && existsSync(nextApp)) return { kind: 'next', dir: nextApp, project, root };
  throw new Error(`SITE_NOT_BUILT: no existe ${project.build?.dir || 'out'}/index.html ni .next/server/app (ejecuta npm run build)`);
}

/** Mapa ruta → archivo HTML. Las rutas no llevan barra final salvo la raíz. */
export function listPages(site) {
  const pages = new Map();
  for (const f of walk(site.dir)) {
    if (!f.endsWith('.html')) continue;
    let r = relative(site.dir, f).replace(/\\/g, '/');
    if (SKIP.test(r) || r.startsWith('_next/')) continue;
    r = r.replace(/\.html$/, '').replace(/(^|\/)index$/, '');
    pages.set('/' + r.replace(/\/$/, ''), f);
  }
  return pages;
}

/** Archivos servibles (rutas del sitio) además de las páginas: activos y estáticos de public/. */
export function listAssets(site) {
  const out = new Set();
  if (site.kind === 'static') for (const f of walk(site.dir)) out.add('/' + relative(site.dir, f).replace(/\\/g, '/'));
  const pub = join(site.root, 'public');
  if (existsSync(pub)) for (const f of walk(pub)) out.add('/' + relative(pub, f).replace(/\\/g, '/'));
  return out;
}

/** Ubicación en disco de un activo `/_next/...` según la forma de salida. */
export function nextAssetPath(site, urlPath) {
  return site.kind === 'static' ? join(site.dir, urlPath) : join(site.root, '.next', urlPath.replace('/_next/', ''));
}
export const isFile = (p) => existsSync(p) && statSync(p).isFile();
