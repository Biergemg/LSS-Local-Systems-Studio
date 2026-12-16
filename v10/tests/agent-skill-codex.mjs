#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findCodexSkillRead } from '../lib/skills.mjs';

const temp = mkdtempSync(join(tmpdir(), 'v10-codex-skill-'));
const file = join(temp, 'session.jsonl');
const toolCall = {
  timestamp: '2026-11-14T20:00:01Z', type: 'response_item',
  payload: { type: 'custom_tool_call', name: 'exec', call_id: 'call_verifiable01',
    input: JSON.stringify({command: 'Get-Content "C:\\Users\\User\\.agents\\skills\\ui-ux-pro-max\\SKILL.md"'}) }
};
const toolOutput = {
  timestamp: '2026-11-14T20:00:02Z', type: 'response_item',
  payload: {type:'custom_tool_call_output', call_id:'call_verifiable01',
    output: [{type:'text',text:'---\nname: ui-ux-pro-max\ndescription: UI design\n---\n# Read content\n'}] }
};
const save = (...items) => writeFileSync(file, items.map(x=>JSON.stringify(x)).join('\n')+'\n');
try {
  const skill = 'ui-ux-pro-max';
  save(toolCall, toolOutput);
  assert.equal(findCodexSkillRead(file, skill)?.id, 'call_verifiable01', 'real read with matching tool output');
  assert.equal(findCodexSkillRead(file, skill, 'call_wrong'), null, 'call id is bound');
  save({timestamp:'2026-11-14T20:00:01Z',type:'response_item',payload:{type:'message',role:'assistant',content:[{type:'output_text',text:'I used $ui-ux-pro-max and read SKILL.md'}]}});
  assert.equal(findCodexSkillRead(file, skill), null, 'mention in prose not proof');
  save(toolCall);
  assert.equal(findCodexSkillRead(file, skill), null, 'tool call without successful output not proof');
  save(toolCall, {...toolOutput,payload:{...toolOutput.payload,output:[{type:'text',text:'---\nname: other-skill\n---'}]}});
  assert.equal(findCodexSkillRead(file, skill), null, 'wrong skill contents not proof');
  console.log('AGENT_SKILLS_CODEX_PASS: native tool read+matching output verified; forged text and unmatched calls blocked.');
} finally { rmSync(temp,{recursive:true,force:true}); }
