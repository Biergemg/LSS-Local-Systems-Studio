// Experimento 2 (diagnóstico, NO evidencia de QA): tiempos REALES con throttling aplicado por CDP (sin modelo Lantern).
// Compara visitante nuevo (banner de consentimiento visible) vs recurrente (decisión guardada) y sin/ con throttling.
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
const root = process.argv[2]; const outDir = process.argv[3]; const N = Number(process.argv[4] || 6);
const qa = join(root, 'v10', 'qa');
const pwm = await import(pathToFileURL(join(qa, 'node_modules', '@playwright', 'test', 'index.mjs')).href);
const chromium = (pwm.chromium ? pwm : (pwm.default ?? pwm)).chromium;
const { startServer } = await import(pathToFileURL(join(qa, 'scripts', 'lib', 'server.mjs')).href);
const srv = await startServer(3110);
const browser = await chromium.launch();
const pages = ['/', '/servicios/presencia-digital'];
const conds = [
  { name: 'sin_throttle|nuevo', throttle: false, returning: false },
  { name: 'sin_throttle|recurrente', throttle: false, returning: true },
  { name: 'CPUx4+red_lenta|nuevo', throttle: true, returning: false },
  { name: 'CPUx4+red_lenta|recurrente', throttle: true, returning: true },
];
const rows = [];
const INIT = `
window.__lcp = []; window.__lt = []; window.__fcp = null;
new PerformanceObserver((l) => { for (const e of l.getEntries()) { const el = e.element; window.__lcp.push({ t: Math.round(e.startTime), size: e.size, tag: el ? el.tagName + '.' + (el.className || '') + (el.closest && el.closest('.privacy-consent') ? ' [banner]' : '') : null }); } }).observe({ type: 'largest-contentful-paint', buffered: true });
new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__fcp = Math.round(e.startTime); }).observe({ type: 'paint', buffered: true });
`;
try {
  for (const c of conds) for (const url of pages) for (let i = 0; i < N; i++) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
    if (c.returning) await ctx.addInitScript("try{localStorage.setItem('lss-tracking-consent-v2','no')}catch(e){}");
    await ctx.addInitScript(INIT);
    const page = await ctx.newPage();
    if (c.throttle) {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: Math.round(1474.56 * 1024 / 8), uploadThroughput: Math.round(675 * 1024 / 8) });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    }
    await page.goto(srv.base + url, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(c.throttle ? 7000 : 3000);
    const m = await page.evaluate(() => ({ lcp: window.__lcp, lt: window.__lt, fcp: window.__fcp, banner: !!document.querySelector('.privacy-consent'), bench: null }));
    const last = m.lcp[m.lcp.length - 1] || {};
    const afterFcp = m.lt.filter(([s]) => s >= (m.fcp || 0));
    const tbtLike = afterFcp.reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
    const row = { cond: c.name, url, i, fcp: m.fcp, lcp: last.t, lcpEl: last.tag, lcpCandidates: m.lcp.map((x) => x.t + ':' + x.tag).join(' > '), banner: m.banner, longtasks: m.lt.length, tbtLike };
    rows.push(row); console.log(JSON.stringify(row));
    await ctx.close();
  }
} finally { await browser.close(); await srv.close(); }
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'lcp-aplicado-banner.json'), JSON.stringify({ nota: 'Throttling aplicado por CDP (CPU x4, 1.6 Mbps/150 ms). Diagnóstico; NO es evidencia de QA.', generatedAt: new Date().toISOString(), N, rows }, null, 2));
const med = (x) => { const s = x.filter((v) => v != null).sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
const g = {};
for (const r of rows) (g[r.cond + ' | ' + r.url] ??= []).push(r);
for (const [k, a] of Object.entries(g)) console.log('RESUMEN', k, '| FCP med', med(a.map((x) => x.fcp)), '| LCP med', med(a.map((x) => x.lcp)), 'rango', Math.min(...a.map((x) => x.lcp ?? 0)) + '-' + Math.max(...a.map((x) => x.lcp ?? 0)), '| TBT-like med', med(a.map((x) => x.tbtLike)), '| banner', a.filter((x) => x.banner).length + '/' + a.length, '| LCP el', [...new Set(a.map((x) => x.lcpEl))].join(' ; '));
console.log('LCPEXP DONE');
