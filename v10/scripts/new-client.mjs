#!/usr/bin/env node
// LSS WEB V10 — arranque AUTOMÁTICO de un cliente nuevo. Un comando deja un proyecto independiente y funcional, sin intervención manual:
//   node v10/scripts/new-client.mjs --dir <carpeta> --name "Nombre del negocio" [--slug x] [--stack astro|next] [--locale es-MX] [--profile signature-studio] [--builder claude] [--no-install] [--no-smoke]
// Qué hace: detecta la carpeta (vacía → proyecto nuevo; con package.json → adopción sin pisar nada) · instala el núcleo V10 desde ESTE repositorio canónico ·
// crea el sitio base (Next exportable, accesible, noindex mientras sea prototipo) · hereda la clave PÚBLICA del titular si ya la registró (trust-init) ·
// inicializa git con `main` y una rama de trabajo · instala dependencias y herramientas de QA · comprueba que construye y que el QA descubre sus rutas ·
// abre el expediente `new-build`. No modifica el repositorio canónico, ni publica, ni toca remotos, DNS o credenciales.
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installCore, scaffoldSite, targetMustBeSeparate, isEmptyDir } from '../lib/install.mjs';
import { readOwner, anchorsFromOwner } from '../lib/owner.mjs';
import { requireSkills } from '../lib/skills-preflight.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const source = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dirArg = val('--dir'); const name = val('--name');
if (!dirArg || !name) { console.error('Uso: node v10/scripts/new-client.mjs --dir <carpeta> --name "Nombre del negocio" [--slug x] [--locale es-MX] [--profile premium-commercial|signature-studio|cinematic-flagship] [--builder id] [--no-install] [--no-smoke]'); process.exit(2); }
const slug = (val('--slug') || name).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug)) { console.error('No se pudo derivar un --slug válido; pásalo explícitamente.'); process.exit(2); }
const stack = val('--stack', 'astro'); const locale = val('--locale', 'es-MX'); const profile = val('--profile', 'signature-studio'); const builder = val('--builder', 'claude-' + slug.slice(0, 20));
const target = resolve(dirArg);
const log = (s) => console.log(s);
const win = process.platform === 'win32';
const sh = (cmd, args, o = {}) => spawnSync(win && /^(npm|npx)$/.test(cmd) ? cmd + '.cmd' : cmd, args, { cwd: target, encoding: 'utf8', shell: win && /^(npm|npx)$/.test(cmd), windowsHide: true, maxBuffer: 256 * 1024 * 1024, ...o });
const must = (r, what) => { if (r.status !== 0) { console.error(`FALLÓ: ${what}\n${(r.stderr || r.stdout || '').trim().split('\n').slice(-12).join('\n')}`); process.exit(1); } return r; };

try { targetMustBeSeparate(source, target); } catch (e) { console.error(e.message); process.exit(2); }
if (!existsSync(join(source, 'v10', 'contract.json'))) { console.error('BLOCKED: CORE_NOT_INSTALLED — este script debe ejecutarse desde el repositorio canónico de V10.'); process.exit(2); }

// 0. PREFLIGHT DE SKILLS (bloqueante, ANTES de cualquier carpeta o archivo): las 10 skills especializadas deben existir íntegras y aprobadas.
//    Sin bandera de bypass: instala automáticamente (ensure) SOLO desde fuentes aprobadas (commit + sha256 fijados) en rutas Claude y Codex (both); sin fuente aprobada → BLOCKED.
{ const pf = await requireSkills({ root: source, ensure: true, agent: 'both' }); if (pf) { console.error(pf.text); process.exit(pf.code); } }

// 1. Detección
const existing = existsSync(target) && !isEmptyDir(target);
const pkgPath = join(target, 'package.json');
if (existing && existsSync(join(target, 'v10', 'contract.json'))) { console.error('Esta carpeta ya tiene V10 instalado. Usa init-run.mjs dentro del proyecto.'); process.exit(2); }
if (existing && !existsSync(pkgPath)) { console.error('La carpeta no está vacía y no parece un proyecto web (sin package.json). Elige una carpeta vacía o un proyecto existente.'); process.exit(2); }
const mode = existing ? 'adopt' : 'new';
log(`Cliente: ${name}  (slug ${slug}, ${locale})\nCarpeta: ${target}\nModo: ${mode === 'new' ? 'proyecto nuevo' : 'adopción de proyecto existente (no se pisa ningún archivo)'}`);
mkdirSync(target, { recursive: true });

