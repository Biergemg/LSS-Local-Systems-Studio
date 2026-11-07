// LSS WEB V10 — inventario de licencias de dependencias de PRODUCCIÓN a partir de package-lock.json.
// Las licencias fuera de la lista permitida solo pasan con una excepción revisada por un humano (v10/qa/license-exceptions.json:
// {package, license, rationale, reviewedBy, reviewedAt}). Una excepción sin `reviewedBy` no cuenta. Esto NO es asesoría legal.
//
// Alcance por plataforma (opcional y a prueba de falsos positivos): por defecto se evalúan TODAS las plataformas del lockfile (conservador).
// Solo si el TITULAR crea v10/qa/deploy-targets.json con {confirmedBy, confirmedAt, targets:[{os, cpu, libc?}]} (vocabulario de npm:
// os=linux|darwin|win32, cpu=x64|arm64|..., libc=glibc|musl) los paquetes OPCIONALES que no aplican a ningún objetivo quedan fuera del
// alcance. Un archivo inválido o sin confirmedBy/confirmedAt se ignora (y se avisa): el resultado nunca mejora por un archivo dudoso.
// Los paquetes no opcionales y los opcionales sin restricción de plataforma siempre cuentan. Una licencia no permitida dentro del alcance
// sigue exigiendo excepción revisada por un humano; este alcance NO aprueba nada por sí mismo.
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

// --- alcance por plataforma -------------------------------------------------------------------------------------------------
let targets = null;
let scope = 'TODAS las plataformas del lockfile (sin objetivos confirmados por el titular)';
const tgtPath = join(root, 'v10', 'qa', 'deploy-targets.json');
if (existsSync(tgtPath)) {
  let j = null;
  try { j = JSON.parse(readFileSync(tgtPath, 'utf8').replace(/^﻿/, '')); } catch { j = null; }
  const valid = j && typeof j.confirmedBy === 'string' && j.confirmedBy.trim() !== '' && typeof j.confirmedAt === 'string' && !Number.isNaN(Date.parse(j.confirmedAt))
    && Array.isArray(j.targets) && j.targets.length > 0
    && j.targets.every((t) => t && typeof t.os === 'string' && typeof t.cpu === 'string' && (t.libc === undefined || t.libc === 'glibc' || t.libc === 'musl'));
  if (valid) {
    targets = j.targets;
    scope = `objetivos confirmados por ${j.confirmedBy.trim()} el ${j.confirmedAt}: ${j.targets.map((t) => `${t.os}-${t.cpu}${t.libc ? '-' + t.libc : ''}`).join(', ')}`;
  } else {
    console.error('AVISO: v10/qa/deploy-targets.json es inválido o carece de confirmedBy/confirmedAt/targets: se ignora y se evalúan TODAS las plataformas.');
  }
}
const libcOf = (name, meta) => (Array.isArray(meta.libc) && meta.libc.length ? meta.libc : /musl/.test(name) ? ['musl'] : Array.isArray(meta.os) && meta.os.includes('linux') ? ['glibc'] : null);
const inScope = (name, meta) => {
  if (!targets) return true;
  if (!meta.optional) return true;
  if (!Array.isArray(meta.os) && !Array.isArray(meta.cpu)) return true;
  const pl = libcOf(name, meta);
  return targets.some((t) => (!Array.isArray(meta.os) || meta.os.includes(t.os)) && (!Array.isArray(meta.cpu) || meta.cpu.includes(t.cpu)) && (!t.libc || !pl || pl.includes(t.libc)));
};

let total = 0, viaException = 0, outOfScope = 0; const bad = [];
for (const [path, meta] of Object.entries(lock.packages || {})) {
  if (!path || meta.dev) continue;
  const name = path.split('node_modules/').pop();
  if (!inScope(name, meta)) { outOfScope++; continue; }
  let lic = meta.license;
  if (!lic) { const p = join(root, path, 'package.json'); if (existsSync(p)) { const j = JSON.parse(readFileSync(p, 'utf8')); lic = typeof j.license === 'string' ? j.license : j.license?.type; } }
  total++;
  if (!lic) { bad.push(`${name}: licencia desconocida`); continue; }
  if (ok(lic)) continue;
  if (reviewed.get(name) === lic) { viaException++; continue; }
  bad.push(`${name}: ${lic} (requiere excepción revisada por un humano)`);
}
if (bad.length) { console.error(`LICENSES FAIL (alcance: ${scope})\n` + bad.join('\n')); process.exit(1); }
console.log(`LICENSES OK: ${total} paquetes de producción en alcance, ${viaException} con excepción revisada, ${outOfScope} opcionales fuera de alcance (alcance: ${scope})`);
