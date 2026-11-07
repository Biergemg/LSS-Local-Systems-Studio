// LSS WEB V10 — validación OFFLINE de enlaces sobre el HTML estático generado por `next build`.
// Verifica: rutas internas existentes, anclas (#id) presentes en la página destino, activos /_next/static existentes,
// protocolos permitidos y esquemas peligrosos. No hace peticiones de red (determinista); la alcanzabilidad externa no se afirma.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';

const root = resolve(process.cwd());
const appDir = join(root, '.next', 'server', 'app');
if (!existsSync(appDir)) { console.error('LINKS FAIL: falta .next/server/app (¿se ejecutó el build?)'); process.exit(1); }
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const htmlFiles = walk(appDir).filter((f) => f.endsWith('.html') && !/(_global-error|_not-found)/.test(f));
const routeOf = (f) => { const r = relative(appDir, f).replace(/\\/g, '/').replace(/\.html$/, ''); return r === 'index' ? '/' : '/' + r; };
const pages = new Map(htmlFiles.map((f) => [routeOf(f), readFileSync(f, 'utf8')]));
const staticRoutes = new Set(['/robots.txt', '/sitemap.xml', '/favicon.ico']);
const publicDir = join(root, 'public');
if (existsSync(publicDir)) for (const f of walk(publicDir)) staticRoutes.add('/' + relative(publicDir, f).replace(/\\/g, '/'));
const errors = []; let internal = 0, external = 0;
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
for (const [route, html] of pages) {
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const raw = m[1].replace(/&amp;/g, '&');
    if (/^(javascript|data|vbscript):/i.test(raw)) { errors.push(`${route}: esquema peligroso ${raw.slice(0, 40)}`); continue; }
    if (/^(mailto:|tel:)/i.test(raw)) { external++; continue; }
    if (/^https?:\/\//i.test(raw)) { external++; if (/^http:\/\//i.test(raw)) errors.push(`${route}: enlace sin TLS ${raw.slice(0, 60)}`); try { new URL(raw); } catch { errors.push(`${route}: URL inválida ${raw.slice(0, 60)}`); } continue; }
    internal++;
    const u = new URL(raw, 'http://x' + route); const path = decodeURIComponent(u.pathname).replace(/\/$/, '') || '/';
    if (path.startsWith('/_next/')) { const p = join(root, '.next', path.replace('/_next/', '')); if (!existsSync(p) || !statSync(p).isFile()) errors.push(`${route}: activo inexistente ${path}`); continue; }
    if (!pages.has(path) && !staticRoutes.has(path)) { errors.push(`${route}: ruta interna inexistente ${path}`); continue; }
    if (u.hash && u.hash.length > 1 && pages.has(path) && !ids(pages.get(path)).has(decodeURIComponent(u.hash.slice(1)))) errors.push(`${route}: ancla inexistente ${path}${u.hash}`);
  }
}
if (!pages.size) errors.push('no se encontraron páginas HTML');
if (errors.length) { console.error('LINKS FAIL\n' + [...new Set(errors)].join('\n')); process.exit(1); }
console.log(`LINKS OK: ${pages.size} páginas, ${internal} enlaces/recursos internos, ${external} externos (sin petición de red)`);
