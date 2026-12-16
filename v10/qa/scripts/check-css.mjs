// LSS WEB V10 — sanidad del CSS CONSTRUIDO. Detecta declaraciones que el minificador (o el autor) dejó INVÁLIDAS y que el navegador descarta en silencio,
// de modo que el diseño pierde estilos sin que ningún otro check lo note (caso real: Astro 7 fusionó `font-stretch:118%` dentro de `font:` y dejó
// `font:850 118% 24px/1 …`, inválido porque el shorthand no admite porcentajes de anchura; la marca y los títulos perdieron su peso).
// Es genérico: no conoce clientes. Lo que revisa: shorthand `font:` con porcentaje (solo `font-stretch` longhand admite %), `@import` remotos, y `url()` http:.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const pj = join(root, 'v10', 'project.json');
const project = existsSync(pj) ? JSON.parse(readFileSync(pj, 'utf8').replace(/^﻿/, '')) : {};
const outDir = resolve(root, project.build?.dir || 'out');
if (!existsSync(outDir)) { console.error(`CSS INCOMPLETE: no existe ${project.build?.dir || 'out'} (¿falta el build?)`); process.exit(3); }
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = walk(outDir).filter((f) => /\.css$/i.test(f));
const html = walk(outDir).filter((f) => /\.html?$/i.test(f));
const failures = []; let declaraciones = 0;
const scan = (text, where) => {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/(?:^|[;{}\s])font\s*:\s*([^;}]+)/gi)) {
    declaraciones++;
    const v = m[1];
    if (/(^|\s)\d+(\.\d+)?%(\s|\/|$)/.test(v.replace(/clamp\([^)]*\)|calc\([^)]*\)|var\([^)]*\)/g, ''))) failures.push(`CSS_INVALID_FONT_SHORTHAND: ${where}: «font:${v.trim().slice(0, 80)}» lleva un porcentaje; el shorthand no lo admite y el navegador descarta TODA la declaración`);
  }
  for (const m of clean.matchAll(/@import\s+(?:url\()?['"]?(https?:)?\/\/[^\s'")]+/gi)) failures.push(`CSS_REMOTE_IMPORT: ${where}: @import remoto (privacidad y rendimiento)`);
  for (const m of clean.matchAll(/url\(\s*['"]?http:\/\/[^)'"\s]+/gi)) failures.push(`CSS_MIXED_CONTENT: ${where}: url() por http`);
};
for (const f of files) scan(readFileSync(f, 'utf8'), f.slice(outDir.length + 1).replace(/\\/g, '/'));
for (const f of html) { const t = readFileSync(f, 'utf8'); for (const m of t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) scan(m[1], f.slice(outDir.length + 1).replace(/\\/g, '/') + ' (<style>)'); }
if (failures.length) { console.error('CSS FAIL\n' + [...new Set(failures)].join('\n')); process.exit(1); }
console.log(`CSS OK: ${files.length} archivos CSS y ${html.length} páginas revisados, ${declaraciones} declaraciones font comprobadas, sin shorthand inválido ni importaciones remotas. Alcance: sintaxis; no juzga el diseño.`);
