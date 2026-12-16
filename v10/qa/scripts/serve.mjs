// Sirve el sitio construido del proyecto actual (cwd = raíz del proyecto) y permanece vivo. Lo usa Playwright como webServer.
import { startServer } from './lib/server.mjs';
const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const srv = await startServer(Number(val('--port', '3107')), process.cwd(), { host: val('--host', '127.0.0.1') });
console.log(`SERVING ${srv.site.kind} ${srv.site.dir} → ${srv.base}`);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { await srv.close(); process.exit(0); });
setInterval(() => {}, 1 << 30);
