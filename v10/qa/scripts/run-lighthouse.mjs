// LSS WEB V10 — Lighthouse (LABORATORIO) con perfil controlado. Escribe LHR crudos (subconjunto sin modificar); NO emite veredicto.
// Lighthouse es laboratorio: no sustituye CWV de campo (CrUX/RUM, percentil 75 a 28 días). INP no se mide aquí (TBT es proxy).
// Las URL medidas salen del check `routes` (raíz + hasta 3 rutas del sitio construido), no de una lista fija.
import lighthouse from 'lighthouse';
import { chromium } from '@playwright/test';
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startServer } from './lib/server.mjs';

const argv = process.argv.slice(2);
const val = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const out = val('--out'); const routesFile = val('--routes');
if (!out || !routesFile) { console.error('Uso: node run-lighthouse.mjs --routes <routes.json> --out <archivo.json>'); process.exit(2); }
const cfg = JSON.parse(readFileSync(resolve('v10', 'qa.config.json'), 'utf8')).checks.find((c) => c.id === 'performance').lighthouse;
const urls = JSON.parse(readFileSync(routesFile, 'utf8')).lighthouse;
const KEEP = ['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time', 'first-contentful-paint', 'speed-index', 'interactive', 'resource-summary', 'server-response-time', 'render-blocking-resources', 'unused-javascript', 'uses-optimized-images', 'modern-image-formats', 'font-display',
  'largest-contentful-paint-element', 'lcp-breakdown-insight', 'render-blocking-insight', 'forced-reflow-insight', 'network-dependency-tree-insight', 'legacy-javascript-insight', 'dom-size-insight', 'long-tasks', 'bootup-time', 'mainthread-work-breakdown', 'network-requests'];
const srv = await startServer(3109);
// Navegador: el Chromium de Playwright con depuración remota (sin chrome-launcher, que en WSL convierte rutas a Windows y falla o ensucia el árbol).
const lhPort = 9300 + Math.floor(Math.random() * 600);
const lhBrowser = await chromium.launch({ ...(process.env.V10_BROWSER_CHANNEL ? { channel: process.env.V10_BROWSER_CHANNEL } : {}), args: [`--remote-debugging-port=${lhPort}`, '--no-sandbox'] });
const chrome = { port: lhPort, kill: () => lhBrowser.close() };
const runs = [];
try {
  for (const ff of cfg.formFactors) {
    const config = ff === 'desktop' ? (await import('lighthouse/core/config/desktop-config.js')).default : undefined;
    for (const url of urls) for (let i = 0; i < cfg.runs; i++) {
      const r = await lighthouse(srv.base + url, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'], formFactor: ff, ...(ff === 'desktop' ? { screenEmulation: { disabled: true } } : {}) }, config);
      const l = r.lhr;
      runs.push({ url, formFactor: ff, runIndex: i, lhr: { lighthouseVersion: l.lighthouseVersion, fetchTime: l.fetchTime, requestedUrl: l.requestedUrl, finalDisplayedUrl: l.finalDisplayedUrl, userAgent: l.userAgent, environment: l.environment, configSettings: { formFactor: l.configSettings.formFactor, throttlingMethod: l.configSettings.throttlingMethod, throttling: l.configSettings.throttling }, runWarnings: l.runWarnings,
        categories: Object.fromEntries(Object.entries(l.categories).map(([k, v]) => [k, v.score])), audits: Object.fromEntries(KEEP.filter((k) => l.audits[k]).map((k) => [k, l.audits[k]])) } });
      console.log(`lighthouse ${ff} ${url} #${i}: LCP=${Math.round(l.audits['largest-contentful-paint'].numericValue)}ms CLS=${l.audits['cumulative-layout-shift'].numericValue.toFixed(3)} TBT=${Math.round(l.audits['total-blocking-time'].numericValue)}ms perf=${l.categories.performance.score}`);
    }
  }
} finally { await chrome.kill(); await srv.close(); }
writeFileSync(out, JSON.stringify({ tool: 'lighthouse', note: 'Datos de laboratorio; no son Core Web Vitals de campo.', runs }, null, 2));
console.log(`LIGHTHOUSE DONE: ${runs.length} corridas → ${out}`);
