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
