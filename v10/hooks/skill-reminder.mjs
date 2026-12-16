#!/usr/bin/env node
// LSS WEB V10 — hook SessionStart de Claude Code (10.4.2), para inicio y para después de compactar.
// Lo que imprime se añade al contexto del agente. Recuerda: (1) una sesión por sitio, abierta en su carpeta;
// (2) qué gates con skills faltan en el expediente más reciente; (3) que tras compactar hay que reinvocar la skill del gate en curso.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function reminder(input) {
  const cwd = resolve(input.cwd || process.cwd()); const src = input.source || 'startup';
  if (!existsSync(join(cwd, 'v10', 'contract.json')))
    return 'LSS WEB V10 — WRONG_SESSION_ROOT: esta sesión no está abierta en la carpeta de un sitio (falta v10/contract.json). ' +
      'Trabaja un sitio por sesión, abierta en su propia carpeta; no crees ni edites sitios desde otra carpeta.';
  let c; try { c = JSON.parse(readFileSync(join(cwd, 'v10', 'contract.json'), 'utf8')); } catch { return ''; }
  const gates = Object.entries(c.gates || {}).filter(([, g]) => g.skillRuns?.length);
  const runsDir = join(cwd, 'v10', 'runs'); let run = null;
  if (existsSync(runsDir)) for (const d of readdirSync(runsDir)) { const p = join(runsDir, d); try { if (statSync(p).isDirectory() && (!run || statSync(p).mtimeMs > run.t)) run = { id: d, p, t: statSync(p).mtimeMs }; } catch { /* carpeta ilegible */ } }
  const pend = [];
  for (const [id, g] of gates) {
    const skills = g.skillRuns.map((s) => s.skill);
    const done = run && existsSync(join(run.p, g.artifact)) && skills.every((s) => existsSync(join(run.p, 'skills', `${id}.${s}.json`)));
    if (!done) pend.push(`${id} (${g.artifact}): ${skills.join(' → ')}`);
  }
  const lines = [`LSS WEB V10 — ${src === 'compact' ? 'se compactó el contexto' : 'inicio de sesión'} en ${cwd}.`];
  if (src === 'compact') lines.push('El contenido de las skills invocadas antes de compactar YA NO está en tu contexto. Antes de seguir con un gate, vuelve a invocar sus skills con la herramienta Skill; el hook skill-gate bloqueará la escritura si no lo haces.');
  lines.push(run ? `Expediente más reciente: ${run.id}.` : 'Aún no hay expediente en v10/runs.');
  if (pend.length) lines.push('Gates con skills pendientes (invoca la skill ANTES de escribir el documento, aplica su formato de salida y registra con node v10/scripts/skill-run.mjs):', ...pend.map((p) => '- ' + p));
  else lines.push('Todos los gates con skills tienen documento y registro en el expediente más reciente.');
  return lines.join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let raw = ''; process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => { raw += d; });
  process.stdin.on('end', () => { let input = {}; try { input = JSON.parse(raw || '{}'); } catch { /* entrada vacía */ } try { const t = reminder(input); if (t) process.stdout.write(t + '\n'); } catch { /* nunca bloquea el inicio */ } process.exit(0); });
}
