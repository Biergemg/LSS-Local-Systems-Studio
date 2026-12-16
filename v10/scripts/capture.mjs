#!/usr/bin/env node
// LSS WEB V10 — capturas REALES del sitio construido, por ruta × viewport, con manifiesto verificable (hash, commit, huella del código).
//   node v10/scripts/capture.mjs --run <runId> [--viewports 390,768,1440] [--styleframes] [--motion]
// Requiere árbol limpio y un build vigente. Las capturas alimentan el gate `critique` y, con --styleframes, también las imágenes de `styleframes`
// (desktop-*.png / mobile-*.png): el resultado visual real sustituye a las maquetas aparte. Sin navegador, falla: nunca se describe en lugar de capturar.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { head, materialDigest, dirtyMaterial } from '../lib/git.mjs';
import { startServer } from '../qa/scripts/lib/server.mjs';
import { listPages } from '../qa/scripts/lib/site.mjs';

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const root = resolve(val('--root', resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')));
const runId = val('--run');
if (!/^[a-z0-9][a-z0-9-]{5,63}$/.test(runId || '')) { console.error('Uso: node v10/scripts/capture.mjs --run <runId> [--viewports 390,768,1440] [--styleframes] [--motion]'); process.exit(2); }
const runDir = join(root, 'v10', 'runs', runId);
if (!existsSync(join(runDir, 'manifest.json'))) { console.error(`No existe el expediente ${runId}`); process.exit(2); }
const dirty = dirtyMaterial(root);
if (dirty.length) { console.error('CAPTURA REHÚSA: hay cambios sin confirmar (' + dirty.slice(0, 5).join(', ') + '). Confirma con git commit para que la captura corresponda al código actual.'); process.exit(3); }
const VP = { 390: 844, 768: 1024, 1440: 900, 320: 640 };
const widths = val('--viewports', '390,768,1440').split(',').map(Number).filter((w) => VP[w]);
const require = createRequire(join(root, 'v10', 'qa', 'package.json'));
const { chromium } = require('@playwright/test');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const slug = (r) => (r === '/' ? 'home' : r.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/-$/, '').toLowerCase());

const capDir = join(runDir, 'captures'); rmSync(capDir, { recursive: true, force: true }); mkdirSync(capDir, { recursive: true });
let srv; try { srv = await startServer(3111, root); } catch (e) { console.error('CAPTURA FALLA: ' + e.message); process.exit(1); }
const routes = [...listPages(srv.site).keys()].sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
let browser; try { browser = await chromium.launch(process.env.V10_BROWSER_CHANNEL ? { channel: process.env.V10_BROWSER_CHANNEL } : {}); } catch (e) { await srv.close(); console.error('CAPTURA FALLA: no arranca el navegador (' + String(e.message).split('\n')[0] + '). Instala el motor: npx playwright install chromium (en v10/qa) o usa V10_BROWSER_CHANNEL=chrome.'); process.exit(1); }
const shots = []; const overflow = [];
try {
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: VP[w] }, deviceScaleFactor: w <= 768 ? 2 : 1, hasTouch: w < 768, isMobile: w < 768, reducedMotion: argv.includes('--motion') ? 'no-preference' : 'reduce', locale: srv.site.project.locale || 'es-MX' });
    const page = await ctx.newPage();
    for (const route of routes) {
      await page.goto(srv.base + route, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      if (m.sw > m.cw + 1) overflow.push(`${route}@${w}: ${m.sw}>${m.cw}`);
      for (const kind of ['fold', 'full']) {
        const file = `${slug(route)}__${w}__${kind}.png`;
        await page.screenshot({ path: join(capDir, file), fullPage: kind === 'full' });
        const b = readFileSync(join(capDir, file));
        shots.push({ file, route, viewport: w, kind, width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length, sha256: sha(b) });
      }
      console.log(`captura ${route} @${w}`);
    }
    await ctx.close();
  }
} finally { await browser.close(); await srv.close(); }
const commit = head(root);
writeFileSync(join(capDir, 'captures.json'), JSON.stringify({ schema: 'lss-web-v10/captures/1', runId, commit, materialDigest: materialDigest(root, commit).digest, dirty: [], createdAt: new Date().toISOString(), reducedMotion: !argv.includes('--motion'), routes, viewports: widths, horizontalOverflow: overflow, shots }, null, 2) + '\n');
if (argv.includes('--styleframes')) {
  const sf = join(runDir, 'styleframes'); mkdirSync(sf, { recursive: true });
  for (const s of shots) if (s.kind === 'fold' && (s.viewport === 1440 || s.viewport === 390)) copyFileSync(join(capDir, s.file), join(sf, `${s.viewport === 1440 ? 'desktop' : 'mobile'}-${slug(s.route)}.png`));
  console.log('Styleframes copiados desde las capturas (desktop-*.png y mobile-*.png).');
}
console.log(`CAPTURAS OK: ${shots.length} imágenes en ${capDir}${overflow.length ? '\n¡DESBORDE HORIZONTAL detectado: ' + overflow.join(', ') + '!' : ''}`);
process.exit(overflow.length ? 1 : 0);
