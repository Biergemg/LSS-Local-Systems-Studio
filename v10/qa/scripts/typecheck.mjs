// LSS WEB V10 — comprobación de tipos GENÉRICA: elige los comandos según la pila declarada en v10/project.json (`framework`: next | astro).
// No contiene nada de ningún cliente. Sale con el código del primer paso que falle; un paso que no se pueda ejecutar es un fallo, nunca un PASS.
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const pj = join(root, 'v10', 'project.json');
const project = existsSync(pj) ? JSON.parse(readFileSync(pj, 'utf8').replace(/^﻿/, '')) : {};
const framework = project.framework || 'next';
const STEPS = {
  next: [['npx', '--no-install', 'next', 'typegen'], ['npx', '--no-install', 'tsc', '--noEmit', '--incremental', 'false']],
  astro: [['npx', '--no-install', 'astro', 'check']],
};
const steps = STEPS[framework];
if (!steps) { console.error(`TYPECHECK_FRAMEWORK_UNSUPPORTED: «${framework}» (usa next o astro en v10/project.json)`); process.exit(2); }
const win = process.platform === 'win32';
for (const [cmd, ...args] of steps) {
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(win && /^(npm|npx)$/.test(cmd) ? cmd + '.cmd' : cmd, args, { cwd: root, stdio: 'inherit', shell: win && /^(npm|npx)$/.test(cmd), windowsHide: true });
  if (r.status !== 0) { console.error(`TYPECHECK FAIL (${framework}): ${cmd} ${args.join(' ')} → ${r.status}`); process.exit(r.status || 1); }
}
console.log(`TYPECHECK OK (${framework})`);
