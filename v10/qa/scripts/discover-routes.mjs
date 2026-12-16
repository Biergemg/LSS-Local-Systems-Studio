// LSS WEB V10 — descubre las rutas REALES del sitio construido. El QA audita lo que existe, no una lista escrita a mano.
// Escribe datos crudos (routes.json). Falla si falta la raíz, si faltan rutas que el proyecto exige o si hay más rutas de las que el tope permite auditar.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { resolveSite, listPages } from './lib/site.mjs';

const argv = process.argv.slice(2);
const out = argv[argv.indexOf('--out') + 1];
if (!out) { console.error('Uso: node discover-routes.mjs --out <routes.json>'); process.exit(2); }
const HARD_CAP = 40;
let site; try { site = resolveSite(resolve(process.cwd())); } catch (e) { console.error('ROUTES FAIL: ' + e.message); process.exit(1); }
const routes = [...listPages(site).keys()].sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.split('/').length - b.split('/').length || a.localeCompare(b)));
const r = site.project.routes || {}; const errors = [];
const cap = Math.min(Number(r.maxAudit) || 24, HARD_CAP);
if (!routes.length) errors.push('no se encontraron páginas HTML');
if (!routes.includes('/')) errors.push('falta la ruta raíz "/"');
for (const req of r.require || ['/']) if (!routes.includes(req)) errors.push(`ruta exigida por el proyecto no existe en el sitio construido: ${req}`);
if (routes.length > cap) errors.push(`hay ${routes.length} rutas y el tope de auditoría es ${cap}; la cobertura nunca se recorta (sube project.routes.maxAudit, máximo ${HARD_CAP}, o reduce el sitio)`);
const lh = (r.lighthouse || []).length ? r.lighthouse : routes.slice(0, 3);
for (const u of lh) if (!routes.includes(u)) errors.push(`ruta de Lighthouse inexistente: ${u}`);
if (!lh.includes('/')) errors.push('Lighthouse debe medir la raíz "/"');
if (errors.length) { console.error('ROUTES FAIL\n' + errors.join('\n')); process.exit(1); }
writeFileSync(out, JSON.stringify({ schema: 'lss-web-v10/routes/1', source: site.kind, project: site.project.slug || site.project.name, routes, lighthouse: [...new Set(lh)].slice(0, 4) }, null, 2) + '\n');
console.log(`ROUTES OK: ${routes.length} rutas (${site.kind}): ${routes.join(', ')}`);
