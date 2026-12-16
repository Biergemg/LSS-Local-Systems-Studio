// LSS WEB V10 — validación OFFLINE de enlaces sobre el HTML del sitio construido (estático o Next), sin rutas propias de ningún cliente.
// Verifica: rutas internas existentes, anclas (#id) presentes en la página destino, activos existentes, protocolos permitidos y esquemas peligrosos.
// No hace peticiones de red (determinista); la alcanzabilidad externa no se afirma.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { resolveSite, listPages, listAssets, nextAssetPath, isFile } from './lib/site.mjs';

let site; try { site = resolveSite(resolve(process.cwd())); } catch (e) { console.error('LINKS FAIL: ' + e.message); process.exit(1); }
const pageFiles = listPages(site);
const pages = new Map([...pageFiles].map(([route, f]) => [route, readFileSync(f, 'utf8')]));
const staticRoutes = new Set(['/robots.txt', '/sitemap.xml', '/favicon.ico', ...listAssets(site)]);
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
    if (path.startsWith('/_next/')) { if (!isFile(nextAssetPath(site, path))) errors.push(`${route}: activo inexistente ${path}`); continue; }
    if (!pages.has(path) && !staticRoutes.has(path) && !staticRoutes.has(decodeURIComponent(u.pathname))) { errors.push(`${route}: ruta interna inexistente ${path}`); continue; }
    if (u.hash && u.hash.length > 1 && pages.has(path) && !ids(pages.get(path)).has(decodeURIComponent(u.hash.slice(1)))) errors.push(`${route}: ancla inexistente ${path}${u.hash}`);
  }
}
if (!pages.size) errors.push('no se encontraron páginas HTML');
if (errors.length) { console.error('LINKS FAIL\n' + [...new Set(errors)].join('\n')); process.exit(1); }
console.log(`LINKS OK: ${pages.size} páginas, ${internal} enlaces/recursos internos, ${external} externos (sin petición de red)`);
