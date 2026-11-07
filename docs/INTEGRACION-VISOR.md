# Integración «Visor» (A 2.1) como sitio comercial de LSS

Rama: `integration/v10-visor-20261107` (desde `pilot/03-refinement-v21-20261107`).
Estado: **vista previa para aprobación visual**. Sin merge ni despliegue hasta la aprobación del titular.

## Decisión

- A 2.1 «Visor» es la dirección principal del sitio oficial. Los pilotos `pilot/03/a-visor-21` y `pilot/03/c-vecindario-21` se conservan intactos
  (C 2.1 «Vecindario» sigue siendo una experiencia independiente: no se fusiona ni se carga junto a A; nunca hay dos motores WebGL en una página).
- El contenido es el del sitio oficial (`data/content.ts`, sin cambios): propuesta, servicio, proceso, preguntas, contacto, navegación y páginas legales.
  No se añadieron funcionalidades, promesas operativas, testimonios, portafolio, resultados ni métricas.

## Arquitectura

| Pieza | Archivo | Nota |
|---|---|---|
| Disposición de la portada | `components/sections/{Hero,StatementSection,FinaleSection}.tsx`, `app/globals.css` | Cada toma es una sección real con texto real; el escenario (`VisorStage`) es fijo detrás. |
| Escenario + arranque del motor | `components/ui/VisorStage.tsx` | Carga diferida: primera interacción o 3,5 s tras `load`. Sin consentimiento no hay terceros: todo se sirve desde el mismo origen. |
| Motor | `public/visor/engine.js` (generado) + `public/visor/three-bundle.js` (three r128 MIT, generado) | Ver «Regenerar». No se editan a mano. |
| Cámara | `engine.js` | El progreso sale del DOM: cada `[data-kf]` ancla un fotograma clave en su centro; `[data-kf-final]` fija el 6 mientras el final está a la vista. |
| Pausa | `engine.js` | `IntersectionObserver` sobre `[data-kf-zone]` (película + final): el render se detiene en las salas de lectura. |
| Salas de lectura | `ServiceSection`, `ProcessSection`, `FaqSection` | Opacas, estáticas, sin depender del motor. |
| Respaldo | `public/visor/posters/*.jpg`, clases `gl-able` / `gl` / `gl-failed` | Sin WebGL, con movimiento reducido, con ahorro de datos o si el motor falla: secuencia estática con carteles (misma información). |
| Cabecera / logotipo | `components/sections/Nav.tsx`, `components/ui/Logo.tsx` | Logotipo con marca SVG recortada (viewBox 80×80) y nombre completo en texto real; sin aria-label (el nombre accesible sale del contenido). |

### Franja ahumada (causa y corrección)

Una capa hermana (`.cap::before`) con degradado y borde se apilaba sobre el texto. Se eliminó el patrón: ahora solo hay degradados suaves a ancho completo
(`.stage-shade`, degradados bajo el texto del final) más `text-shadow` sobre las tomas, y las salas de lectura son opacas. No queda ninguna capa oscura con borde visible.

## Reglas que no deben romperse

1. Un solo motor WebGL por página. No importar C 2.1 en esta ruta.
2. No pedir `three-bundle.js` / `engine.js` antes de la primera interacción o los 3,5 s (las pruebas lo verifican).
3. El texto de cada toma no puede depender del lienzo: debe leerse con `html:not(.gl-able)`.
4. No tocar la lógica ni el texto del aviso de consentimiento sin autorización; el motor no debe disparar peticiones a terceros.

## Regenerar los binarios (reproducible)

```
npm pack three@0.128.0 && tar -xf three-0.128.0.tgz            # en una carpeta temporal
node tools/visor/build-three.mjs <carpeta>/package public/visor/three-bundle.js
node tools/visor/port-engine.mjs pilot/03/a-visor-21/index.html public/visor/engine.js
node tools/visor/capture-posters.mjs http://127.0.0.1:3107 public/visor/posters v10/qa/package.json   # con `next start` activo; reiniciar el servidor tras añadir archivos públicos
```

SHA-256 de referencia: `three-bundle.js` c455c2d0…bbccfd, `engine.js` 53360968…8423d0 (se obtienen idénticos desde las fuentes anteriores).
Las fuentes (`app/fonts/*.woff2`, OFL) vienen de `@fontsource` (Instrument Serif 5.3.0) y de `pilot/03/fonts`.

## Pruebas propias

`node tests/integration/visor-integration.mjs --base http://127.0.0.1:3107 --pw v10/qa/package.json` — motor diferido, sin terceros, avance de cámara por sección,
pausa en salas, reactivación en el final, movimiento reducido, sin WebGL, enlaces de WhatsApp, 320 px, logotipo legible, jerarquía de encabezados.
Complementan (no sustituyen) la matriz de `v10/qa`.

## Limitaciones conocidas

