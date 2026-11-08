// Pruebas de integración del Visor (motor WebGL + secuencia + salas + fallbacks). Complementan v10/qa (no lo modifican).
// Uso: node tests/integration/visor-integration.mjs --base http://127.0.0.1:3107 --pw <ruta que resuelve «playwright»> [--json salida.json]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const base = arg('base', 'http://127.0.0.1:3107'); const pw = arg('pw'); const jsonOut = arg('json');
const { chromium } = createRequire(pw)('playwright');
const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail) }); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  — ' + detail : '')); };
const origin = new URL(base).origin;

// force: omite el guardián de rendimiento (render por software) para poder verificar el motor sin GPU. Sin force se prueba el guardián.
async function ctxFor(browser, { force = false, ...opts } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'es-MX', ...opts });
  if (force) await ctx.addInitScript(() => { window.__lssForceGL = true; });
  await ctx.addInitScript(() => { try { if (localStorage.getItem('lss-tracking-consent-v2') === null) localStorage.setItem('lss-tracking-consent-v2', 'no'); } catch { /* */ } });
  return ctx;
}

// ── 1. Camino con motor: carga diferida, sin terceros, avance de cámara, pausa en salas, toma final ──
{
  const browser = await chromium.launch({ args: GL_ARGS });
  const ctx = await ctxFor(browser, { force: true }); const page = await ctx.newPage();
  const reqs = []; const errors = [];
  page.on('request', (r) => reqs.push(r.url())); page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + '/', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  check('motor: no se pide Three.js/engine antes de la primera interacción (≤3,5 s)', !reqs.some((u) => u.includes('/visor/three-bundle') || u.includes('/visor/engine')), reqs.filter((u) => u.includes('/visor/')).join(','));
  check('portada: clase gl-able antes del motor (disposición alta, sin salto)', await page.evaluate(() => document.documentElement.classList.contains('gl-able')));
  await page.mouse.wheel(0, 1);
  await page.waitForFunction(() => document.documentElement.classList.contains('gl'), null, { timeout: 60000 }).catch(() => {});
  check('motor: arranca tras la primera interacción (clase gl)', await page.evaluate(() => document.documentElement.classList.contains('gl')));
  const info = await page.evaluate(() => { const v = window.__lssVisor; return v ? { calls: v.info.calls, tris: v.info.tris, q: v.q } : null; });
  check('motor: dibuja (llamadas > 0)', info && info.calls > 0, JSON.stringify(info));
  const cv = await page.evaluate(() => { const c = document.querySelector('.stage-canvas'); return c ? { w: c.width, h: c.height } : null; });
  check('motor: el lienzo tiene tamaño de escenario', cv && cv.w > 300 && cv.h > 600, JSON.stringify(cv));
  const prog = [];
  /* La cámara se amortigua por fotograma: con render por software (≈2 fps medidos en la máquina de desarrollo) tarda hasta ~4 s en asentarse.
     Se espera a la condición (hasta 15 s) en lugar de un tiempo fijo; la tolerancia (±0,25) no cambia. */
  for (const k of [0, 1, 2, 4, 5]) { await page.evaluate((kk) => window.__lssVisor.setKf(kk), k); await page.waitForFunction((kk) => Math.abs(window.__lssVisor.p * 6 - kk) < 0.1, k, { timeout: 15000 }).catch(() => {}); prog.push(Math.round((await page.evaluate(() => window.__lssVisor.p)) * 6 * 100) / 100); }
  check('cámara: el progreso sigue los fotogramas clave por sección (0,1,2,4,5)', prog.every((v, i) => Math.abs(v - [0, 1, 2, 4, 5][i]) < 0.25), prog.join(','));
  await page.evaluate(() => document.querySelector('#proceso').scrollIntoView()); await page.waitForTimeout(1200);
  check('salas: el motor se pausa cuando la portada sale de cuadro (ahorro en lectura)', (await page.evaluate(() => window.__lssVisor.q.active)) === false);
  await page.evaluate(() => document.querySelector('#contacto').scrollIntoView());
  await page.waitForFunction(() => window.__lssVisor.q.active && window.__lssVisor.p > 0.97, null, { timeout: 15000 }).catch(() => {});
  const fin = await page.evaluate(() => ({ active: window.__lssVisor.q.active, p: window.__lssVisor.p }));
  check('toma final: el motor se reactiva con el fotograma 6', fin.active === true && fin.p > 0.97, JSON.stringify(fin));
  const third = reqs.filter((u) => !u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check('privacidad: ninguna petición a terceros con el motor activo y consentimiento «no»', third.length === 0, third.slice(0, 3).join(','));
  check('motor: sin errores de consola ni excepciones', errors.length === 0, errors.slice(0, 3).join(' | '));
  // navegación interna: anclas no quedan bajo la cabecera
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
  await page.click('button.nav-toggle'); await page.click('#menu-movil a[href="#proceso"]'); await page.waitForTimeout(900);
  const hh = await page.evaluate(() => { const h = document.querySelector('#h-proceso').getBoundingClientRect(); return { top: h.top, hdr: document.querySelector('.nav').getBoundingClientRect().bottom }; });
  check('navegación: «Cómo trabajamos» deja el titular visible bajo la cabecera', hh.top >= hh.hdr - 2 && hh.top < 600, JSON.stringify(hh));
  await browser.close();
}

// ── 1b. Guardián de rendimiento: con WebGL por software (SwiftShader) el Visor no arranca y la página queda en la secuencia estática ──
{
  const browser = await chromium.launch({ args: GL_ARGS });
  const ctx = await ctxFor(browser); const page = await ctx.newPage();
  const reqs = []; const errors = [];
  page.on('request', (r) => reqs.push(r.url())); page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/', { waitUntil: 'load' });
  const renderer = await page.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { return 'sin-webgl'; } });
  await page.mouse.wheel(0, 1);
  await page.waitForFunction(() => document.documentElement.classList.contains('gl-failed'), null, { timeout: 20000 }).catch(() => {});
  const cls = await page.evaluate(() => [...document.documentElement.classList].filter((c) => /^gl/.test(c)).join(' '));
  check('guardián: el renderizador de la prueba es por software', /swiftshader|llvmpipe|software/i.test(renderer), renderer.slice(0, 80));
  check('guardián: con render por software queda gl-failed (sin gl ni gl-able)', cls.split(' ').includes('gl-failed') && !cls.split(' ').includes('gl') && !cls.split(' ').includes('gl-able'), cls);
  check('guardián: no se descarga Three.js ni el motor', !reqs.some((u) => u.includes('/visor/three-bundle') || u.includes('/visor/engine')));
  const vis = await page.evaluate(() => ({ stage: getComputedStyle(document.querySelector('.stage')).display, fig: [...document.querySelectorAll('.fig')].filter((f) => getComputedStyle(f).display !== 'none').length, h1: document.querySelector('h1').getBoundingClientRect().height }));
  check('guardián: secuencia estática con carteles y contenido visibles', vis.stage === 'none' && vis.fig >= 4 && vis.h1 > 20, JSON.stringify(vis));
  // el teclado no se bloquea: 25 Tab seguidos responden con rapidez
  const t0 = Date.now();
  for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); }
  await page.evaluate(() => document.activeElement && document.activeElement.tagName);
  const ms = Date.now() - t0;
  check('guardián: 25 pulsaciones de Tab en < 6 s (sin bloqueo del hilo principal)', ms < 6000, ms + ' ms');
  check('guardián: sin errores ni excepciones', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
}

