// LSS WEB V10 — EJECUCIÓN VERIFICABLE DE SKILLS ESPECIALIZADAS (restaura el contrato de invocación de V8).
// Mencionar una skill en un documento NO la ejecuta. Un gate con `skillRuns` exige, por cada skill, un registro
// `skills/<gate>.<skill>.json` con: SKILL.md exacto (ruta+sha256+versión), invocación real por la herramienta Skill de Claude Code
// (id de tool_use comprobable en la transcripción o en un extracto firmado por hash), procedimiento realmente ejecutado
// (comando+exit+log con hash), entrada concreta, salida distinta de la entrada, decisiones y cambio implementado que exista en el commit.
// Alcance: es evidencia de rastro, no prueba criptográfica; una transcripción editada a mano podría falsificarse (ver V8 execution-contract).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { sha256, safeJoin, readJson, isoOk } from './util.mjs';
import { blobText, git } from './git.mjs';

// 10.4.2 — APLICACIÓN, no solo invocación (auditoría 2026-12-16): las skills se invocaban después de escribir el documento,
// las decisiones no citaban ningún cambio y el «archivo implementado» bastaba con que existiera. Ahora se exige:
//   (a) que el documento de salida se escriba (o reescriba) DESPUÉS de invocar la skill (SKILL_INVOKED_AFTER_OUTPUT);
//   (b) que cada decisión cite el archivo que cambió o declare «rechazada» con motivo (SKILL_DECISIONS_UNTRACED);
//   (c) que el archivo implementado cambie en un commit posterior a la invocación (SKILL_IMPLEMENTED_FILE_UNCHANGED)
//       y, en los gates de construcción, que sea del sitio y no del expediente (SKILL_IMPLEMENTED_OUTSIDE_SITE);
//   (d) que la salida contenga las secciones del «Output Format» de la skill (outputMarkers del contrato; SKILL_OUTPUT_FORMAT_MISSING).
export const FILE_REF = /[\w@~./\\-]+\.(?:md|mdx|tsx?|jsx?|mjs|cjs|astro|css|scss|html?|json|svg|ya?ml|txt|py)(?::\d+(?:-\d+)?)?/i;
export const REJECTED_REF = /\brechazad[ao]s?\b|\brejected\b/i;
export const decisionTraced = (x) => FILE_REF.test(x) || REJECTED_REF.test(x);

/** Momentos (ISO) en que la transcripción escribió `<runId>/<rel>` con Write/Edit/MultiEdit/NotebookEdit. */
export function findOutputWrites(transcriptPath, runDir, rel) {
  if (!transcriptPath || !existsSync(transcriptPath) || !rel) return [];
  const want = (basename(runDir) + '/' + String(rel)).replace(/\\/g, '/').toLowerCase();
  const out = [];
  for (const line of readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (!line.includes('tool_use')) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    const c = j?.message?.content; if (!Array.isArray(c) || !j.timestamp) continue;
    for (const b of c) {
      if (b?.type !== 'tool_use' || !/^(Write|Edit|MultiEdit|NotebookEdit)$/.test(b.name)) continue;
      const p = String(b.input?.file_path || b.input?.notebook_path || '').replace(/\\/g, '/').toLowerCase();
      if (p.endsWith('/' + want)) out.push(j.timestamp);
    }
  }
  return out;
}

/** Fecha (ms) del último commit, hasta `commit`, que tocó `file`; null si git no responde. */
export function lastChangeMs(root, commit, file) {
  try { const r = git(root, ['log', '-1', '--format=%ct', commit, '--', file], { allowFail: true }); const s = Number(String(r.stdout || '').trim()); return s ? s * 1000 : null; } catch { return null; }
}

export const SKILL_RUN_SCHEMA = 'lss-web-v10/skill-run/1';

