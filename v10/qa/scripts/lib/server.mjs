// Servidor de producción local (next start) para auditorías. Arranca node directamente (sin shell) y espera disponibilidad real.
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';

export async function startServer(port, root = resolve(process.cwd())) {
  const child = spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(port)], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let log = ''; child.stdout.on('data', (d) => (log += d)); child.stderr.on('data', (d) => (log += d));
  const base = `http://127.0.0.1:${port}`;
  const t0 = Date.now();
  for (;;) {
    if (child.exitCode !== null) throw new Error('next start terminó: ' + log.slice(-400));
    try { const r = await fetch(base + '/'); if (r.status === 200) break; } catch { /* aún no */ }
    if (Date.now() - t0 > 90_000) { child.kill(); throw new Error('timeout esperando next start: ' + log.slice(-400)); }
    await new Promise((r) => setTimeout(r, 300));
  }
  return { base, close: () => new Promise((res) => { child.once('exit', res); child.kill(); setTimeout(res, 3000); }) };
}