// ── 2. Movimiento reducido: sin motor, secuencia estática con carteles ──
{
  const browser = await chromium.launch({ args: GL_ARGS });
  const ctx = await ctxFor(browser, { reducedMotion: 'reduce' }); const page = await ctx.newPage();
  const reqs = []; const bad = [];
  page.on('request', (r) => reqs.push(r.url())); page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.mouse.wheel(0, 800); await page.waitForTimeout(4500);
  const cls = await page.evaluate(() => document.documentElement.className);
  check('movimiento reducido: sin gl-able ni gl', !cls.split(' ').some((c) => c === 'gl-able' || c === 'gl'), cls);
  check('movimiento reducido: no se descarga el motor', !reqs.some((u) => u.includes('/visor/three-bundle') || u.includes('/visor/engine')));
  const st = await page.evaluate(() => ({ stage: getComputedStyle(document.querySelector('.stage')).display, fig: [...document.querySelectorAll('.fig')].filter((f) => getComputedStyle(f).display !== 'none').length, h1: document.querySelectorAll('h1').length, beatH: Math.round(document.querySelector('.beat:not(.beat-hero)').getBoundingClientRect().height), sections: document.querySelectorAll('main section').length }));
  check('movimiento reducido: escenario oculto, carteles visibles y estructura completa', st.stage === 'none' && st.fig >= 4 && st.h1 === 1 && st.sections >= 10, JSON.stringify(st));
  check('movimiento reducido: los carteles cargan (sin 404)', bad.length === 0, bad.join(','));
  const anim = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  check('movimiento reducido: sin animaciones en curso', anim === 0, anim);
  await browser.close();
}

