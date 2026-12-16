#!/usr/bin/env node
// LSS WEB V10 — abre un expediente NUEVO sobre el commit actual conservando los documentos del anterior. Es lo que hay que hacer cada vez que el código cambia
// después de abrir el expediente (el manifiesto fija el commit y `QA_COMMIT_MISMATCH` / `IMPLEMENTATION_CODE_CHANGED_AFTER` lo detectan).
//   node v10/scripts/refresh-run.mjs [--from <runId>] [--keep-old]
// Qué hace: (1) exige el árbol de código limpio (el código se confirma ANTES); (2) toma el expediente más reciente (o --from) y copia su builder, modo y perfil;
// (3) ejecuta `init-run --from` (documentos, exploration/ y styleframes/; recalcula implementation.json; NO copia capturas, QA ni aprobaciones);
// (4) borra el expediente anterior salvo --keep-old; (5) imprime los comandos siguientes. No firma, no publica, no toca remotos.
import { readdirSync, readFileSync, existsSync, rmSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { dirtyMaterial } from '../lib/git.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const runsDir = join(root, 'v10', 'runs');
if (!existsSync(runsDir)) { console.error('No hay v10/runs: abre el primer expediente con new-client o init-run.'); process.exit(2); }
const runs = readdirSync(runsDir).filter((d) => existsSync(join(runsDir, d, 'manifest.json')));
// Origen por defecto: el expediente con MÁS documentos (el del andamio, vacío, nunca gana); empate → el más reciente.
const DOCS = ['brief.md', 'research.md', 'copy.md', 'cro.md', 'concepts.md', 'styleframes.md', 'motion.md', 'impact.md', 'critique.md', 'seo.md', 'assets.json', 'implementation.json'];
const score = (d) => DOCS.filter((f) => existsSync(join(runsDir, d, f))).length;
const from = val('--from', null) || runs.map((d) => [d, score(d), statSync(join(runsDir, d, 'manifest.json')).mtimeMs]).sort((a, b) => b[1] - a[1] || b[2] - a[2])[0]?.[0];
if (!from || !existsSync(join(runsDir, from, 'manifest.json'))) { console.error('No se encontró un expediente de origen. Usa --from <runId>.'); process.exit(2); }
const dirty = dirtyMaterial(root);
if (dirty.length) { console.error('El código tiene cambios sin confirmar: ' + dirty.slice(0, 6).join(', ') + '\nConfírmalos (git commit) y repite: el expediente nuevo fija ESE commit.'); process.exit(3); }
const m = JSON.parse(readFileSync(join(runsDir, from, 'manifest.json'), 'utf8'));
const r = spawnSync(process.execPath, [join(root, 'v10', 'scripts', 'init-run.mjs'), '--builder', m.builderId, '--mode', m.mode, '--profile', m.profile, '--from', from], { cwd: root, encoding: 'utf8' });
process.stdout.write(r.stdout || ''); if (r.status !== 0) { process.stderr.write(r.stderr || ''); process.exit(r.status || 1); }
const created = /EXPEDIENTE CREADO: .*[\\/](run-[a-z0-9-]+)/.exec(r.stdout || '')?.[1];
if (!created) { console.error('No se pudo leer el id del expediente creado.'); process.exit(1); }
if (!argv.includes('--keep-old') && from !== created) { rmSync(join(runsDir, from), { recursive: true, force: true }); console.log(`Expediente anterior ${from} retirado (usa --keep-old para conservarlo).`); }
console.log(`\nNUEVO EXPEDIENTE: ${created}\nSiguiente: node v10/scripts/capture.mjs --run ${created} --styleframes · luego run-qa.mjs (o qa-linux.mjs) --run ${created} · verify-run.mjs ${created} --require prototype`);
