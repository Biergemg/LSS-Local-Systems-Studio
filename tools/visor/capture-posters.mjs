// Genera los carteles estáticos (public/visor/posters/k{0,1,2,4,5,6}-{l,p}.jpg) con el motor real, sin texto de página.
// Uso: node capture-posters.mjs <urlBase> <carpetaSalida> <rutaA-playwright-package.json>
// Los carteles solo se muestran cuando no hay WebGL / movimiento reducido (ver globals.css). Regenerar si cambia engine.js.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const [,, base, out, pw] = process.argv;
const require = createRequire(pw);
const { chromium } = require('playwright');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const SIZES = { l: { width: 1280, height: 720 }, p: { width: 720, height: 900 } };
for (const [tag, vp] of Object.entries(SIZES)) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, locale: 'es-MX' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lss-tracking-consent-v2', 'no'); } catch { /* sin almacenamiento */ } });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'load' });
  await page.mouse.wheel(0, 1);
  await page.waitForFunction(() => document.documentElement.classList.contains('gl'), null, { timeout: 60000 });
  await page.addStyleTag({ content: 'main,.nav,.footer,.wa-float,.privacy-consent,.stage-shade,.tc{visibility:hidden!important}' });
  for (const k of [0, 1, 2, 4, 5, 6]) {
    await page.evaluate((kk) => window.__lssVisor.setKf(kk), k);
    await page.waitForTimeout(3200);
    await page.screenshot({ path: `${out}/k${k}-${tag}.jpg`, type: 'jpeg', quality: 72 });
  }
  await ctx.close();
}
await browser.close();
console.log('OK');
