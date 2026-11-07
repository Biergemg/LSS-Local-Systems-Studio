// LSS WEB V10 — pruebas de navegador. La etiqueta [x] en el título define a qué check del contrato contribuye.
import { test, expect } from '@playwright/test';

const ROUTES = ['/', '/privacidad', '/terminos', '/servicios/presencia-digital'];

for (const route of ROUTES) {
  test(`[browser] ${route} carga sin errores, con idioma, título y un único h1`, async ({ page }) => {
    const errors = []; const failed = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).origin === new URL(page.url() || 'http://127.0.0.1:3107').origin) failed.push(`${r.status()} ${r.url()}`); });
    const res = await page.goto(route, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', /^es/);
    expect((await page.title()).trim().length).toBeGreaterThan(8);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(errors, errors.join('\n')).toEqual([]);
    expect(failed, failed.join('\n')).toEqual([]);
  });

  test(`[responsive] ${route} no desborda horizontalmente (reflujo, WCAG 1.4.10 a 320 px)`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'networkidle' });
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(m.sw, `scrollWidth ${m.sw} > clientWidth ${m.cw}`).toBeLessThanOrEqual(m.cw + 1);
    const offenders = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > document.documentElement.clientWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('[aria-hidden="true"]'); }).slice(0, 5).map((e) => e.tagName + '.' + e.className));
    expect(offenders, `elementos fuera del viewport: ${offenders.join(', ')}`).toEqual([]);
  });
}

test('[browser] una ruta inexistente responde 404 con navegación de regreso', async ({ page }) => {
  const res = await page.goto('/ruta-que-no-existe-v10', { waitUntil: 'domcontentloaded' });
  expect(res?.status()).toBe(404);
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
});

/* LÍMITE DEL MOTOR (sondeado en esta máquina): el WebKit de Playwright no lleva el foco a los enlaces con Tab ni con Alt+Tab; solo a
   controles de formulario y <summary> (política de Safari: «Tab resalta cada elemento» desactivado por defecto). Por eso, en WebKit
   NO se puede afirmar el recorrido real por teclado de los enlaces: se verifica el orden DOM del primer elemento enfocable y el
   comportamiento del enlace al recibir el foco, y el recorrido real con Opción+Tab queda como comprobación manual (gate device-qa).
   Chromium y Firefox sí recorren enlaces con Tab y son los que verifican el recorrido completo. */
const tabKey = 'Tab';

test('[keyboard] el foco avanza con Tab, siempre es visible, tiene nombre accesible y no hay trampas', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const seen = []; let left = false;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press(tabKey);
    const info = await page.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      const name = (e.getAttribute('aria-label') || e.textContent || e.getAttribute('title') || '').trim();
      return { tag: e.tagName, name, w: r.width, h: r.height, outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0, shadow: cs.boxShadow !== 'none', bg: cs.backgroundColor, inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, id: e.id, href: e.getAttribute('href') };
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

test('[keyboard] el menú móvil se abre con teclado, expone aria-expanded y Escape devuelve el foco al botón', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const toggle = page.locator('button.nav-toggle');
  if (await toggle.isVisible()) {
    await toggle.focus(); await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  } else {
    await expect(page.locator('.nav-links a').first()).toBeVisible();
    const n = await page.locator('.nav-links a').count(); expect(n).toBeGreaterThan(1);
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

test('[cta] los CTA de WhatsApp son enlaces seguros, con destino válido y uno es visible sin desplazarse', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const links = await page.locator('a[href^="https://wa.me/"]').evaluateAll((as) => as.map((a) => ({ href: a.href, target: a.target, rel: a.rel, vis: (() => { const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.top < innerHeight && r.bottom > 0; })() })));
  expect(links.length, 'no hay CTA de WhatsApp').toBeGreaterThan(0);
  for (const l of links) { expect(l.href).toMatch(/^https:\/\/wa\.me\/\d{10,15}(\?text=.+)?$/); if (l.target === '_blank') expect(l.rel).toMatch(/noopener/); }
  expect(links.some((l) => l.vis), 'ningún CTA visible en el primer viewport (puede estar solo en el menú móvil)').toBe(true);
});

test('[cta] los enlaces mailto/tel y de redes tienen formato válido y los CTA tienen objetivo táctil ≥ 24 px', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const bad = await page.evaluate(() => [...document.querySelectorAll('a[href^="mailto:"],a[href^="tel:"]')].filter((a) => !(/^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(a.getAttribute('href')) || /^tel:\+?\d{7,15}$/.test(a.getAttribute('href')))).map((a) => a.getAttribute('href')));
  expect(bad).toEqual([]);
  const small = await page.evaluate(() => [...document.querySelectorAll('a.btn, button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 24 || r.height < 24); }).map((e) => e.outerHTML.slice(0, 80)));
  expect(small, `objetivos < 24 px (WCAG 2.5.8): ${small.join(' | ')}`).toEqual([]);
});

test('[visual] captura de página completa estable (regresión visual; baseline aprobada por humano)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page).toHaveScreenshot('home.png', { fullPage: true, maxDiffPixelRatio: 0.01 });
});
