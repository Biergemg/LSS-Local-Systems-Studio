#!/usr/bin/env node
// LSS WEB V10 — crea un expediente (manifiesto v2). El manifiesto solo declara IDENTIDAD (modo, perfil, constructor, commit, base);
// los estados y evidencias se derivan de archivos reales en v10/runs/<id>/. No se crean documentos de relleno.
// `--from <runId>` reutiliza los DOCUMENTOS de un expediente anterior (brief, investigación, copy, cro, conceptos, movimiento, capturas de estilo…)
// para abrir una corrida nueva —p. ej. cuando el titular configura sus claves y hace falta una base de confianza nueva—. Nunca copia aprobaciones,
// registros de QA ni revisiones: la evidencia firmada o ejecutada pertenece a la corrida que la produjo.
import { mkdirSync, writeFileSync, readFileSync, existsSync, cpSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { readJson } from '../lib/util.mjs';
import { head, resolveCommit, mergeBase } from '../lib/git.mjs';
import { requireSkills } from '../lib/skills-preflight.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const root = resolve(val('--root', resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')));
const contract = readJson(join(root, 'v10', 'contract.json'));
const mode = val('--mode', 'revision'), profile = val('--profile', 'premium-commercial'), builder = val('--builder'), from = val('--from', null);
if (!contract.modes[mode] || !contract.profiles[profile] || !builder) { console.error('Uso: node v10/scripts/init-run.mjs --builder <id> [--mode research|hotfix|revision|new-build] [--profile premium-commercial|signature-studio|cinematic-flagship] [--from <runId>]'); process.exit(2); }
// PREFLIGHT DE SKILLS (bloqueante, antes de cualquier lectura de git o creación de carpetas): sin las 10 skills íntegras no hay expediente.
{ const pf = await requireSkills({ root, ensure: true, agent: 'both' }); if (pf) { console.error(pf.text); process.exit(pf.code); } }
const commit = head(root);
const mainRef = resolveCommit(root, 'main') ? 'main' : resolveCommit(root, 'origin/main') ? 'origin/main' : null;
const base = mode === 'research' ? commit : mainRef && mergeBase(root, commit, mainRef);
if (!base) { console.error('No se pudo determinar la base: el repositorio necesita una rama "main" (o origin/main) con el núcleo V10 confirmado. new-client.mjs la crea; en un proyecto existente: git branch main.'); process.exit(3); }
const id = `run-${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}`;
const dir = join(root, 'v10', 'runs', id);
mkdirSync(join(dir, 'approvals'), { recursive: true });
const file = join(dir, 'manifest.json');
if (existsSync(file)) throw new Error('No se sobrescribe un manifiesto existente');
writeFileSync(file, JSON.stringify({ schema: 'lss-web-v10/run/2', runId: id, mode, profile, builderId: builder, commit, baseCommit: base }, null, 2) + '\n');
let copied = [];
if (from) {
  const src = join(root, 'v10', 'runs', from);
  if (!/^[a-z0-9][a-z0-9-]{5,63}$/.test(from) || !existsSync(join(src, 'manifest.json'))) { console.error(`--from: no existe el expediente ${from}`); process.exit(2); }
  for (const f of ['brief.md', 'research.md', 'sources.json', 'copy.md', 'cro.md', 'concepts.md', 'styleframes.md', 'motion.md', 'assets.json', 'impact.md', 'critique.md', 'seo.md', 'device-qa.md']) if (existsSync(join(src, f))) { cpSync(join(src, f), join(dir, f)); copied.push(f); }
  // implementation.json se vincula al commit del manifiesto: se reescribe con el commit/base nuevos y el MISMO resumen.
  // Que el código no cambie después lo sigue verificando el derivador (IMPLEMENTATION_CODE_CHANGED_AFTER).
  const oldImpl = join(src, 'implementation.json');
  if (mode !== 'research' && existsSync(oldImpl)) {
    try {
      const o = JSON.parse(readFileSync(oldImpl, 'utf8'));
      if (typeof o.summary === 'string' && o.summary.trim().length >= 40) { writeFileSync(join(dir, 'implementation.json'), JSON.stringify({ summary: o.summary, baseCommit: base, commit }, null, 2) + '\n'); copied.push('implementation.json (recalculado)'); }
    } catch { /* sin implementación previa utilizable */ }
  }
  for (const d of ['styleframes', 'exploration', 'skills']) if (existsSync(join(src, d))) { cpSync(join(src, d), join(dir, d), { recursive: true }); copied.push(d + '/'); }
}
console.log(`EXPEDIENTE CREADO: ${dir}${copied.length ? `\nDocumentos reutilizados de ${from}: ${copied.join(', ')} (sin aprobaciones, QA ni revisiones)` : ''}\nEstado y bloqueos: node v10/scripts/status.mjs ${id}${from ? `\nSiguiente: node v10/scripts/capture.mjs --run ${id} --styleframes  (las capturas no se copian: pertenecen a otro commit)` : ''}`);