// 2. Confianza heredada (solo la parte PÚBLICA de la clave que el titular registró con trust-init)
const owner = readOwner();
const anchors = owner ? anchorsFromOwner(owner) : null;
log(owner ? `Anclas de confianza: clave pública del titular «${owner.principal}» (huella ${owner.fingerprint}).` : 'Anclas de confianza: aún no hay titular registrado → el prototipo funciona completo; publicar exigirá registrar tu clave UNA vez (npm run v10:trust-init).');

// 3. Núcleo + sitio base
let inst; try { inst = installCore({ source, target, apply: true, anchors }); } catch (e) { console.error(e.message); process.exit(2); }
log(`Núcleo V10 instalado: ${inst.dests.length} archivos.`);
const vars = { slug, name, locale };
if (mode === 'new') { const made = scaffoldSite({ source, target, vars, stack }); log(`Sitio base (${stack}) creado: ${made.length} archivos.`); }
else {
  const pj = JSON.parse(readFileSync(pkgPath, 'utf8')); pj.scripts = { ...(pj.scripts || {}) };
  for (const [k, v] of Object.entries({ preview: 'node v10/scripts/preview.mjs', 'v10:check': 'node v10/scripts/check-contract.mjs', 'v10:init': 'node v10/scripts/init-run.mjs', 'v10:capture': 'node v10/scripts/capture.mjs', 'v10:run-qa': 'node v10/scripts/run-qa.mjs', 'v10:verify': 'node v10/scripts/verify-run.mjs', 'v10:status': 'node v10/scripts/status.mjs', 'v10:trust-init': 'node v10/scripts/trust-init.mjs', 'v10:sign': 'node v10/scripts/sign.mjs' })) if (!(k in pj.scripts)) pj.scripts[k] = v;
  writeFileSync(pkgPath, JSON.stringify(pj, null, 2) + '\n');
  const proj = JSON.parse(readFileSync(join(source, 'v10', 'templates', 'site', 'v10', 'project.json'), 'utf8').replace(/\{\{slug\}\}/g, slug).replace(/\{\{name\}\}/g, name).replace(/\{\{locale\}\}/g, locale));
  writeFileSync(join(target, 'v10', 'project.json'), JSON.stringify(proj, null, 2) + '\n');
  log('Proyecto existente: se añadieron scripts v10:* y v10/project.json. Revisa project.build.dir y project.build.serve según su salida.');
}

// 4. Git: main con el núcleo; rama de trabajo aparte
const inRepo = sh('git', ['rev-parse', '--is-inside-work-tree']).status === 0;
if (!inRepo) must(sh('git', ['init', '-q', '-b', 'main']), 'git init');
if (!sh('git', ['config', 'user.email']).stdout.trim()) { sh('git', ['config', 'user.email', 'v10@local.invalid']); sh('git', ['config', 'user.name', 'LSS V10 bootstrap']); }
sh('git', ['config', 'core.autocrlf', 'false']);

