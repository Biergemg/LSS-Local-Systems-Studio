#!/usr/bin/env node
// LSS WEB V10 — rastro de ejecución de skills especializadas (contrato V8 restaurado). Lo invoca el ORQUESTADOR (skill lss-web-v10);
// las skills especializadas trabajan bajo su coordinación. Orden real: 1) invocar la skill con la herramienta Skill de Claude Code,
// 2) ejecutar su procedimiento con `exec` (si lo tiene), 3) producir la salida, 4) `record`. El verificador (skills.mjs) lo comprueba.
//   node v10/scripts/skill-run.mjs find   --skill <nombre>
//   node v10/scripts/skill-run.mjs exec   --run <id> --gate <gate> --skill <nombre> -- <comando y argumentos>
//   node v10/scripts/skill-run.mjs record --run <id> --gate <gate> --skill <nombre> --input <archivo en el expediente> --output <archivo en el expediente>
//        --decision "..." (≥3, repetible) --impl <archivo del repo> (repetible) --verify "cómo se comprobó" [--transcript <jsonl>] [--tool-use-id toolu_...]
//   node v10/scripts/skill-run.mjs unavailable --run <id> --gate <gate> --skill <nombre> --checked <ruta> (repetible) --reason "..."
//   node v10/scripts/skill-run.mjs check  --run <id>
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, appendFileSync } from 'node:fs';
import { join, resolve, dirname, sep } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { sha256, readJson } from '../lib/util.mjs';
import { skillMeta, findSkillInvocation, findCodexSkillRead, SKILL_RUN_SCHEMA } from '../lib/skills.mjs';
import { deriveRun } from '../lib/derive.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2); const cmd = argv[0];
const dd = argv.indexOf('--'); const own = dd === -1 ? argv.slice(1) : argv.slice(1, dd); const tail = dd === -1 ? [] : argv.slice(dd + 1);
const one = (k) => { const i = own.indexOf(k); return i === -1 ? null : own[i + 1]; };
const many = (k) => own.flatMap((a, i) => (a === k ? [own[i + 1]] : []));
const die = (m) => { console.error(m); process.exit(1); };

function candidates(skill) {
  const h = homedir(); const out = [
    join(root, '.agents', 'skills', skill, 'SKILL.md'),
    join(root, '.claude', 'skills', skill, 'SKILL.md'),
    join(h, '.agents', 'skills', skill, 'SKILL.md'),
    join(h, '.codex', 'skills', skill, 'SKILL.md'),
    join(h, '.claude', 'skills', skill, 'SKILL.md'),
  ];
  const plug = join(h, '.claude', 'plugins');
  const walk = (d, depth) => { if (depth > 6 || !existsSync(d)) return; for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (e.name === skill && existsSync(join(p, 'SKILL.md'))) out.push(join(p, 'SKILL.md')); else if (!['node_modules', '.git'].includes(e.name)) walk(p, depth + 1); } } };
  walk(plug, 0); return out;
}
function locate(skill) { const c = candidates(skill); return { found: c.find((p) => existsSync(p) && skillMeta(readFileSync(p, 'utf8')).name === skill) || null, checked: c }; }
function runDirOf() { const id = one('--run'); if (!id) die('Falta --run <id>'); const d = join(root, 'v10', 'runs', id); if (!existsSync(d)) die(`No existe el expediente ${id}`); return d; }
function newestTranscript() {
  const base = join(homedir(), '.claude', 'projects'); if (!existsSync(base)) return null; let best = null;
  for (const d of readdirSync(base)) { const dp = join(base, d); if (!statSync(dp).isDirectory()) continue; for (const f of readdirSync(dp)) if (f.endsWith('.jsonl')) { const p = join(dp, f); const t = statSync(p).mtimeMs; if (!best || t > best.t) best = { p, t }; } }
  return best?.p || null;
}

