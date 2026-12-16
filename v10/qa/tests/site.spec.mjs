// LSS WEB V10 — pruebas de navegador GENÉRICAS (sirven a cualquier cliente). La etiqueta [x] en el título define a qué check del contrato contribuye.
// Las rutas se descubren en el sitio construido (V10_ROUTES_FILE); lo propio de cada proyecto está en v10/project.json.
import { test, expect } from '@playwright/test';
import { loadRoutes, loadProject } from './lib.mjs';

const ROUTES = loadRoutes();
const PROJECT = loadProject();
const CTA_RE = new RegExp(PROJECT.cta?.primary || '^(https://wa\\.me/|tel:|mailto:|/contacto|#contacto)');

for (const route of ROUTES) {
  test(`[browser] ${route} carga sin errores, con idioma, título y un único h1`, async ({ page }) => {
    const errors = []; const failed = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).origin === new URL(page.url() || 'http://127.0.0.1:3107').origin) failed.push(`${r.status()} ${r.url()}`); });
    const res = await page.goto(route, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + String(PROJECT.locale || 'es').split('-')[0]));
    expect((await page.title()).trim().length).toBeGreaterThan(8);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(errors, errors.join('\n')).toEqual([]);
    expect(failed, failed.join('\n')).toEqual([]);
  });

  test(`[responsive] ${route} no desborda horizontalmente (reflujo, WCAG 1.4.10 a 320 px)`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'networkidle' });
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(m.sw, `scrollWidth ${m.sw} > clientWidth ${m.cw}`).toBeLessThanOrEqual(m.cw + 1);
    const offenders = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > document.documentElement.clientWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('[aria-hidden="true"]') && !e.closest('[data-v10-allow-overflow]'); }).slice(0, 5).map((e) => e.tagName + '.' + e.className));
    expect(offenders, `elementos fuera del viewport: ${offenders.join(', ')}`).toEqual([]);
  });
}

test('[browser] la portada tiene marcos semánticos (main, navegación, pie) y un solo main', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('main')).toHaveCount(1);
  expect(await page.locator('header, nav, [role="navigation"]').count(), 'sin cabecera ni navegación').toBeGreaterThan(0);
  expect(await page.locator('footer, [role="contentinfo"]').count(), 'sin pie de página').toBeGreaterThan(0);
});

test('[browser] las imágenes declaran texto alternativo y ninguna está rota', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const bad = await page.evaluate(() => [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt') || (i.complete && i.naturalWidth === 0 && i.currentSrc)).map((i) => i.currentSrc || i.src).slice(0, 5));
  expect(bad, `imágenes sin alt o rotas: ${bad.join(', ')}`).toEqual([]);
});

test('[responsive] la primera pantalla muestra el titular y no necesita desplazamiento horizontal', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const h1 = await page.locator('h1').first().boundingBox();
  expect(h1, 'h1 sin caja visible').not.toBeNull();
  expect(h1.y, 'el h1 empieza fuera de la primera pantalla').toBeLessThan(page.viewportSize().height);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sw).toBeLessThanOrEqual(1);
});

test('[browser] una ruta inexistente responde 404 con navegación de regreso', async ({ page }) => {
  const res = await page.goto('/ruta-que-no-existe-v10', { waitUntil: 'domcontentloaded' });
  expect(res?.status()).toBe(404);
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
});

/* LÍMITE DEL MOTOR (sondeado en esta máquina): el WebKit de Playwright no lleva el foco a los enlaces con Tab; solo a controles de formulario y <summary>.
   Por eso, en WebKit no se afirma el recorrido real por teclado de enlaces; Chromium y Firefox sí lo verifican. */
const tabKey = 'Tab';

test('[keyboard] el foco avanza con Tab, siempre es visible, tiene nombre accesible y no hay trampas', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const seen = []; let left = false;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press(tabKey);
    const info = await page.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      // Nombre accesible simplificado (orden de la especificación): aria-labelledby, aria-label, <label> asociada o envolvente, contenido, alt/value/title.
      const byIds = (e.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent || '').join(' ');
      const byLabel = e.labels && e.labels.length ? [...e.labels].map((l) => l.textContent || '').join(' ') : '';
      const isBtnInput = e.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(e.getAttribute('type') || '');
      const name = (byIds || e.getAttribute('aria-label') || byLabel || e.textContent || e.getAttribute('alt') || (isBtnInput ? e.getAttribute('value') : '') || e.getAttribute('title') || '').trim();
      return { tag: e.tagName, name, w: r.width, h: r.height, outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0, shadow: cs.boxShadow !== 'none', href: e.getAttribute('href') };
    });
    if (!info) { left = true; break; }
    seen.push(info);
  }
  expect(seen.length, 'ningún elemento recibió foco').toBeGreaterThan(3);
  for (const s of seen) {
    expect(s.w * s.h, `elemento enfocado sin área visible: ${JSON.stringify(s)}`).toBeGreaterThan(0);
    expect(s.name.length, `elemento enfocado sin nombre accesible: ${JSON.stringify(s)}`).toBeGreaterThan(0);
    expect(s.outline || s.shadow, `sin indicador de foco: ${JSON.stringify(s)}`).toBe(true);
  }
  const uniq = new Set(seen.map((s) => `${s.tag}|${s.name}|${s.href}`));
  expect(left || uniq.size > 3, 'posible trampa de foco').toBe(true);
});

