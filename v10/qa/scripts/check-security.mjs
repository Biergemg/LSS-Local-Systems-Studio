// LSS WEB V10 — verificación de seguridad GENÉRICA, proporcional al alcance (sitio estático de marketing → sin servidor, sin base de datos, sin sesiones).
// Revisa lo que el prototipo controla: secretos en el repositorio, dependencias de producción con vulnerabilidades altas/críticas, contenido mixto y recursos de terceros
// en el sitio construido, formularios y enlaces externos, y que existan cabeceras de seguridad declaradas para el hosting (`_headers`).
// NO es una auditoría ASVS ni un pentest: dice lo que midió y lo que no. Un paso que no se pueda ejecutar (p. ej. sin red para `npm audit`) NO cuenta como aprobado.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(process.cwd());
const skipAudit = process.env.V10_SECURITY_SKIP_AUDIT === '1'; // solo para pruebas internas: se declara en la salida y el check NO imprime SECURITY OK
const pj = join(root, 'v10', 'project.json');
const project = existsSync(pj) ? JSON.parse(readFileSync(pj, 'utf8').replace(/^﻿/, '')) : {};
const outDir = resolve(root, project.build?.dir || 'out');
const failures = []; const notes = []; const notRun = [];

const walk = (d, skip = /(^|[\\/])(node_modules|\.git|\.next|\.astro)([\\/]|$)/) => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = join(d, e.name); return skip.test(p) ? [] : e.isDirectory() ? walk(p, skip) : [p]; }) : [];
const rel = (p) => p.slice(root.length + 1).replace(/\\/g, '/');