if (cmd === 'find') {
  const s = one('--skill'); const r = locate(s);
  if (!r.found) { console.log(`NO ENCONTRADA: ${s}\nBuscado en:\n  ${r.checked.join('\n  ')}`); process.exit(1); }
  const t = readFileSync(r.found); const m = skillMeta(t.toString('utf8'));
  console.log(JSON.stringify({ skill: s, path: r.found, sha256: sha256(t), version: m.version }, null, 1));
} else if (cmd === 'exec') {
  const rd = runDirOf(); const gate = one('--gate'); const skill = one('--skill'); if (!gate || !skill || !tail.length) die('Uso: exec --run <id> --gate <g> --skill <s> -- <comando ...>');
  const logs = join(rd, 'skills', 'logs'); mkdirSync(logs, { recursive: true });
  const pend = join(rd, 'skills', `.${gate}.${skill}.procedures.json`); const list = existsSync(pend) ? readJson(pend) : [];
  const n = list.length + 1; const logRel = `skills/logs/${gate}.${skill}.${n}.log`; const at = new Date().toISOString();
  const r = spawnSync(tail[0], tail.slice(1), { cwd: root, encoding: 'utf8', shell: false, maxBuffer: 128 * 1024 * 1024, windowsHide: true });
  const body = `# skill=${skill} gate=${gate} at=${at}\n# command: ${tail.join(' ')}\n# exit: ${r.status}\n\n${r.stdout || ''}${r.stderr ? '\n--- stderr ---\n' + r.stderr : ''}${r.error ? '\nERROR: ' + r.error.message : ''}\n`;
  writeFileSync(join(rd, logRel), body);
  list.push({ command: tail.join(' '), exit: r.status, log: logRel, logSha256: sha256(Buffer.from(body)), at }); writeFileSync(pend, JSON.stringify(list, null, 1));
  console.log(`procedimiento ${n}: exit=${r.status} log=${logRel} (${body.length} bytes)`); process.exit(r.status === 0 ? 0 : 1);
} else if (cmd === 'record') {
  const rd = runDirOf(); const gate = one('--gate'); const skill = one('--skill');
  const loc = locate(skill); if (!loc.found) die(`SKILL.md de «${skill}» no encontrado; si no existe, usa «unavailable» con las rutas comprobadas.`);
  const mdBytes = readFileSync(loc.found); const meta = skillMeta(mdBytes.toString('utf8'));
  const codex = one('--agent') === 'codex';
  const tr = one('--transcript') || (codex ? null : (process.env.CLAUDE_TRANSCRIPT || newestTranscript()));
  if (!tr) die('Para Codex pasa --agent codex --transcript <JSONL de la sesión>. No se aceptan pruebas inferidas.');
  const hit = codex ? findCodexSkillRead(tr, skill, one('--tool-call-id')) : findSkillInvocation(tr, skill, one('--tool-use-id'));
  if (!hit) die(`No se observó ejecución nativa de Agent Skill «${skill}» en la transcripción (${tr}). No crear evidencia ficticia.`);
  const exRel = `skills/${gate}.${skill}.invocation.json`; const ex = JSON.stringify(codex
    ? { name: 'CodexAgentSkillRead', id: hit.id, skill, timestamp: hit.at }
    : { name: 'Skill', id: hit.id, input: { skill, ...(hit.args ? { args: hit.args } : {}) }, timestamp: hit.at, sessionId: hit.sessionId }, null, 1);
  mkdirSync(join(rd, 'skills'), { recursive: true }); writeFileSync(join(rd, exRel), ex);
  const hashFile = (rel) => { const p = join(rd, rel); if (!existsSync(p)) die(`No existe ${rel} en el expediente`); return sha256(readFileSync(p)); };
  const pend = join(rd, 'skills', `.${gate}.${skill}.procedures.json`); const procs = existsSync(pend) ? readJson(pend) : [];
  const rec = {
    schema: SKILL_RUN_SCHEMA, status: 'EXECUTED', skill, gate, recordedAt: new Date().toISOString(),
    skillMd: { path: loc.found, sha256: sha256(mdBytes), name: meta.name, version: meta.version },
    invocation: codex
      ? { mechanism: 'codex-agent-skill-read', toolCallId: hit.id, at: hit.at, transcript: tr, excerpt: exRel, excerptSha256: sha256(Buffer.from(ex)) }
      : { mechanism: 'claude-code-skill-tool', toolUseId: hit.id, at: hit.at, transcript: tr, excerpt: exRel, excerptSha256: sha256(Buffer.from(ex)) },
    procedures: procs, input: { file: one('--input'), sha256: hashFile(one('--input')) }, output: { file: one('--output'), sha256: hashFile(one('--output')) },
    decisions: many('--decision'), implemented: { files: many('--impl') }, verification: { note: one('--verify') || '' },
  };
  writeFileSync(join(rd, 'skills', `${gate}.${skill}.json`), JSON.stringify(rec, null, 1)); console.log(`registrado skills/${gate}.${skill}.json (invocación ${hit.id}, ${procs.length} procedimiento(s), ${rec.decisions.length} decisiones)`);
} else if (cmd === 'unavailable') {
  const rd = runDirOf(); const gate = one('--gate'); const skill = one('--skill'); const loc = locate(skill);
  if (loc.found) die(`«${skill}» SÍ está instalada en ${loc.found}: invócala; no se admite declararla no disponible.`);
  mkdirSync(join(rd, 'skills'), { recursive: true });
  writeFileSync(join(rd, 'skills', `${gate}.${skill}.json`), JSON.stringify({ schema: SKILL_RUN_SCHEMA, status: 'UNAVAILABLE', skill, gate, recordedAt: new Date().toISOString(), unavailable: { checkedPaths: loc.checked, reason: one('--reason') || '' } }, null, 1));
  console.log(`registrado como NO DISPONIBLE: ${skill}`);
} else if (cmd === 'check') {
  const id = one('--run'); const contract = readJson(join(root, 'v10', 'contract.json'));
  const r = deriveRun({ root, runDir: join(root, 'v10', 'runs', id), contract });
  let bad = 0;
  for (const [g, v] of Object.entries(r.gates)) if (v.detail?.skills) { for (const s of v.detail.skills) console.log(`${g}/${s.skill}: ${s.status}${s.provenance ? ' · ' + s.provenance : ''}${s.version ? ' · v' + s.version : ''}${s.procedures != null ? ` · ${s.procedures} proc.` : ''}`);
    for (const e of v.reasons.filter((x) => x.startsWith('SKILL_'))) { console.log('  ✗ ' + e); bad++; } }
  process.exit(bad ? 1 : 0);
} else die('Uso: find | exec | record | unavailable | check (ver cabecera del archivo)');
