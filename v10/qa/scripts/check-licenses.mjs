// LSS WEB V10 — inventario de licencias de dependencias de PRODUCCIÓN a partir de package-lock.json.
// Las licencias fuera de la lista permitida solo pasan con una excepción revisada por un humano (v10/qa/license-exceptions.json:
// {package, license, rationale, reviewedBy, reviewedAt}). Una excepción sin `reviewedBy` no cuenta. Esto NO es asesoría legal.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const ALLOW = new Set(['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'BlueOak-1.0.0', 'CC0-1.0', 'Unlicense', 'Python-2.0', 'CC-BY-4.0']);
const excPath = join(root, 'v10', 'qa', 'license-exceptions.json');
const exceptions = existsSync(excPath) ? JSON.parse(readFileSync(excPath, 'utf8')).exceptions || [] : [];
const reviewed = new Map(exceptions.filter((e) => e.reviewedBy && e.reviewedAt && e.rationale).map((e) => [e.package, e.license]));
const ok = (expr) => {
  const s = String(expr).replace(/[()]/g, ' ').trim();
  if (/\sAND\s/.test(s)) return s.split(/\sAND\s/).every((x) => ok(x));
  return s.split(/\sOR\s/).some((x) => ALLOW.has(x.trim()));
};
let total = 0, viaException = 0; const bad = [];
for (const [path, meta] of Object.entries(lock.packages || {})) {
  if (!path || meta.dev) continue;
  const name = path.split('node_modules/').pop();
  let lic = meta.license;
  if (!lic) { const p = join(root, path, 'package.json'); if (existsSync(p)) { const j = JSON.parse(readFileSync(p, 'utf8')); lic = typeof j.license === 'string' ? j.license : j.license?.type; } }
  total++;
  if (!lic) { bad.push(`${name}: licencia desconocida`); continue; }
  if (ok(lic)) continue;
  if (reviewed.get(name) === lic) { viaException++; continue; }
  bad.push(`${name}: ${lic} (requiere excepción revisada por un humano)`);
}
if (bad.length) { console.error('LICENSES FAIL\n' + bad.join('\n')); process.exit(1); }
console.log(`LICENSES OK: ${total} paquetes de producción, ${viaException} con excepción revisada`);
