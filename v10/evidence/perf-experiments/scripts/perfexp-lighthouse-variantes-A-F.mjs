// Experimentos de rendimiento (NO son evidencia de QA ni entran al veredicto): una variable por vez sobre el build de producción.
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
const root = process.argv[2]; const outDir = process.argv[3]; const N = Number(process.argv[4] || 5);
const qa = join(root, 'v10', 'qa');
const imp = (p) => import(pathToFileURL(join(qa, 'node_modules', p)).href);
const lhMod = await imp('lighthouse/core/index.js'); const lighthouse = lhMod.default ?? lhMod.lighthouse;
const clMod = await imp('chrome-launcher/dist/index.js'); const chromeLauncher = clMod.default?.launch ? clMod.default : clMod;
const pwm = await imp('@playwright/test/index.mjs'); const chromium = (pwm.chromium ? pwm : (pwm.default ?? pwm)).chromium;
const { startServer } = await import(pathToFileURL(join(qa, 'scripts', 'lib', 'server.mjs')).href);

const SLOW = { rttMs: 150, throughputKbps: 1638.4, requestLatencyMs: 562.5, downloadThroughputKbps: 1474.56, uploadThroughputKbps: 675, cpuSlowdownMultiplier: 4 };
const FASTNET = { rttMs: 0, throughputKbps: 1e6, requestLatencyMs: 0, downloadThroughputKbps: 1e6, uploadThroughputKbps: 1e6, cpuSlowdownMultiplier: 4 };
const variants = [
  { name: 'A_base (CPUx4, red lenta)', settings: { throttlingMethod: 'simulate', throttling: SLOW } },
  { name: 'B_js_bloqueado', settings: { throttlingMethod: 'simulate', throttling: SLOW, blockedUrlPatterns: ['*/_next/static/chunks/*.js'] } },
  { name: 'C_fuentes_bloqueadas', settings: { throttlingMethod: 'simulate', throttling: SLOW, blockedUrlPatterns: ['*.woff2'] } },
  { name: 'D_CPUx1 (red lenta)', settings: { throttlingMethod: 'simulate', throttling: { ...SLOW, cpuSlowdownMultiplier: 1 } } },
  { name: 'E_red_rapida (CPUx4)', settings: { throttlingMethod: 'simulate', throttling: FASTNET } },
  { name: 'F_sin_throttling (observado)', settings: { throttlingMethod: 'provided' } },
];
const pages = ['/', '/servicios/presencia-digital'];
const srv = await startServer(3109);
const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ['--headless=new', '--no-sandbox'] });
const rows = [];
try {
  for (const v of variants) for (const url of pages) for (let i = 0; i < N; i++) {
    const r = await lighthouse(srv.base + url, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance'], formFactor: 'mobile', ...v.settings });
    const l = r.lhr; const a = l.audits;
    const el = a['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node;
    const row = { variant: v.name, url, i, lcp: Math.round(a['largest-contentful-paint'].numericValue), fcp: Math.round(a['first-contentful-paint'].numericValue), tbt: Math.round(a['total-blocking-time'].numericValue), cls: +a['cumulative-layout-shift'].numericValue.toFixed(3), bench: l.environment?.benchmarkIndex, lcpEl: el?.selector ?? null, warn: (l.runWarnings || []).length };
    rows.push(row);
    console.log(JSON.stringify(row));
  }
} finally { await chrome.kill(); await srv.close(); }
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'perf-experimentos.json'), JSON.stringify({ nota: 'Experimentos diagnósticos de una variable por vez; laboratorio; NO es evidencia de QA.', generatedAt: new Date().toISOString(), N, rows }, null, 2));
const med = (x) => { const s = [...x].sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
const groups = {};
for (const r of rows) (groups[r.variant + ' | ' + r.url] ??= []).push(r);
for (const [k, g] of Object.entries(groups)) console.log('RESUMEN', k, 'LCP med', med(g.map((x) => x.lcp)), 'rango', Math.min(...g.map((x) => x.lcp)) + '-' + Math.max(...g.map((x) => x.lcp)), '| FCP med', med(g.map((x) => x.fcp)), '| TBT med', med(g.map((x) => x.tbt)), 'rango', Math.min(...g.map((x) => x.tbt)) + '-' + Math.max(...g.map((x) => x.tbt)), '| bench', med(g.map((x) => x.bench || 0)), '| LCP el', [...new Set(g.map((x) => x.lcpEl))].join(' ; '));
console.log('PERFEXP DONE');