// 1) Secretos en archivos versionados (git ls-files) — patrones de alta confianza, no heurística de entropía.
const git = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', windowsHide: true });
const tracked = git.status === 0 ? git.stdout.split('\0').filter(Boolean) : null;
if (!tracked) notRun.push('secretos: no es un repositorio git');
const SECRET = [
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/, 'clave privada'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'clave de acceso AWS'],
  [/\bsk_live_[0-9a-zA-Z]{16,}\b/, 'clave secreta de Stripe'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}\b/, 'token de GitHub'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, 'token de Slack'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, 'clave de API de Google'],
  [/(?:api[_-]?key|secret|passw(?:or)?d|token)\s*[:=]\s*['"][A-Za-z0-9_\-/+=]{20,}['"]/i, 'credencial asignada en código'],
];
const SKIP_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.ico', '.woff', '.woff2', '.ttf', '.otf', '.mp4', '.webm', '.glb', '.pdf', '.lock']);
for (const f of tracked || []) {
  if (/(^|\/)\.env(\..*)?$/.test(f) && !/\.example$/.test(f)) failures.push(`SECRET_FILE_TRACKED: ${f} (los .env no se versionan)`);
  if (SKIP_EXT.has(extname(f).toLowerCase()) || /(^|\/)(package-lock\.json|v10\/(tests|evidence|docs|references|runs)\/)/.test(f) || /(^|\/)v10\/qa\/scripts\/check-security\.mjs$/.test(f)) continue;
  let text; try { if (statSync(join(root, f)).size > 2_000_000) continue; text = readFileSync(join(root, f), 'utf8'); } catch { continue; }
  for (const [re, label] of SECRET) if (re.test(text)) failures.push(`SECRET_PATTERN: ${f} (${label})`);
}

// 2) Dependencias de producción: npm audit (requiere red). Alta/crítica = fallo; sin ejecutar = NO aprobado.
if (skipAudit) notRun.push('auditoría de dependencias omitida por V10_SECURITY_SKIP_AUDIT');
else if (!existsSync(join(root, 'package-lock.json'))) notRun.push('auditoría de dependencias: no hay package-lock.json');
else {
  const win = process.platform === 'win32';
  const a = spawnSync(win ? 'npm.cmd' : 'npm', ['audit', '--omit=dev', '--json'], { cwd: root, encoding: 'utf8', shell: win, windowsHide: true, maxBuffer: 64 * 1024 * 1024, timeout: 90_000 });
  let j = null; try { j = JSON.parse(a.stdout || ''); } catch { /* sin JSON */ }
  if (!j || j.error || !j.metadata) notRun.push(`auditoría de dependencias: no se pudo ejecutar (${(j?.error?.summary || a.stderr || 'sin respuesta').toString().split('\n')[0].slice(0, 120)})`);
  else { const v = j.metadata.vulnerabilities || {}; notes.push(`dependencias de producción: ${v.critical || 0} críticas, ${v.high || 0} altas, ${v.moderate || 0} moderadas, ${v.low || 0} bajas`); if ((v.critical || 0) + (v.high || 0) > 0) failures.push(`DEPENDENCY_VULNERABILITIES: ${v.critical || 0} críticas y ${v.high || 0} altas en dependencias de producción`); }
}

// 3) Sitio construido: contenido mixto, terceros, formularios, enlaces externos, cabeceras.
if (!existsSync(outDir)) notRun.push(`sitio construido: no existe ${rel(outDir)}`);
else {
  const files = walk(outDir);
  const html = files.filter((f) => /\.html?$/.test(f));
  const origins = new Set();
  for (const f of html) {
    const t = readFileSync(f, 'utf8'); const r = rel(f);
    for (const m of t.matchAll(/\s(?:src|href|action|poster|data-src)=["'](https?:)?\/\/([^"'/?#\s]+)/gi)) {
      const proto = m[1] || ''; const host = m[2];
      if (proto === 'http:' && !/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) failures.push(`MIXED_CONTENT: ${r} referencia http://${host}`);
      if (/^(schema\.org|www\.w3\.org)$/.test(host)) continue;
      origins.add(host);
    }
    for (const m of t.matchAll(/<form\b[^>]*>/gi)) {
      const tag = m[0]; const action = /action=["']([^"']*)["']/i.exec(tag)?.[1] || '';
      if (/^http:/i.test(action)) failures.push(`FORM_INSECURE_ACTION: ${r} envía un formulario por http`);
      if (!action && !/method=["']?get/i.test(tag)) notes.push(`${r}: formulario sin action (¿lo maneja JavaScript?)`);
      if (/type=["']password["']/i.test(t) && !/autocomplete=/i.test(t)) failures.push(`FORM_PASSWORD_AUTOCOMPLETE: ${r}`);
    }
    for (const m of t.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)) if (!/rel=["'][^"']*noopener/i.test(m[0])) failures.push(`TARGET_BLANK_WITHOUT_NOOPENER: ${r}`);
    if (/<script[^>]*src=["']https?:\/\/(?!localhost)/i.test(t)) failures.push(`THIRD_PARTY_SCRIPT: ${r} carga un script de terceros (requiere decisión del titular y política de privacidad)`);
  }
  if (origins.size) notes.push(`orígenes externos referenciados en el HTML (revisar privacidad/CSP): ${[...origins].slice(0, 8).join(', ')}`);
  const maps = files.filter((f) => /\.map$/.test(f)); if (maps.length) failures.push(`SOURCEMAPS_PUBLISHED: ${maps.length} archivos .map en el sitio construido`);
  const hdr = join(outDir, '_headers');
  if (!existsSync(hdr)) failures.push('SECURITY_HEADERS_MISSING: falta public/_headers (cabeceras para el hosting: X-Content-Type-Options, Referrer-Policy, Content-Security-Policy)');
  else { const h = readFileSync(hdr, 'utf8'); for (const need of ['X-Content-Type-Options', 'Referrer-Policy', 'Content-Security-Policy']) if (!new RegExp(need, 'i').test(h)) failures.push(`SECURITY_HEADER_MISSING: ${need}`); }
}

for (const n of notes) console.log('· ' + n);
for (const n of notRun) console.log('NO EJECUTADO: ' + n);
if (failures.length) { console.error('SECURITY FAIL\n' + failures.join('\n')); process.exit(1); }
if (notRun.length) { console.error(`SECURITY INCOMPLETE: ${notRun.length} verificación(es) no se ejecutaron; no se declara aprobado.`); process.exit(3); }
console.log('SECURITY OK: secretos, dependencias de producción, contenido mixto, formularios, enlaces externos y cabeceras declaradas. Alcance: sitio estático; no es una auditoría ASVS ni un pentest.');
