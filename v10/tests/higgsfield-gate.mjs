#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { evaluateHiggsfieldPermission, HIGGSFIELD_QUESTION } from '../lib/higgsfield-policy.mjs';
const cli = fileURLToPath(new URL('../scripts/higgsfield-gate.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'v10-higgsfield-gate-'));
const taskId = 'cliente-campaign-hero';
const valid = {
  choice: 'use_higgsfield', taskId, source: 'direct-user-message',
  explicitApproval: true, userQuote: 'Sí, autoricé esta tarea', authorizedAt: new Date().toISOString(),
  priceChecked: true, maxUsd: 30, subscriptionApproved: false,
};
const run = (d, cost = 10, subscribe = false) => {
  const path = join(dir, 'decision.json');
  if (d) writeFileSync(path, JSON.stringify(d));
  const a = [cli, '--task', taskId, '--estimated-usd', String(cost)];
  if (d) a.push('--decision', path);
  if (subscribe) a.push('--subscription');
  const r = spawnSync(process.execPath, a, { encoding: 'utf8' });
  return { code: r.status, data: JSON.parse(r.stdout) };
};
try {
  assert.equal(HIGGSFIELD_QUESTION.includes('¿Quieres que use Higgsfield'), true);
  assert.equal(run(null).code, 2, 'default deny, no consent');
  assert.equal(run({choice:'continue_gold_standard',taskId}).data.authorized, false, 'fallback no provider use');
  assert.equal(run({choice:'continue_gold_standard',taskId}).code, 2, 'fallback never authorizes Higgsfield CLI');
  assert.equal(run({...valid, taskId:'different'}).code, 2, 'scope binding');
  assert.equal(run({...valid, explicitApproval: false}).code, 2, 'explicit user approval required');
  assert.equal(run({...valid, source:'agent-inference'}).code, 2, 'no agent inferred opt-in');
  assert.equal(run({...valid, authorizedAt: '2020-01-01T00:00:00Z'}).code, 2, 'stale consent cannot be replayed');
  assert.equal(run({...valid, priceChecked: false}).code, 2, 'price disclosure');
  assert.equal(run({...valid, maxUsd: 2}).code, 2, 'budget exceeded');
  assert.equal(run(valid, 10, true).code, 2, 'subscriptions separately approved');
  assert.equal(run(valid, 10).data.status, 'ALLOWED_FOR_THIS_TASK_ONLY', 'bounded opt-in');
  assert.equal(run({...valid, subscriptionApproved:true, subscriptionUserQuote:'Sí, autorizo la suscripción Higgsfield'}, 10, true).code, 0, 'separate subscription consent');
  assert.equal(evaluateHiggsfieldPermission({ taskId, decision: valid, estimatedUsd: NaN }).authorized, false, 'unknown price');
  console.log('HIGGSFIELD_POLICY_PASS: default OFF, task-scoped opt-in, price cap, subscription consent, fallback.');
} finally { rmSync(dir, {recursive:true, force:true}); }
