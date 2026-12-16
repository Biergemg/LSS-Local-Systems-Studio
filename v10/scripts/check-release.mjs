#!/usr/bin/env node
// Compatibilidad: V10 tiene UN SOLO verificador (verify-run.mjs). Este alias existe para scripts antiguos y delega en él.
import { spawnSync } from 'node:child_process';
import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const target = process.argv[2];
if (!target) { console.error('Uso: node v10/scripts/check-release.mjs <runId | ruta/manifest.json>'); process.exit(2); }
const runId = /manifest\.json$/i.test(target) ? basename(dirname(target)) : target;
const r = spawnSync(process.execPath, [fileURLToPath(new URL('./verify-run.mjs', import.meta.url)), runId, '--require', 'publication', ...process.argv.slice(3)], { stdio: 'inherit' });
process.exit(r.status ?? 1);
