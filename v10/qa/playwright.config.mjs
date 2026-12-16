// LSS WEB V10 — configuración de Playwright. Matriz: navegador × ancho de viewport (nombre de proyecto = "<navegador>-<ancho>").
// El veredicto NO lo emite este archivo: v10/lib/qa-eval.mjs lo reconstruye desde el JSON crudo del reporter.
// Nada aquí conoce rutas de un cliente: las rutas llegan en V10_ROUTES_FILE (check `routes`) y los rasgos propios del proyecto en v10/project.json.
import { defineConfig, devices } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const PORT = 3107;
const project = (() => { const p = resolve('..', '..', 'v10', 'project.json'); return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {}; })();
const H = { 320: 640, 390: 844, 768: 1024, 1440: 900 };
const base = { chromium: devices['Desktop Chrome'], firefox: devices['Desktop Firefox'], webkit: devices['Desktop Safari'] };
const channel = process.env.V10_BROWSER_CHANNEL; // opcional: usar un Chrome instalado si no hay navegadores de Playwright
const proj = (browser, w) => ({ name: `${browser}-${w}`, use: { ...base[browser], ...(channel && browser === 'chromium' ? { channel } : {}), viewport: { width: w, height: H[w] }, ...(w < 768 && browser !== 'firefox' ? { hasTouch: true } : {}) } });

export default defineConfig({
  testDir: './tests',
  testMatch: ['site.spec.mjs', ...(project.features?.lssConsent ? ['features/lss-consent.spec.mjs'] : [])],
  outputDir: '../../test-results',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  forbidOnly: true,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [['json'], ['list']],
  grepInvert: process.env.V10_VISUAL ? undefined : /\[visual\]/,
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure', screenshot: 'only-on-failure', locale: project.locale || 'es-MX', timezoneId: 'America/Monterrey' },
  webServer: { command: `node v10/qa/scripts/serve.mjs --port ${PORT}`, cwd: '../..', url: `http://127.0.0.1:${PORT}`, reuseExistingServer: false, timeout: 120_000 },
  projects: [
    ...[320, 390, 768, 1440].map((w) => proj('chromium', w)),
    ...[390, 1440].map((w) => proj('firefox', w)),
    ...[390, 1440].map((w) => proj('webkit', w)),
  ],
});