/** Lee nombre y versión del frontmatter de un SKILL.md. */
export function skillMeta(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text) || [null, ''];
  const get = (k) => { const r = new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(m[1]); return r ? r[1].trim().replace(/^["']|["']$/g, '') : null; };
  return { name: get('name'), version: get('version') };
}

/** Busca el tool_use de la herramienta Skill en una transcripción JSONL de Claude Code. */
export function findSkillInvocation(transcriptPath, skill, toolUseId = null) {
  if (!transcriptPath || !existsSync(transcriptPath)) return null;
  let found = null;
  for (const line of readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (!line.includes('"Skill"')) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    const c = j?.message?.content; if (!Array.isArray(c)) continue;
    for (const b of c) {
      if (b?.type === 'tool_use' && b.name === 'Skill' && b.input?.skill === skill && (!toolUseId || b.id === toolUseId)) found = { id: b.id, at: j.timestamp, skill, args: b.input?.args ?? null, sessionId: j.sessionId || null };
    }
  }
  return found;
}

/** Codex Agent Skills: verifica una lectura real de SKILL.md en un JSONL Codex.
 * Debe existir un par de llamada de herramienta y salida con el frontmatter.
 * Leer el archivo no demuestra independencia creativa; implementación y QA se verifican aparte.
 */
export function findCodexSkillRead(transcriptPath, skill, toolCallId = null) {
  if (!transcriptPath || !existsSync(transcriptPath)) return null;
  const calls = new Map(); const outputs = new Map();
  for (const line of readFileSync(transcriptPath, 'utf8').split('\n')) {
    let j; try { j = JSON.parse(line); } catch { continue; }
    if (j?.type !== 'response_item') continue;
    const p = j.payload || {}; const id = p.call_id;
    if (!id) continue;
    if (p.type === 'custom_tool_call' || p.type === 'function_call') {
      const command = typeof p.input === 'string' ? p.input : JSON.stringify(p.input || p.arguments || '');
      const normalized = command.replace(/\\/g, '/').toLowerCase();
      if (normalized.includes('skill.md') && normalized.includes(skill.toLowerCase()) &&
          /get-content|read_file|readfile|readalltext|\bcat\b|\btype\b|\bsed\b/i.test(normalized) &&
          (!toolCallId || toolCallId === id))
        calls.set(id, { id, at: j.timestamp || null, skill });
    } else if (p.type === 'custom_tool_call_output' || p.type === 'function_call_output') {
      outputs.set(id, typeof p.output === 'string' ? p.output : JSON.stringify(p.output || ''));
    }
  }
  const frontmatter = new RegExp('name\\s*:\\s*["\\x27]?' + skill + '(?:["\\x27]|\\s|\\\\n|$)', 'i');
  for (const [id, hit] of calls) if (frontmatter.test(outputs.get(id) || '')) return hit;
  return null;
}

function readLock(root, runDir) {
  for (const p of [join(root, 'v10', 'skills', 'skills.lock.json')]) if (existsSync(p)) { try { return readJson(p); } catch { return null; } }
  return null;
}

/**
 * Valida los `skillRuns` de un gate. Escribe errores con códigos estables en F.
 * ctx: { root, runDir, gateId, commit, now }
 */
export function validateSkillRuns(defs, ctx, F) {
  const { root, runDir, gateId, commit } = ctx; const lock = readLock(root, runDir); const detail = [];
  for (const d of defs) {
    const tag = `${gateId}/${d.skill}`;
    const fp = safeJoin(runDir, `skills/${gateId}.${d.skill}.json`);
    if (!fp || !existsSync(fp)) { if (d.required !== false) F.err('SKILL_RUN_MISSING', tag); else F.warn('SKILL_RUN_OPTIONAL_ABSENT', tag); continue; }
    let r; try { r = readJson(fp); } catch { F.err('SKILL_RUN_UNREADABLE', tag); continue; }
    if (r.schema !== SKILL_RUN_SCHEMA || r.skill !== d.skill || r.gate !== gateId) { F.err('SKILL_RUN_SCHEMA', tag); continue; }
    if (!isoOk(r.recordedAt)) { F.err('SKILL_RUN_TIMESTAMP', tag); continue; }
    if (r.status === 'UNAVAILABLE') {
      // Solo se admite para skills no obligatorias, con rastro de dónde se buscó.
      if (d.required !== false) F.err('SKILL_REQUIRED_UNAVAILABLE', tag);
      else if (!Array.isArray(r.unavailable?.checkedPaths) || !r.unavailable.checkedPaths.length || String(r.unavailable?.reason || '').length < 30) F.err('SKILL_UNAVAILABLE_UNPROVEN', tag);
      else F.warn('SKILL_UNAVAILABLE', tag);
      detail.push({ skill: d.skill, status: 'UNAVAILABLE' }); continue;
    }
    if (r.status !== 'EXECUTED') { F.err('SKILL_RUN_STATUS', tag); continue; }
    // 1. SKILL.md exacto
    const md = r.skillMd || {}; let mdText = null;
    if (md.path && existsSync(md.path)) mdText = readFileSync(md.path);
    if (!mdText) F.err('SKILL_MD_NOT_FOUND', `${tag}:${md.path}`);
    else {
      if (sha256(mdText) !== md.sha256) F.err('SKILL_MD_HASH_MISMATCH', tag);
      const meta = skillMeta(mdText.toString('utf8'));
      if (meta.name !== d.skill) F.err('SKILL_MD_NAME_MISMATCH', `${tag}:${meta.name}`);
      if (lock?.skills?.[d.skill] && !lock.skills[d.skill].includes(md.sha256)) F.err('SKILL_MD_NOT_IN_LOCK', tag);
    }
    // 2. Invocación real (herramienta Skill de Claude Code)
    const inv = r.invocation || {}; let prov = null; let invAt = null;
    if (inv.mechanism === 'codex-agent-skill-read') {
      if (!/^call_/.test(inv.toolCallId || '')) F.err('SKILL_INVOCATION_MISSING', tag);
      else {
        const hit = findCodexSkillRead(inv.transcript, d.skill, inv.toolCallId);
        if (hit) {
          prov = 'CODEX_TRANSCRIPT_VERIFIED'; invAt = hit.at || null;
          if (hit.at && Date.parse(hit.at) > Date.parse(r.recordedAt)) F.err('SKILL_INVOCATION_AFTER_RECORD', tag);
        } else F.err('SKILL_PROVENANCE_UNVERIFIED', tag);
      }
    } else if (inv.mechanism !== 'claude-code-skill-tool' || !/^toolu_/.test(inv.toolUseId || '')) F.err('SKILL_INVOCATION_MISSING', tag);
    else {
      const hit = findSkillInvocation(inv.transcript, d.skill, inv.toolUseId);
      if (hit) {
        prov = 'TRANSCRIPT_VERIFIED'; invAt = hit.at || null; if (Date.parse(hit.at) > Date.parse(r.recordedAt)) F.err('SKILL_INVOCATION_AFTER_RECORD', tag);
        // (a) La skill guía el documento: al menos una escritura del documento de salida debe ser posterior a la invocación.
        const writes = findOutputWrites(inv.transcript, runDir, r.output?.file);
        if (writes.length && !writes.some((w) => Date.parse(w) >= Date.parse(hit.at))) F.err('SKILL_INVOKED_AFTER_OUTPUT', `${tag}: ${r.output.file} se escribió antes de invocar la skill y no se rehízo después`);
      }
      else {
        const ep = inv.excerpt && safeJoin(runDir, inv.excerpt);
        if (ep && existsSync(ep) && sha256(readFileSync(ep)) === inv.excerptSha256) {
          let e; try { e = readJson(ep); } catch { e = null; }
          if (e?.name === 'Skill' && e?.id === inv.toolUseId && e?.input?.skill === d.skill) { prov = 'EXCERPT_ONLY'; if (d.required !== false) F.err('SKILL_PROVENANCE_UNVERIFIED', tag); else F.warn('SKILL_PROVENANCE_EXCERPT_ONLY', tag); } else F.err('SKILL_INVOCATION_NOT_FOUND', tag);
        } else F.err('SKILL_INVOCATION_NOT_FOUND', tag);
      }
    }
    // 3. Procedimiento realmente ejecutado
    const procs = Array.isArray(r.procedures) ? r.procedures : [];
    if (d.procedure) {
      let okProc = 0;
      for (const p of procs) {
        const lp = p.log && safeJoin(runDir, p.log);
        if (p.exit === 0 && lp && existsSync(lp) && statSync(lp).size > 40 && sha256(readFileSync(lp)) === p.logSha256 && String(p.command || '').length > 5) okProc++;
      }
      if (!okProc) F.err('SKILL_PROCEDURE_NOT_EXECUTED', tag);
    }
    for (const p of procs) { const lp = p.log && safeJoin(runDir, p.log); if (lp && existsSync(lp) && sha256(readFileSync(lp)) !== p.logSha256) F.err('SKILL_PROCEDURE_LOG_TAMPERED', `${tag}:${p.log}`); }
    // 4. Entrada y salida concretas
    const io = {}; let outText = null;
    for (const k of ['input', 'output']) {
      const f = r[k]?.file && safeJoin(runDir, r[k].file);
      if (!f || !existsSync(f)) { F.err(`SKILL_${k.toUpperCase()}_MISSING`, tag); continue; }
      const b = readFileSync(f); io[k] = sha256(b); if (k === 'output') outText = b.toString('utf8');
      if (io[k] !== r[k].sha256) F.err(`SKILL_${k.toUpperCase()}_HASH_MISMATCH`, tag);
      if (b.length < 200) F.err(`SKILL_${k.toUpperCase()}_TOO_SMALL`, tag);
    }
    if (io.input && io.input === io.output) F.err('SKILL_OUTPUT_EQUALS_INPUT', tag);
    // 5. Decisiones, cambio implementado y comprobación
    const dec = Array.isArray(r.decisions) ? r.decisions.filter((x) => typeof x === 'string' && x.trim().length >= 25) : [];
    const minDec = d.minDecisions || 3;
    if (dec.length < minDec) F.err('SKILL_DECISIONS_INSUFFICIENT', `${tag}:${dec.length}`);
    else { const traced = dec.filter(decisionTraced).length; if (traced < minDec) F.err('SKILL_DECISIONS_UNTRACED', `${tag}: ${traced}/${minDec} decisiones citan el archivo cambiado o dicen «rechazada» con motivo`); }
    // (d) Formato de salida de la skill (secciones de su «Output Format»), declarado en el contrato.
    if (outText !== null && Array.isArray(d.outputMarkers)) for (const mk of d.outputMarkers) { let re; try { re = new RegExp(mk.re, 'im'); } catch { continue; } if (!re.test(outText)) F.err('SKILL_OUTPUT_FORMAT_MISSING', `${tag}: falta «${mk.label}» en ${r.output?.file}`); }
    const files = Array.isArray(r.implemented?.files) ? r.implemented.files : [];
    if (!files.length) F.err('SKILL_IMPLEMENTATION_MISSING', tag);
    else for (const f of files) {
      const rel = String(f).replace(/\\/g, '/');
      if (ctx.stage === 'build' && /^v10\//.test(rel)) F.err('SKILL_IMPLEMENTED_OUTSIDE_SITE', `${tag}:${rel} (en construcción el cambio va en el sitio, no en el expediente)`);
      if (!commit || blobText(root, commit, f) === null) { F.err('SKILL_IMPLEMENTED_FILE_NOT_IN_COMMIT', `${tag}:${f}`); continue; }
      // (c) El archivo cambió después de cargar la skill (no basta con que exista).
      const ch = invAt ? lastChangeMs(root, commit, rel) : null;
      if (ch !== null && Date.parse(invAt) - ch > 60_000) F.err('SKILL_IMPLEMENTED_FILE_UNCHANGED', `${tag}:${rel} no cambia desde antes de invocar la skill`);
    }
    if (String(r.verification?.note || '').length < 30) F.err('SKILL_VERIFICATION_MISSING', tag);
    detail.push({ skill: d.skill, status: 'EXECUTED', version: md.version || null, skillMdSha256: md.sha256, provenance: prov, procedures: procs.length, decisions: dec.length });
  }
  return detail;
}
