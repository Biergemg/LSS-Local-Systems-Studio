#!/usr/bin/env node
// LSS WEB V10 — prueba del hook skill-gate (10.4.2): bloquea y deja pasar cuando debe, ejecutando el hook REAL como lo hace Claude Code.
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REAL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOOK = join(REAL, 'v10', 'hooks', 'skill-gate.mjs'); const REM = join(REAL, 'v10', 'hooks', 'skill-reminder.mjs');
const site = mkdtempSync(join(tmpdir(), 'v10hook-')); mkdirSync(join(site, 'v10', 'runs', 'r1'), { recursive: true });
copyFileSync(join(REAL, 'v10', 'contract.json'), join(site, 'v10', 'contract.json'));
const tr = join(site, 't.jsonl');
const skill = (s) => JSON.stringify({ timestamp: '2026-12-16T10:00:00Z', message: { content: [{ type: 'tool_use', id: 'toolu_' + s, name: 'Skill', input: { skill: s } }] } });
const compact = JSON.stringify({ type: 'system', subtype: 'compact_boundary', timestamp: '2026-12-16T11:00:00Z' });
const run = (script, input) => spawnSync(process.execPath, [script], { input: JSON.stringify(input), encoding: 'utf8' });
const hook = (lines, tool_name, tool_input) => { writeFileSync(tr, lines.join('\n') + '\n'); return run(HOOK, { session_id: 's', transcript_path: tr, cwd: site, hook_event_name: 'PreToolUse', tool_name, tool_input }); };
const W = (rel) => ({ file_path: join(site, ...rel.split('/')), content: 'x' });

let pass = 0; let fail = 0;
const check = (name, ok, extra = '') => { if (ok) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (extra ? '\n     ' + extra : '')); } };
const blocked = (r, ...must) => r.status === 2 && must.every((m) => r.stderr.includes(m));

let r = hook([], 'Write', W('v10/runs/r1/research.md'));
check('H1 bloquea research.md sin ninguna skill invocada', blocked(r, 'customer-research', 'site-architecture'), r.status + ' ' + r.stderr);
r = hook([skill('customer-research')], 'Write', W('v10/runs/r1/research.md'));
check('H2 bloquea research.md con solo una de sus dos skills', blocked(r, 'site-architecture') && !r.stderr.includes('customer-research,'), r.status + ' ' + r.stderr);
r = hook([skill('customer-research'), skill('site-architecture')], 'Write', W('v10/runs/r1/research.md'));
check('H3 deja pasar research.md con ambas skills invocadas', r.status === 0, r.status + ' ' + r.stderr);
r = hook([skill('copywriting'), compact], 'Edit', W('v10/runs/r1/copy.md'));
check('H4 bloquea copy.md si copywriting solo se invocó antes de compactar', blocked(r, 'copywriting', 'compactación'), r.status + ' ' + r.stderr);
r = hook([skill('copywriting'), compact, skill('copywriting')], 'Edit', W('v10/runs/r1/copy.md'));
check('H5 deja pasar copy.md si copywriting se reinvocó tras compactar', r.status === 0, r.status + ' ' + r.stderr);
r = hook([], 'Write', W('app/page.tsx'));
check('H6 deja pasar archivos que no son documento de gate (app/page.tsx)', r.status === 0, r.status + ' ' + r.stderr);
r = hook([], 'Write', W('v10/runs/r1/notas.md'));
check('H7 deja pasar documentos del expediente sin skills (notas.md)', r.status === 0, r.status + ' ' + r.stderr);
r = hook([], 'Bash', { command: 'cat > v10/runs/r1/cro.md <<EOF\nx\nEOF' });
check('H8 bloquea escribir cro.md por shell sin la skill cro', blocked(r, 'cro'), r.status + ' ' + r.stderr);
r = hook([], 'Bash', { command: 'cat v10/runs/r1/cro.md' });
check('H9 deja pasar leer cro.md por shell', r.status === 0, r.status + ' ' + r.stderr);
r = hook([skill('frontend-design'), skill('plugin-x:ui-ux-pro-max')], 'Write', W('v10/runs/r1/concepts.md'));
check('H10 cuenta una skill con prefijo de plugin (plugin-x:ui-ux-pro-max)', r.status === 0, r.status + ' ' + r.stderr);
r = run(HOOK, { tool_name: 'Write', tool_input: W('v10/runs/r1/seo.md'), cwd: site });
check('H11 sin transcripción no deja escribir un documento de gate', r.status === 2, r.status + ' ' + r.stderr);

const other = mkdtempSync(join(tmpdir(), 'v10hook-otra-'));
r = run(REM, { cwd: other, source: 'startup' });
check('H12 el recordatorio avisa WRONG_SESSION_ROOT fuera de la carpeta de un sitio', r.status === 0 && r.stdout.includes('WRONG_SESSION_ROOT'), r.stdout);
r = run(REM, { cwd: site, source: 'compact' });
check('H13 tras compactar recuerda reinvocar y lista los gates pendientes', r.status === 0 && /vuelve a invocar/.test(r.stdout) && r.stdout.includes('research (research.md)'), r.stdout);

for (const f of [join(REAL, '.claude', 'settings.json'), join(REAL, 'v10', 'templates', 'claude-settings.client.json')]) {
  const s = JSON.parse(readFileSync(f, 'utf8'));
  const pre = JSON.stringify(s.hooks?.PreToolUse || []); const st = JSON.stringify(s.hooks?.SessionStart || []);
  check('H14 ' + f.slice(REAL.length + 1) + ' registra skill-gate y skill-reminder', pre.includes('skill-gate.mjs') && /Write/.test(pre) && /Bash/.test(pre) && st.includes('skill-reminder.mjs') && st.includes('compact'));
}

rmSync(site, { recursive: true, force: true }); rmSync(other, { recursive: true, force: true });
console.log(`skill-gate-hook: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
