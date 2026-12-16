#!/usr/bin/env node
// LSS WEB V10 — autotest «carpeta nueva»: demuestra que el sistema arranca desde cero sin editar el núcleo.
//   node v10/scripts/autotest.mjs [--linux] [--stack astro|next] [--keep]
// Crea un cliente en una carpeta temporal que nunca se usó, con new-client; ejecuta el QA canónico completo sobre el andamio (en Linux/WSL con --linux, donde corre Firefox real)
// y lista cada verificación con su estado derivado de los datos crudos. Falla si el núcleo cambió durante la prueba o si alguna verificación falla por una causa que no sea
// infraestructura. No publica, no firma, no toca remotos ni el repositorio canónico.
import { mkdtempSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const core = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const stack = val('--stack', 'astro'); const linux = argv.includes('--linux'); const keep = argv.includes('--keep');
const run = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 256 * 1024 * 1024, ...o });
const base = mkdtempSync(join(tmpdir(), 'v10-selftest-')); const dir = join(base, 'cliente-nuevo');
const digest = (root) => { const h = createHash('sha256'); const walk = (d) => readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).forEach((e) => { const p = join(d, e.name); if (/(^|[\\/])(runs|node_modules|evidence)$/.test(p)) return; if (e.isDirectory()) walk(p); else h.update(p.slice(root.length) + readFileSync(p)); }); for (const sub of ['scripts', 'lib', 'qa/scripts', 'qa/tests']) { const p = join(root, 'v10', sub); if (existsSync(p)) walk(p); } h.update(readFileSync(join(root, 'v10', 'contract.json'))); h.update(readFileSync(join(root, 'v10', 'qa.config.json'))); return h.digest('hex').slice(0, 16); };
let ok = true; const row = (name, state, note = '') => { console.log(`  ${state.padEnd(24)} ${name}${note ? ' — ' + note : ''}`); };
console.log(`AUTOTEST V10 · carpeta nueva ${dir} · pila ${stack} · ${linux ? 'QA en Linux/WSL' : 'QA en este sistema'}\n`);
const before = digest(core);
const nc = run(process.execPath, [join(core, 'v10', 'scripts', 'new-client.mjs'), '--dir', dir, '--name', 'Prueba Autotest', '--slug', 'prueba-autotest', '--stack', stack, '--builder', 'autotest']);
if (nc.status !== 0) { row('new-client', 'FALLÓ', (nc.stderr || nc.stdout).split('\n').slice(-4).join(' ')); process.exit(1); }
row('new-client desde carpeta vacía', 'OK');
const runId = readdirSync(join(dir, 'v10', 'runs'))[0];
const qa = linux ? run(process.execPath, [join(dir, 'v10', 'scripts', 'qa-linux.mjs'), '--run', runId, '--root', dir]) : run(process.execPath, [join(dir, 'v10', 'scripts', 'run-qa.mjs'), '--run', runId, '--mode', 'new-build'], { cwd: dir });
if (!/REGISTRO/.test((qa.stdout || '')) && !/COPIADO/.test(qa.stdout || '')) { row('QA canónico', 'FALLÓ', (qa.stderr || qa.stdout).split('\n').slice(-4).join(' ')); process.exit(1); }
const v = run(process.execPath, [join(dir, 'v10', 'scripts', 'verify-run.mjs'), runId, '--json'], { cwd: dir });
let j; try { j = JSON.parse(v.stdout); } catch { row('verify-run', 'FALLÓ', 'salida no es JSON'); process.exit(1); }
const g = j.gates['technical-qa']; const per = g.detail?.perCheck || {};
for (const [id, st] of Object.entries(per)) { const bad = st === 'FAIL'; if (bad) ok = false; row(`QA · ${id}`, st === 'OK' ? 'OK' : st === 'BLOCKED_INFRASTRUCTURE' ? 'INFRAESTRUCTURA' : 'FALLA'); }
const otros = (g.reasons || []).filter((r) => !/^CHECK_NOT_VERIFIED|^PUBLICATION_PENDING|^BROWSER_UNAVAILABLE|^DEP_INCOMPLETE:implementation/.test(r)); if (otros.length && g.state === 'BLOCKED') { ok = false; row('technical-qa', 'BLOQUEADO', otros.slice(0, 2).join(' | ')); }
const after = digest(dir); const canon = digest(core);
const tampered = before !== canon; if (tampered) { ok = false; row('núcleo canónico', 'CAMBIÓ'); } else row('núcleo canónico intacto durante la prueba', 'OK');
row('núcleo del cliente idéntico al canónico', after === canon ? 'OK' : 'DIFERENTE'); if (after !== canon) ok = false;
console.log(`\nMétricas del andamio: ${JSON.stringify(g.detail?.metrics || {}).slice(0, 400)}`);
console.log(`\nestado technical-qa: ${g.state}${g.reasons?.some((r) => /^PUBLICATION_PENDING/.test(r)) ? ' (con pendientes de publicación)' : ''} · prototipo: ${j.release?.prototype}`);
if (!keep) rmSync(base, { recursive: true, force: true }); else console.log('Carpeta conservada: ' + dir);
console.log(ok ? '\nAUTOTEST OK: el sistema arranca desde cero y no necesitó editar el núcleo.' : '\nAUTOTEST FALLÓ: revisa las filas marcadas.');
process.exit(ok ? 0 : 1);