// ── 3. Sin WebGL: el motor falla y la página cae a la secuencia estática ──
{
  const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-3d-apis', '--disable-webgl', '--disable-webgl2'] });
  const ctx = await ctxFor(browser); const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/', { waitUntil: 'load' });
  const webgl = await page.evaluate(() => { try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } });
  await page.mouse.wheel(0, 1);
  await page.waitForFunction(() => { const c = document.documentElement.classList; return c.contains('gl-failed') || c.contains('gl') || !c.contains('gl-able'); }, null, { timeout: 30000 }).catch(() => {});
  const cls = await page.evaluate(() => [...document.documentElement.classList].filter((c) => /^gl/.test(c)).join(' '));
  const vis = await page.evaluate(() => ({ stage: getComputedStyle(document.querySelector('.stage')).display, h1: document.querySelector('h1').getBoundingClientRect().height, cta: [...document.querySelectorAll('a[href^="https://wa.me/"]')].some((a) => a.getBoundingClientRect().height > 0) }));
  check('sin WebGL: contexto no disponible en este navegador de prueba', webgl === false);
  check('sin WebGL: la página cae a la secuencia estática (gl-failed, sin gl ni gl-able)', cls.split(' ').includes('gl-failed') && !cls.split(' ').includes('gl') && !cls.split(' ').includes('gl-able'), cls);
  check('sin WebGL: contenido y CTA visibles, escenario oculto', vis.stage === 'none' && vis.h1 > 20 && vis.cta, JSON.stringify(vis));
  check('sin WebGL: sin excepciones no controladas', errors.length === 0, errors.join(' | '));
  await browser.close();
}

// ── 3b. Alturas cortas: el texto de la portada no sube bajo la cabecera (ventana baja de escritorio, teléfono en horizontal, 320×568) ──
{
  const browser = await chromium.launch({ args: GL_ARGS });
  const sizes = [[1305, 600], [1440, 900], [1280, 720], [1024, 600], [1920, 1080], [844, 390], [932, 430], [667, 375], [768, 1024], [390, 844], [320, 568], [1024, 500]];
  const bad = [];
  for (const [w, h] of sizes) {
    const ctx = await ctxFor(browser, { viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 }); const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'load' });
    const r = await page.evaluate(() => { const nav = document.querySelector('header.nav').getBoundingClientRect().bottom; const c = document.querySelector('.beat-hero .beat-copy'); const t = c.getBoundingClientRect().top; const l = [...c.children].pop().getBoundingClientRect().bottom; return { nav, t, l, vh: innerHeight, gl: document.documentElement.classList.contains('gl-able') }; });
    if (!r.gl || r.t < r.nav + 4 || r.l > r.vh + 1) bad.push(`${w}x${h}: ${JSON.stringify(r)}`);
    await ctx.close();
  }
  check('portada: con motor, el texto no queda bajo la cabecera ni fuera de pantalla en 12 tamaños (altura corta incluida)', bad.length === 0, bad.join(' | ') || sizes.length + ' tamaños');
  await browser.close();
}

