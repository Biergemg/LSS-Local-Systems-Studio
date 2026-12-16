#!/usr/bin/env node
// LSS WEB V10 — vista previa PRIVADA del sitio construido.
//   node v10/scripts/preview.mjs [--port 4173] [--build]            → SOLO esta computadora (127.0.0.1). Es el valor por defecto.
//   node v10/scripts/preview.mjs --lan [--bind <ip>] [--no-token]   → también otros dispositivos de la misma red (p. ej. un Android), solo si lo pides.
// Política: `noindex` evita que un buscador lo indexe; NO es control de acceso. Por eso, por defecto no se expone a la red. Con --lan:
//   · se muestra qué se expone (puerto, interfaces) y que HTTP no va cifrado;
//   · el acceso exige un token aleatorio (?k=…) que se fija en una cookie; --no-token lo desactiva y lo declara en pantalla;
//   · con --bind <ip> solo escucha en esa interfaz (recomendado: la IP de tu Wi-Fi), no en todas;
//   · el token protege contra visitantes casuales de la misma red; no sustituye a una autenticación real ni cifra el tráfico. No uses redes públicas.
import { networkInterfaces } from 'node:os';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../qa/scripts/lib/server.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const port = Number(val('--port', '4173'));
const lan = has('--lan');
const noToken = has('--no-token');
const bind = val('--bind', null);
if (has('--build')) {
  console.log('Construyendo el sitio…');
  const b = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  if (b.status !== 0) { console.error('El build falló; no se levanta la vista previa.'); process.exit(1); }
}
const ips = Object.values(networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => n.address);
if (bind && !ips.includes(bind)) { console.error(`--bind ${bind} no es una interfaz de esta computadora. Disponibles: ${ips.join(', ') || '(ninguna)'}`); process.exit(2); }
const host = !lan ? '127.0.0.1' : (bind || '0.0.0.0');
const token = lan && !noToken ? randomBytes(9).toString('base64url') : null;
let srv; try { srv = await startServer(port, root, { host, token }); } catch (e) { console.error('No se pudo iniciar la vista previa: ' + e.message); process.exit(1); }

console.log(`\nVISTA PREVIA PRIVADA (${srv.site.kind}) — mantén esta ventana abierta`);
if (!lan) {
  console.log(`  Solo en esta computadora: http://localhost:${port}/`);
  console.log('  Para verla en tu Android: detén esto y ejecuta de nuevo con --lan (se explica qué se expone).');
} else {
  console.log(`  ⚠ EXPOSICIÓN: escuchando en ${host}:${port} (${bind ? 'una sola interfaz' : 'TODAS las interfaces'}). Cualquiera en esa red puede intentar abrirlo; HTTP no va cifrado.`);
  console.log(token ? '  Acceso: requiere el token de la dirección (cookie HttpOnly). No sustituye una autenticación real.' : '  ⚠ SIN TOKEN (--no-token): cualquiera en la red lo abre sin credencial.');
  const targets = bind ? [bind] : ips;
  for (const ip of targets) console.log(`  En tu Android (mismo Wi-Fi): http://${ip}:${port}/${token ? `?k=${token}` : ''}`);
  if (!targets.length) console.log('  (No se detectó red local; conecta la PC al Wi-Fi.)');
  console.log('  Si Windows pregunta por el firewall, permite solo «Redes privadas». No lo uses en redes públicas.');
  for (const ip of targets) { try { const res = await fetch(`http://${ip}:${port}/${token ? `?k=${token}` : ''}`, { redirect: 'manual' }); console.log(`  ✓ responde en ${ip} (HTTP ${res.status})`); } catch { console.log(`  ✗ ${ip} no responde desde esta máquina`); } }
}
console.log('\nCtrl+C para detener.');
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { await srv.close(); process.exit(0); });
setInterval(() => {}, 1 << 30);