// 5. Dependencias y QA
if (!has('--no-install')) {
  if (mode === 'new') { log('Instalando dependencias del sitio (npm install)…'); must(sh('npm', ['install', '--no-audit', '--no-fund']), 'npm install'); }
  log('Instalando herramientas de QA aisladas (npm ci --prefix v10/qa)…'); must(sh('npm', ['ci', '--prefix', 'v10/qa', '--no-audit', '--no-fund']), 'npm ci v10/qa');
  // El QA exige chromium, firefox y webkit (config de navegadores del contrato): se instalan los que falten, no solo chromium.
  const qaDir = join(target, 'v10', 'qa');
  const missing = ['chromium', 'firefox', 'webkit'].filter((b) => sh(process.execPath, ['-e', `const t=require('@playwright/test')['${b}'];process.stdout.write(require('fs').existsSync(t.executablePath())?'yes':'no')`], { cwd: qaDir }).stdout.trim() !== 'yes');
  if (missing.length) { log(`Instalando navegadores de QA (playwright ${missing.join(', ')})…`); const pi = sh('npx', ['--no-install', 'playwright', 'install', ...missing], { cwd: qaDir }); if (pi.status !== 0) log(`AVISO: no se pudo instalar ${missing.join(', ')}; el QA marcará BROWSER_UNAVAILABLE (infraestructura). Reintenta: npx playwright install ${missing.join(' ')} (desde v10/qa).`); }
}

// 6. Commit base en main (núcleo + sitio base + anclas) y rama de trabajo
const branches = sh('git', ['branch', '--list', 'main']).stdout.trim();
if (!branches && inRepo) sh('git', ['branch', '-M', 'main']);
if (inRepo && mode === 'adopt') { // adopción: la instalación va a una rama propia para no tocar la historia del proyecto
  const b = `v10-install-${slug}`; must(sh('git', ['switch', '-q', '-c', b]), 'git switch'); must(sh('git', ['add', '-A']), 'git add');
  must(sh('git', ['commit', '-q', '-m', 'chore: install LSS WEB V10 core']), 'git commit'); log(`Instalación confirmada en la rama ${b}. Revísala y fusiónala tú en main cuando quieras (no se hizo merge).`);
} else {
  must(sh('git', ['add', '-A']), 'git add'); must(sh('git', ['commit', '-q', '-m', `chore: install LSS WEB V10 core + site scaffold for ${name}`]), 'git commit');
  must(sh('git', ['switch', '-q', '-c', `build/${slug}`]), 'git switch -c build');
}
const verify = must(sh(process.execPath, ['v10/scripts/check-contract.mjs']), 'check-contract'); log(verify.stdout.trim());

// 7. Humo: ¿construye y el QA descubre sus rutas?
if (!has('--no-smoke') && !has('--no-install') && mode === 'new') {
  log('Comprobación de humo: build + descubrimiento de rutas…');
  must(sh('npm', ['run', 'build']), 'npm run build');
  const smokeFile = join(tmpdir(), `v10-smoke-routes-${slug}.json`);
  const rr = must(sh(process.execPath, ['v10/qa/scripts/discover-routes.mjs', '--out', smokeFile]), 'discover-routes'); log(rr.stdout.trim()); rmSync(smokeFile, { force: true });
  const dirtyAfter = sh('git', ['status', '--porcelain']).stdout.trim();
  if (dirtyAfter) { must(sh('git', ['add', '-A']), 'git add'); must(sh('git', ['commit', '-q', '-m', 'chore: ajustes generados por el primer build']), 'git commit'); log('El primer build actualizó archivos de configuración; quedaron confirmados.'); }
}

// 8. Expediente
const init = must(sh(process.execPath, ['v10/scripts/init-run.mjs', '--builder', builder, '--mode', 'new-build', '--profile', profile]), 'init-run');
const runId = (init.stdout.match(/run-\d{4}-\d{2}-\d{2}-[a-f0-9]{8}/) || [])[0];
log(init.stdout.trim().split('\n')[0]);
log(`\nLISTO. Proyecto independiente en ${target}\n  Rama de trabajo: build/${slug}   Expediente: ${runId}   Perfil: ${profile}\n  Estado y bloqueos:  node v10/scripts/status.mjs ${runId}\n  Vista previa (solo localhost):  npm run preview -- --build   ·   en el Android: npm run preview -- --lan --bind <ip-wifi>\n  Orden de trabajo: brief → research → copy → cro → concepts → construir → capture → critique → run-qa → verify --require prototype`);
console.log(JSON.stringify({ ok: true, dir: target, slug, runId, branch: `build/${slug}`, profile, trust: owner ? { principal: owner.principal, fingerprint: owner.fingerprint } : null }));