- La línea base de regresión visual de V10 (`home.png`) cambia con este diseño: requiere aprobación humana; no se actualizó.
- Lighthouse de laboratorio no incluye el costo del motor (se carga tras la interacción); medirlo aparte y en un teléfono real. Rendimiento en dispositivo real: sin dato.
- El texto sobre el lienzo depende de la toma: axe marca `color-contrast` como «incomplete» ahí; hay medición propia de contraste por fotograma (ver informe de la entrega).
- Dos afirmaciones del texto oficial que no pude verificar contra la oferta interna y se conservaron literales: «calendario conectado con confirmación de la cita» y
  «hasta 10 diagnósticos por semana». Requieren confirmación del titular antes de publicar.

## Guardián de rendimiento (añadido tras la primera corrida V10)

**Hallazgo (hecho medido).** La primera corrida del corredor V10 sobre la integración falló la compuerta de teclado en Chromium: la prueba «el foco avanza con Tab» tardó 53–82 s
(tiempo máximo 45 s) en 320/390/768/1440 y «el primer Tab ofrece saltar al contenido» falló en 768/1440; en las cuatro corridas V10 anteriores del sitio base esas pruebas tardaron 5–12 s y 2–7 s.
Repetida con un solo trabajador, la de 390 px pasó en 44,6 s (al límite) y la de 1440 px volvió a fallar: no era saturación por paralelismo. Con WebGL por software (SwiftShader, ≈2 fps en esa máquina)
cada fotograma ocupa el equipo y las pulsaciones de teclado tardan ~0,7 s en responder.

**Corrección.** `components/ui/VisorStage.tsx` incorpora dos comprobaciones; si alguna se cumple, el Visor no corre y la página queda en la secuencia estática con carteles (la misma ruta que «sin WebGL»):
1. *Antes de descargar el motor*: si `WEBGL_debug_renderer_info` (o `RENDERER`) coincide con SwiftShader, llvmpipe, softpipe, «software» o «basic render», no se pide Three.js ni el motor (ahorra ≈154 KB gz).
2. *Con el motor en marcha*: tras 1,5 s se miden los intervalos entre fotogramas mientras el escenario está activo y visible; con ≥ 6 muestras y mediana > 250 ms, o con 24 muestras y mediana > 125 ms (< 8 fps sostenidos), se destruye el motor y se pasa a `gl-failed`.

`window.__lssForceGL = true` (solo pruebas) omite ambas comprobaciones para verificar el motor sin GPU; `tests/integration/visor-integration.mjs` lo usa en el recorrido con motor y prueba el guardián por separado.

**Resultado de la corrección (medido en la misma máquina).** Teclado en Chromium 320/390/768/1440: 12/12 pruebas pasan, 1,2–3,2 s cada una.

**Consecuencias y límites (no ocultar).**
- Con render por software el visitante ve la secuencia estática, no el Visor. Es un compromiso deliberado: el Visor no puede bloquear lectura, teclado ni contacto.
- Las pruebas e2e de V10 corren en un navegador sin GPU: por tanto verifican la ruta estática; el motor se verifica con `tests/integration` (forzado). La verificación del Visor en GPU real (móvil y escritorio) sigue siendo **N/D** y debe hacerse con dispositivos reales antes de aprobar.
- La parte 2 del guardián (umbral de fotogramas) **no tiene prueba automática** en esta máquina (no hay GPU lenta pero real que la ejerza); su umbral es una decisión de ingeniería, no un estándar externo. Un teléfono que sostenga < 8 fps recibirá la secuencia estática.

## Alturas cortas (hallazgo en la vista previa publicada)

**Hallazgo (medido).** Al abrir la vista previa en un Chrome real con ventana de 1305×600 px, el titular de la portada subía bajo la cabecera y chocaba con el logotipo. Causa: el contenido de cada toma se ancla abajo
(`align-items: flex-end` en un contenedor de `100svh`) y, cuando el texto es más alto que el espacio disponible, desborda hacia arriba. Antes de la corrección, la portada se solapaba o quedaba apretada a menos de 8 px de la
cabecera en 1305×600, 844×390, 932×430, 667×375, 1024×500 y 320×568; en 1440×900, 1280×720, 1366×768, 1024×600, 1920×1080, 768×1024, 390×844, 375×667 y 360×640 estaba bien.

**Corrección** (`app/globals.css`, solo con `gl-able`): el contenedor reserva la cabecera arriba (`padding-top`) y, con altura ≤ 760 px, ≤ 600 px y ≤ 460 px, tipografía y márgenes se compactan según `svh`
(se oculta la pista «Desplaza» desde ≤ 760 px y las marcas «Diagnóstico sin costo…» desde ≤ 600 px; el contenido sigue completo en la secuencia estática y en el cierre). Alturas ≥ 760 px no cambian.

**Verificación.** 15 tamaños (los 12 anteriores más 1366×768, 375×667 y 360×640): ninguna portada solapa la cabecera ni sale de pantalla; la prueba `3b` de `tests/integration` lo comprueba con 12 tamaños.
**Límite.** Se midió solo la portada; las tomas siguientes (01–04 y cierre) se revisaron en capturas a 1305×600, 844×390 y 320×568, no con una medición numérica.