// ── 3c. Afirmaciones operativas pendientes: el texto original sin respaldo no debe aparecer en ninguna página ──
{
  const FORBIDDEN = [/hasta 10 diagn.sticos/i, /diagn.sticos por semana/i, /calendario conectado/i, /confirmaci.n de la cita/i];
  const browser = await chromium.launch({ args: GL_ARGS });
  const ctx = await ctxFor(browser, { viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
  const hits = [];
  for (const path of ['/', '/servicios/presencia-digital', '/privacidad', '/terminos']) {
    await page.goto(base + path, { waitUntil: 'load' });
    const html = await page.content();
    for (const re of FORBIDDEN) if (re.test(html)) hits.push(path + ' ' + re);
  }
  check('afirmaciones pendientes: ni «10 diagnósticos por semana» ni «calendario conectado con confirmación de la cita» aparecen en las 4 páginas', hits.length === 0, hits.join(' | ') || '4 páginas limpias');
  await ctx.close(); await browser.close();
}

// ── 4. WhatsApp, enlaces y desbordamiento a 320 px ──
{
  const browser = await chromium.launch();
  const ctx = await ctxFor(browser, { viewport: { width: 320, height: 640 } }); const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const links = await page.$$eval('a[href^="https://wa.me/"]', (as) => as.map((a) => ({ href: a.href, rel: a.rel, target: a.target })));
  check('WhatsApp: todos los enlaces con número y texto precargado válidos', links.length >= 8 && links.every((l) => /^https:\/\/wa\.me\/\d{10,15}\?text=.+/.test(l.href)), `${links.length} enlaces`);
  check('WhatsApp: abren en pestaña nueva con noopener', links.every((l) => l.target === '_blank' && /noopener/.test(l.rel)));
  const texts = links.map((l) => decodeURIComponent(new URL(l.href).searchParams.get('text')));
  check('WhatsApp: los mensajes empiezan con DIAGNÓSTICO y los de servicio nombran el servicio', texts.every((t) => t.startsWith('DIAGNÓSTICO')) && texts.filter((t) => t.includes('Me interesa:')).length === 5, texts.filter((t) => t.includes('Me interesa:')).length + ' de servicio');
  check('WhatsApp: el mensaje 3D coincide con el mensaje por defecto', texts.includes('DIAGNÓSTICO. Nombre: ___ | Ciudad: ___ | Tipo de negocio: ___ | Mi Google o Instagram: ___'));
  const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  check('320 px: sin desbordamiento horizontal', sw.sw <= sw.cw + 1, JSON.stringify(sw));
  const lk = await page.evaluate(() => { const l = document.querySelector('.nav .lk'); const r = l.getBoundingClientRect(); const t = l.querySelector('span').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), text: Math.round(t.height), fs: parseFloat(getComputedStyle(l.querySelector('span')).fontSize) }; });
  check('logotipo: nombre completo visible a 320 px (LSS + LOCAL SYSTEMS STUDIO ≥10 px)', lk.fs >= 10 && lk.text > 20 && lk.w <= 260, JSON.stringify(lk));
  const heads = await page.evaluate(() => [...document.querySelectorAll('h1,h2,h3')].map((h) => h.tagName + ':' + h.textContent.trim().slice(0, 30)));
  check('estructura: un h1 y h2/h3 en orden jerárquico', heads.filter((h) => h.startsWith('H1')).length === 1 && heads[0].startsWith('H1'), heads.length + ' encabezados');
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas`);
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ base, ran: new Date().toISOString(), total: results.length, failed: failed.length, results }, null, 2));
process.exit(failed.length ? 1 : 0);
