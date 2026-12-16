#!/usr/bin/env node
// LSS WEB V10 — hook PreToolUse de Claude Code (10.4.2).
// Bloquea escribir el documento de un gate con skillRuns (research.md, copy.md, cro.md, concepts.md, critique.md, seo.md)
// si en ESTA sesión, después de la última compactación, no se invocó cada skill del gate con la herramienta Skill.
// Por qué: en la auditoría del 2026-12-16 las skills se nombraban en los documentos pero se invocaban después de escribirlos,
// o antes de una compactación que borró su contenido del contexto. Mencionar una skill no es aplicarla.
// Salida: código 0 deja pasar; código 2 bloquea y el texto de stderr vuelve al agente como instrucción.
// Para desactivarlo, el titular quita la entrada de .claude/settings.json; el agente no debe hacerlo.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export const COMPACT = (j) => j?.subtype === 'compact_boundary' || j?.isCompactSummary === true;

/** Skills invocadas con la herramienta Skill después de la última compactación. */
export function skillsSinceCompact(transcriptPath) {
  let seen = new Set();
  for (const line of readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    if (COMPACT(j)) { seen = new Set(); continue; }
    const c = j?.message?.content; if (!Array.isArray(c)) continue;
    for (const b of c) if (b?.type === 'tool_use' && b.name === 'Skill' && b.input?.skill) seen.add(String(b.input.skill).replace(/^.*:/, ''));
  }
  return seen;
}

/** Raíz del proyecto V10 que contiene el archivo (sube hasta encontrar v10/contract.json). */
export function findRoot(start) {
  let d = resolve(start);
  for (let i = 0; i < 40; i++) { if (existsSync(join(d, 'v10', 'contract.json'))) return d; const up = dirname(d); if (up === d) break; d = up; }
  return null;
}

/** Gate con skillRuns al que pertenece la ruta (`v10/runs/<id>/<artifact>`), o null. */
export function gateFor(filePath, root) {
  const norm = String(filePath).replace(/\\/g, '/');
  const m = /(?:^|\/)v10\/runs\/[^/]+\/([^/]+)$/.exec(norm); if (!m) return null;
  let c; try { c = JSON.parse(readFileSync(join(root, 'v10', 'contract.json'), 'utf8')); } catch { return null; }
  for (const [id, g] of Object.entries(c.gates || {})) if (g.skillRuns?.length && String(g.artifact).toLowerCase() === m[1].toLowerCase()) return { id, artifact: g.artifact, skills: g.skillRuns.map((s) => s.skill) };
  return null;
}

/** Rutas de expediente que un comando de shell escribe con redirección o utilidades comunes (aproximación conservadora). */
export function shellTargets(cmd) {
  const s = String(cmd || ''); if (!/(>|\btee\b|Set-Content|Out-File|Add-Content|writeFile|\bcp\b|\bmv\b|Copy-Item|Move-Item)/i.test(s)) return [];
  return [...s.matchAll(/[^\s"'<>|;&]*v10[\\/]+runs[\\/]+[^\s"'<>|;&]+\.md/gi)].map((m) => m[0]);
}

export function decide(input) {
  const tool = input.tool_name; const ti = input.tool_input || {}; const cwd = input.cwd || process.cwd();
  const targets = /^(Write|Edit|MultiEdit|NotebookEdit)$/.test(tool) ? [ti.file_path || ti.notebook_path].filter(Boolean) : /^(Bash|PowerShell)$/.test(tool) ? shellTargets(ti.command) : [];
  for (const t of targets) {
    const abs = resolve(cwd, t); const root = findRoot(dirname(abs)) || findRoot(cwd); if (!root) continue;
    const g = gateFor(abs, root); if (!g) continue;
    if (!input.transcript_path || !existsSync(input.transcript_path)) return { block: true, msg: `LSS WEB V10: no se puede comprobar qué skills se invocaron (sin transcripción). No escribas ${g.artifact} todavía.` };
    const seen = skillsSinceCompact(input.transcript_path); const missing = g.skills.filter((s) => !seen.has(s));
    if (missing.length) return { block: true, missing, msg:
      `LSS WEB V10 bloqueó la escritura de ${basename(abs)} (gate ${g.id}).\n` +
      `Antes de escribirlo, invoca con la herramienta Skill, en este orden: ${missing.join(', ')}.\n` +
      `Si ya las habías invocado antes de una compactación, su contenido ya no está en tu contexto: invócalas otra vez.\n` +
      `Después escribe el documento siguiendo el formato de salida de cada skill, cita en cada decisión el archivo que cambias ` +
      `(o márcala «rechazada» con motivo) y registra la ejecución con node v10/scripts/skill-run.mjs.` };
  }
  return { block: false };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let raw = ''; process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => { raw += d; });
  process.stdin.on('end', () => {
    let input; try { input = JSON.parse(raw || '{}'); } catch { process.exit(0); }
    let r; try { r = decide(input); } catch (e) { process.stderr.write(`LSS WEB V10 skill-gate: error interno (${e.message}); se deja pasar.\n`); process.exit(0); }
    if (r.block) { process.stderr.write(r.msg + '\n'); process.exit(2); }
    process.exit(0);
  });
}
