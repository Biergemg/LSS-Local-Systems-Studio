// LSS WEB V10 — módulo OPCIONAL de pruebas del aviso de medición con consentimiento del sitio de LSS.
// Solo corre si v10/project.json declara features.lssConsent = true. Los demás clientes no cargan este archivo.
/* Contrato que se afirma: (1) antes de «Permitir» no se solicita NADA a Google ni a Meta; (2) la decisión se guarda y persiste; (3) «Permitir» carga
   la biblioteca de Google solo entonces; (4) revocar limpia las cookies de medición. Las peticiones a terceros se interceptan y se responden vacías. */
import { test, expect } from '@playwright/test';

const CONSENT_KEY = 'lss-tracking-consent-v2';
const TRACKERS = /googletagmanager\.com|google-analytics\.com|connect\.facebook\.net|facebook\.com\/tr/;
async function watchTrackers(page) {
  const seen = [];
  await page.route(TRACKERS, (route) => { seen.push(route.request().url()); return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); });
  return seen;
}
const consentValue = (page) => page.evaluate((k) => localStorage.getItem(k), CONSENT_KEY);

test('[consent] primera visita: se muestra el aviso y no se solicita nada a Google ni a Meta', async ({ page }) => {
  const seen = await watchTrackers(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('dialog', { name: 'Preferencias de privacidad' })).toBeVisible();
  expect(await consentValue(page)).toBeNull();
  expect(seen, `peticiones a terceros antes del consentimiento: ${seen.join(', ')}`).toEqual([]);
  expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined');
  expect(await page.locator('script[src*="googletagmanager"]').count()).toBe(0);
});

test('[consent] rechazar: se guarda «no», el aviso desaparece, persiste al recargar y no hay tráfico de terceros', async ({ page }) => {
  const seen = await watchTrackers(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Rechazar/ }).click();
  await expect(page.getByRole('dialog', { name: 'Preferencias de privacidad' })).toHaveCount(0);
  expect(await consentValue(page)).toBe('no');
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByRole('dialog', { name: 'Preferencias de privacidad' })).toHaveCount(0);
  expect(await consentValue(page)).toBe('no');
  expect(seen, `peticiones a terceros tras rechazar: ${seen.join(', ')}`).toEqual([]);
});

test('[consent] permitir: se guarda «yes» y solo entonces se solicita la biblioteca de Google; la decisión persiste', async ({ page }) => {
  const seen = await watchTrackers(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(seen).toEqual([]);
  await page.getByRole('button', { name: /^Permitir/ }).click();
  await expect.poll(() => seen.some((u) => /googletagmanager\.com\/gtag\/js\?id=G-[A-Z0-9]+/.test(u)), { timeout: 8000 }).toBe(true);
  expect(await consentValue(page)).toBe('yes');
  await expect(page.getByRole('dialog', { name: 'Preferencias de privacidad' })).toHaveCount(0);
  const antes = seen.length;
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByRole('dialog', { name: 'Preferencias de privacidad' })).toHaveCount(0);
  await expect.poll(() => seen.length, { timeout: 8000 }).toBeGreaterThan(antes);
});

test('[consent] revocar desde «Preferencias de privacidad» tras aceptar: guarda «no» y borra las cookies _ga', async ({ page, context, baseURL }) => {
  await watchTrackers(page);
  await context.addInitScript((k) => { try { if (localStorage.getItem(k) === null) localStorage.setItem(k, 'yes'); } catch { /* sin almacenamiento */ } }, CONSENT_KEY);
  await context.addCookies([{ name: '_ga', value: 'GA1.1.111.222', url: baseURL }, { name: '_ga_ABC123', value: 'GS1.1.111.222', url: baseURL }]);
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(await consentValue(page)).toBe('yes');
  await page.getByRole('button', { name: 'Preferencias de privacidad' }).click();
  await expect(page.getByRole('dialog', { name: 'Preferencias de privacidad' })).toBeVisible();
  await page.getByRole('button', { name: /^Rechazar/ }).click();
  await expect.poll(async () => (await context.cookies()).filter((c) => c.name === '_ga' || c.name.startsWith('_ga_')).length, { timeout: 8000 }).toBe(0);
  await expect.poll(() => consentValue(page).catch(() => null), { timeout: 8000 }).toBe('no');
});
