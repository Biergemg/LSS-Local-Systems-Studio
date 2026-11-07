# Módulo `frontend-engineering` — construcción, accesibilidad, rendimiento y seguridad

**Cuándo se carga:** gates `impact-analysis`, `implementation` y `technical-qa` en `hotfix`, `revision` y `new-build`.

## 1. Antes de tocar código
* Leer `AGENTS.md`: **esta versión de Next.js puede tener cambios incompatibles**; consultar `node_modules/next/dist/docs/` antes de usar APIs. Versión actual verificada: Next.js 16.2.4, React 19.2.4, TypeScript 5.9, Tailwind v4.
* `impact.md` (Alcance · Riesgo · Plan de reversión) declara **`Riesgo: bajo|medio|alto|crítico`**. El piso de riesgo se calcula del diff por rutas (`contract.json › riskFloorByPath`); declarar menos que el piso es bloqueo. Riesgo alto/crítico añade revisión independiente.
* Un solo implementador escribe código; las investigaciones paralelas son de solo lectura.

## 2. Decisión de arquitectura (documentar el porqué)
Contenido casi estático → Astro o Next con renderizado estático; aplicación, integraciones o continuidad del repo → Next.js. CSS nativo/Tailwind primero; JS de cliente solo donde la interacción lo exige. Dependencias nuevas: justificación técnica, licencia revisada, tamaño medido.

## 3. Responsive real
Anchos de prueba **320, 390, 768, 1440** (y los que el producto exija); reflujo sin scroll horizontal a 320 px (WCAG 1.4.10); zoom 200 %; objetivos táctiles ≥ 24×24 px (2.5.8); contenido que respeta `prefers-reduced-motion`, `prefers-color-scheme` si se soporta, y orientación.

## 4. Accesibilidad (WCAG 2.2 AA aplicable)
Criterios nuevos de 2.2 a revisar a mano: 2.4.11 *Foco no oculto (mínimo)*, 2.5.7 *Movimientos de arrastre*, 2.5.8 *Tamaño del objetivo (mínimo)*, 3.2.6 *Ayuda consistente*, 3.3.7 *Entrada redundante*, 3.3.8 *Autenticación accesible (mínimo)*. Además: semántica, nombre accesible, orden de foco, foco visible, contraste 4,5:1/3:1, formularios con etiqueta y error asociado, `lang`, saltar al contenido.
**Honestidad de la herramienta:** axe-core detecta solo una parte de los criterios (sin errores ≠ conformidad). Se complementa con navegación por teclado (`[keyboard]`) y **revisión manual con lector de pantalla** (NVDA/JAWS en Windows, VoiceOver en macOS/iOS, TalkBack en Android) registrada por un humano. Nunca se declara "WCAG PASS global".

## 5. Rendimiento
* Umbrales de campo (web.dev, p75): **LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1**. Lighthouse (laboratorio) usa LCP/CLS/TBT como **proxy** en `qa.config.json`; INP solo se mide en campo o con interacción real. Mezclar laboratorio y campo está prohibido.
* Presupuestos de bytes (JS, imágenes, total) son **política de regresión** calibrada con la medición base del sitio; se versionan en `qa.config.json`.
* Prácticas: imágenes con dimensiones y formatos modernos, `next/font`, evitar JS de terceros bloqueante, no animar propiedades de layout, `priority`/preload solo para la imagen LCP, no cargar de forma perezosa la imagen LCP.

## 6. Pruebas (qué corre el runner canónico)
`lint` · `typecheck` (`next typegen` + `tsc`) · `build` · `links` · `licenses` · `e2e` (Playwright: Chromium 320/390/768/1440, Firefox 390/1440, WebKit 390/1440) · `accessibility` (axe) · `performance` (Lighthouse ×3, mediana). Un check **no ejecutado** o **sin hardware** es `BLOCKED/PENDIENTE`, nunca PASS. Las rutas nuevas deben añadirse a `ROUTES` del spec y a `axe.urls`/`lighthouse.urls` de `qa.config.json` (cambiar esa configuración requiere re-firmar los pins).

## 7. Seguridad y cadena de suministro
Secretos fuera del repo (`.env*` ignorado); sin claves en el cliente; cabeceras de seguridad (CSP, `frame-ancestors`, `Referrer-Policy`) revisadas por el humano antes de endurecer; dependencias con licencia permitida (`licenses`) y auditoría (`npm audit` informativo); lockfile bajo control; herramientas de QA aisladas en `v10/qa/` (no entran al build). Tracking con **consentimiento** previo (ver `conversion`).

## 8. Archivos generados
`next-env.d.ts` y `*.tsbuildinfo` **no se versionan** (convención de Next.js); antes de `tsc` en CI se ejecuta `next typegen`. El árbol "material" excluye estos archivos pero detecta cualquier otro cambio sin confirmar.

## Qué verifica la máquina y qué no
Máquina: lint, tipos, build, enlaces, licencias, pruebas de navegador, axe, Lighthouse, riesgo/modo mínimos. Humano: lector de pantalla, criterios WCAG no automatizables, decisiones de arquitectura, CSP.