test('[keyboard] el primer Tab ofrece saltar al contenido y Enter mueve el foco al destino', async ({ page, browserName }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  if (browserName === 'webkit') await page.evaluate(() => document.querySelector('a[href], button, input, select, textarea, summary, [tabindex]')?.focus());
  else await page.keyboard.press(tabKey);
  const first = await page.evaluate(() => ({ href: document.activeElement?.getAttribute('href'), text: document.activeElement?.textContent?.trim() }));
  expect(String(first.href), `primer elemento enfocable: ${JSON.stringify(first)}`).toMatch(/^#/);
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => location.hash)).toBe(first.href);
  await expect(page.locator(first.href)).toBeVisible();
});

test('[keyboard] el menú móvil (si existe) se abre con teclado, expone aria-expanded y Escape devuelve el foco; si no hay menú, la navegación es visible', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const toggle = page.locator('header button[aria-expanded], nav button[aria-expanded], button.nav-toggle').first();
  if (await toggle.count() && await toggle.isVisible()) {
    await toggle.focus(); await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  } else {
    const links = page.locator('header a[href], nav a[href]');
    expect(await links.count(), 'sin menú desplegable y sin enlaces de navegación visibles').toBeGreaterThan(0);
    await expect(links.first()).toBeVisible();
  }
});

test('[reduced-motion] con prefers-reduced-motion: reduce no hay animaciones infinitas ni scroll suave', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  const r = await page.evaluate(() => ({
    smooth: getComputedStyle(document.documentElement).scrollBehavior === 'smooth',
    infinite: [...document.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return cs.animationName !== 'none' && cs.animationIterationCount === 'infinite' && parseFloat(cs.animationDuration) > 0; }).slice(0, 5).map((e) => e.tagName + '.' + e.className),
    running: document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length,
  }));
  expect(r.smooth, 'scroll-behavior: smooth con movimiento reducido').toBe(false);
  expect(r.infinite, `animaciones infinitas: ${r.infinite.join(', ')}`).toEqual([]);
  expect(r.running).toBe(0);
});

test('[reduced-motion] la información esencial sigue visible con movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toBeVisible();
  const hidden = await page.evaluate(() => [...document.querySelectorAll('main h2, main h3, main p')].filter((e) => { const cs = getComputedStyle(e); return cs.opacity === '0' || cs.visibility === 'hidden'; }).length);
  expect(hidden, 'contenido oculto por animación de entrada con movimiento reducido').toBe(0);
});

test('[cta] hay una acción principal de contacto con destino válido y visible sin desplazarse', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const links = await page.locator('a[href]').evaluateAll((as) => as.map((a) => ({ href: a.getAttribute('href') || '', abs: a.href, target: a.target, rel: a.rel, vis: (() => { const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.top < innerHeight && r.bottom > 0; })() })));
  const cta = links.filter((l) => CTA_RE.test(l.href) || CTA_RE.test(l.abs));
  expect(cta.length, `no hay CTA que cumpla ${CTA_RE} (ver project.cta.primary)`).toBeGreaterThan(0);
  for (const l of cta) {
    if (/^https:\/\/wa\.me\//.test(l.abs)) expect(l.abs).toMatch(/^https:\/\/wa\.me\/\d{10,15}(\?text=.+)?$/);
    if (/^mailto:/.test(l.href)) expect(l.href).toMatch(/^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}(\?.*)?$/i);
    if (/^tel:/.test(l.href)) expect(l.href).toMatch(/^tel:\+?\d{7,15}$/);
    if (l.target === '_blank') expect(l.rel).toMatch(/noopener/);
  }
  expect(cta.some((l) => l.vis), 'ningún CTA visible en el primer viewport (puede estar solo en el menú móvil)').toBe(true);
});

test('[cta] enlaces mailto/tel con formato válido y controles con objetivo táctil ≥ 24 px', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const bad = await page.evaluate(() => [...document.querySelectorAll('a[href^="mailto:"],a[href^="tel:"]')].filter((a) => !(/^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}(\?.*)?$/i.test(a.getAttribute('href')) || /^tel:\+?\d{7,15}$/.test(a.getAttribute('href')))).map((a) => a.getAttribute('href')));
  expect(bad).toEqual([]);
  const small = await page.evaluate(() => [...document.querySelectorAll('button, [role="button"], a.btn, a[class*="btn"], a[class*="cta"], a[class*="button"]')].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return cs.display !== 'none' && r.width > 0 && (r.width < 24 || r.height < 24); }).map((e) => e.outerHTML.slice(0, 80)));
  expect(small, `objetivos < 24 px (WCAG 2.5.8): ${small.join(' | ')}`).toEqual([]);
});

test('[visual] captura de página completa estable (regresión visual; baseline aprobada por humano)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page).toHaveScreenshot('home.png', { fullPage: true, maxDiffPixelRatio: 0.01 });
});
