// LSS WEB V10 — servidor local del sitio construido. Estático (sin dependencias) o `next start`. Espera disponibilidad real.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, statSync, createReadStream } from 'node:fs';
import { join, resolve, extname, normalize, sep } from 'node:path';
import { resolveSite } from './site.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.mp4': 'video/mp4', '.webm': 'video/webm', '.map': 'application/json' };

function staticHandler(dir, token = null) {
  const base = resolve(dir);
  const isFile = (x) => existsSync(x) && statSync(x).isFile();
  // Next exporta las precargas RSC como `__next.a.b/__PAGE__.txt` pero las pide como `__next.a.b.__PAGE__.txt`; los hosts reales las reescriben.
  // Sin esto responden 404 y Next las reintenta sin fin (la red nunca queda inactiva y las capturas expiran).
  const rsc = (p) => {
    const m = /^(.*[\\/])(__next\.[^\\/]+\.txt)$/.exec(p); if (!m) return null;
    const parts = m[2].slice(0, -4).split('.');
    for (let i = parts.length - 1; i >= 2; i--) { const c = m[1] + parts.slice(0, i).join('.') + '/' + parts.slice(i).join('/') + '.txt'; if (isFile(c)) return c; }
    return null;
  };
  const pick = (p) => [p, join(p, 'index.html'), p + '.html'].find(isFile) || rsc(p);
  return (req, res) => {
    let pathname; try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end('bad request'); return; }
    // Acceso protegido (vista previa en red local): la primera visita trae ?k=<token> y fija una cookie; sin token válido → 401. No es cifrado ni sustituye a una autenticación real.
    if (token) {
      const u = new URL(req.url, 'http://x'); const cookie = String(req.headers.cookie || '');
      const okCookie = cookie.split(/;\s*/).includes(`v10k=${token}`);
      if (u.searchParams.get('k') === token && !okCookie) {
        u.searchParams.delete('k');
        res.writeHead(302, { 'set-cookie': `v10k=${token}; HttpOnly; SameSite=Strict; Path=/`, location: u.pathname + (u.search || ''), 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }).end(); return;
      }
      if (!okCookie) { res.writeHead(401, { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'no-store' }).end('Acceso restringido: abre la dirección completa que mostró la vista previa (incluye ?k=...).'); return; }
    }
    const target = normalize(join(base, pathname));
    if (target !== base && !target.startsWith(base + sep)) { res.writeHead(403).end('forbidden'); return; } // anti path traversal
    let file = pick(target); let status = 200;
    if (!file) { file = pick(join(base, '404')); status = 404; }
    if (!file) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('404'); return; }
    res.writeHead(status, { 'content-type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(file).pipe(res);
  };
}

/** Arranca el servidor del proyecto en `root`. host 127.0.0.1 para QA; 0.0.0.0 para vista previa en la red local. */
export async function startServer(port, root = resolve(process.cwd()), { host = '127.0.0.1', token = null } = {}) {
  const site = resolveSite(root);
  if (token && site.kind !== 'static') throw new Error('PREVIEW_TOKEN_REQUIRES_STATIC: el acceso protegido solo existe para sitios estáticos');
  if (site.kind === 'static') {
    const srv = createServer(staticHandler(site.dir, token));
    await new Promise((ok, ko) => { srv.once('error', ko); srv.listen(port, host, ok); });
    return { base: `http://127.0.0.1:${port}`, site, close: () => new Promise((r) => srv.close(() => r())) };
  }
  const child = spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(port), '-H', host], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let log = ''; child.stdout.on('data', (d) => (log += d)); child.stderr.on('data', (d) => (log += d));
  const base = `http://127.0.0.1:${port}`; const t0 = Date.now();
  for (;;) {
    if (child.exitCode !== null) throw new Error('next start terminó: ' + log.slice(-400));
    try { const r = await fetch(base + '/'); if (r.status === 200) break; } catch { /* aún no */ }
    if (Date.now() - t0 > 90_000) { child.kill(); throw new Error('timeout esperando next start: ' + log.slice(-400)); }
    await new Promise((r) => setTimeout(r, 300));
  }
  return { base, site, close: () => new Promise((res) => { child.once('exit', res); child.kill(); setTimeout(res, 3000); }) };
}
