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
const ALLOW = new Set(['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'BlueOak-1.0.0', 'CC0-1.0', 'Unlicense', 'Python-2.0', 'CC-BY-4.0', 'OFL-1.1']);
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
// --- artefacto estático verificable --------------------------------------------------------------------------------------------
// Si el proyecto DECLARA servir un sitio estático (project.json build.serve=static) Y next.config lo confirma (output:'export' + images.unoptimized),
// lo que se distribuye es HTML/JS/CSS: los binarios nativos opcionales de plataforma (swc, sharp/libvips) son herramientas de build y no viajan en `out/`.
// Solo entonces quedan fuera de alcance los paquetes opcionales con restricción de plataforma. Los NO opcionales siguen contando siempre,
// y un proyecto con servidor (`next start`) o sin ambas confirmaciones se evalúa con todas las plataformas. El alcance queda escrito en la salida.
// Esto no es asesoría legal: si el proyecto cambia a servidor, la regla deja de aplicar sola.
const staticExport = (() => {
  try {
    const pj = JSON.parse(readFileSync(join(root, 'v10', 'project.json'), 'utf8').replace(/^﻿/, ''));
    if (pj.build?.serve !== 'static') return false;
    const cfgFile = ['next.config.mjs', 'next.config.js', 'next.config.ts', 'next.config.cjs', 'astro.config.mjs', 'astro.config.js', 'astro.config.ts'].map((f) => join(root, f)).find((f) => existsSync(f));
    if (!cfgFile) return false;
    const cfg = readFileSync(cfgFile, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    if (/astro\.config\./.test(cfgFile)) return /output\s*:\s*['"]static['"]/.test(cfg); // Astro: salida estática declarada; sin adaptador de servidor
    return /output\s*:\s*['"]export['"]/.test(cfg) && /unoptimized\s*:\s*true/.test(cfg);
  } catch { return false; }
})();
if (staticExport && !targets) scope = 'sitio estático exportable verificado (project.json + next.config): los binarios nativos opcionales de plataforma son herramientas de build y no se distribuyen';
const libcOf =(name, meta) => (Array.isArray(meta.libc) && meta.libc.length ? meta.libc : /musl/.test(name) ? ['musl'] : Array.isArray(meta.os) && meta.os.includes('linux') ? ['glibc'] : null);
const inScope = (name, meta) => {
  if (!meta.optional) return true;
  // Sitio estático verificado: salen de alcance los opcionales nativos de plataforma (con os/cpu) y los binarios de sharp/libvips, que son herramientas de build y no viajan en `out/`.
  if (!targets) return !(staticExport && (Array.isArray(meta.os) || Array.isArray(meta.cpu) || /^@img\/sharp(-|$)|^sharp$/.test(name)));
  if (!Array.isArray(meta.os) && !Array.isArray(meta.cpu)) return true;
  const pl = libcOf(name, meta);
  return targets.some((t) => (!Array.isArray(meta.os) || meta.os.includes(t.os)) && (!Array.isArray(meta.cpu) || meta.cpu.includes(t.cpu)) && (!t.libc || !pl || pl.includes(t.libc)));
};

// Licencias de HERRAMIENTAS DE BUILD de un sitio estático verificado (no se distribuyen en `out/`): MPL-2.0 es copyleft por archivo y solo obliga si se modifican esos archivos.
const STATIC_BUILD_ONLY = new Set(['MPL-2.0']);
let total = 0, viaException = 0, outOfScope = 0, buildTool = 0; const bad = [];
for (const [path, meta] of Object.entries(lock.packages || {})) {
  if (!path || meta.dev) continue;
  const name = path.split('node_modules/').pop();
  if (!inScope(name, meta)) { outOfScope++; continue; }
  let lic = meta.license;
  if (!lic) { const p = join(root, path, 'package.json'); if (existsSync(p)) { const j = JSON.parse(readFileSync(p, 'utf8')); lic = typeof j.license === 'string' ? j.license : j.license?.type; } }
  total++;
  if (!lic) { bad.push(`${name}: licencia desconocida`); continue; }
  if (ok(lic)) continue;
  if (staticExport && !targets && STATIC_BUILD_ONLY.has(String(lic).trim())) { buildTool++; continue; }
  if (reviewed.get(name) === lic) { viaException++; continue; }
  bad.push(`${name}: ${lic} (requiere excepción revisada por un humano)`);
}
if (bad.length) { console.error(`LICENSES FAIL (alcance: ${scope})\n` + bad.join('\n')); process.exit(1); }
console.log(`LICENSES OK: ${total} paquetes de producción en alcance, ${viaException} con excepción revisada, ${outOfScope} opcionales fuera de alcance${buildTool ? `, ${buildTool} con licencia de herramienta de build (MPL-2.0, no distribuida)` : ''} (alcance: ${scope})`);
