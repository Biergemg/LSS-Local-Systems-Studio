// LSS WEB V10 — auditoría axe-core (WCAG 2.2 AA automatizable) sobre ruta × viewport. Escribe datos crudos; NO emite veredicto.
// Las rutas salen del check `routes` (sitio construido), no de una lista fija. Cero violaciones NO equivale a conformidad WCAG.
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startServer } from './lib/server.mjs';

const argv = process.argv.slice(2);
const val = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const out = val('--out'); const routesFile = val('--routes');
if (!out || !routesFile) { console.error('Uso: node run-axe.mjs --routes <routes.json> --out <archivo.json>'); process.exit(2); }
const cfg = JSON.parse(readFileSync(resolve('v10', 'qa.config.json'), 'utf8')).checks.find((c) => c.id === 'accessibility').axe;
const urls = JSON.parse(readFileSync(routesFile, 'utf8')).routes;
const H = { 320: 640, 1440: 900 };
const srv = await startServer(3108);
const browser = await chromium.launch(process.env.V10_BROWSER_CHANNEL ? { channel: process.env.V10_BROWSER_CHANNEL } : {});
const runs = []; let axeVersion = null;
try {
  for (const url of urls) for (const vp of cfg.viewports) {
    const ctx = await browser.newContext({ viewport: { width: Number(vp), height: H[vp] || 900 }, reducedMotion: 'reduce', locale: 'es-MX' });
    const page = await ctx.newPage(); await page.goto(srv.base + url, { waitUntil: 'networkidle' });
    const r = await new AxeBuilder({ page }).withTags(cfg.tags).analyze(); axeVersion = r.testEngine?.version || axeVersion;
    runs.push({ url, viewport: vp, browser: 'chromium', tags: cfg.tags, timestamp: new Date().toISOString(), passes: r.passes.length,
      violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map((n) => ({ target: n.target, html: n.html.slice(0, 200) })) })),
      incomplete: r.incomplete.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })), inapplicable: r.inapplicable.length });
    console.log(`axe ${url} @${vp}: passes=${r.passes.length} violations=${r.violations.length} incomplete=${r.incomplete.length}`);
    await ctx.close();
  }
} finally { await browser.close(); await srv.close(); }
writeFileSync(out, JSON.stringify({ tool: 'axe-core', version: axeVersion, note: 'Cobertura automatizable parcial de WCAG; requiere revisión manual con lector de pantalla.', runs }, null, 2));
console.log(`AXE DONE: ${runs.length} corridas → ${out}`);
