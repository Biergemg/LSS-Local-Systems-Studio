#!/usr/bin/env node
// LSS WEB V10 — crea un expediente (manifiesto v2). El manifiesto solo declara IDENTIDAD (modo, perfil, constructor, commit, base);
// los estados y evidencias se derivan de archivos reales en v10/runs/<id>/. No se crean documentos de relleno.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { readJson } from '../lib/util.mjs';
import { head, resolveCommit, mergeBase } from '../lib/git.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const root = resolve(val('--root', resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')));
const contract = readJson(join(root, 'v10', 'contract.json'));
const mode = val('--mode', 'revision'), profile = val('--profile', 'premium-commercial'), builder = val('--builder');
if (!contract.modes[mode] || !contract.profiles[profile] || !builder) { console.error('Uso: node v10/scripts/init-run.mjs --builder <id> [--mode research|hotfix|revision|new-build] [--profile premium-commercial|signature-studio|cinematic-flagship]'); process.exit(2); }
const commit = head(root);
const mainRef = resolveCommit(root, 'main') ? 'main' : resolveCommit(root, 'origin/main') ? 'origin/main' : null;
const base = mode === 'research' ? commit : mainRef && mergeBase(root, commit, mainRef);
if (!base) { console.error('No se pudo determinar la base (main/origin/main inexistente)'); process.exit(3); }
const id = `run-${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}`;
const dir = join(root, 'v10', 'runs', id);
mkdirSync(join(dir, 'approvals'), { recursive: true });
const file = join(dir, 'manifest.json');
if (existsSync(file)) throw new Error('No se sobrescribe un manifiesto existente');
writeFileSync(file, JSON.stringify({ schema: 'lss-web-v10/run/2', runId: id, mode, profile, builderId: builder, commit, baseCommit: base }, null, 2) + '\n');
console.log(`EXPEDIENTE CREADO: ${dir}\nGates efectivos y estados: node v10/scripts/verify-run.mjs ${id}`);
