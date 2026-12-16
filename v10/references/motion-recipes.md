# Módulo `motion-recipes` — biblioteca de técnicas verificadas (gate `motion`; se carga con `motion-design`)

**Regla:** una técnica entra a un proyecto solo si existe aquí una receta con **versión, licencia, prueba funcional, coste de ejecución, alternativa accesible y presupuesto**. Sin receta, no hay efecto. **No todo sitio es WebGL**: la técnica más barata que cumple la experiencia gana. Datos de versión y licencia verificados con `npm view` y la página de licencia el 2026-11-08; vuelve a verificarlos antes de fijar dependencias (`npm view <paquete> version license`).

## Estado de verificación de cada receta (honesto)
| Receta | Estado | Evidencia |
|---|---|---|
| R1 CSS y `prefers-reduced-motion` | **Ejecutada y verificada** | Casandra v3 y Ríos v3: capturas, vídeos reales de movimiento y e2e `reduced-motion` del QA en Chromium, Firefox y WebKit |
| R2 CSS scroll-driven | **Ejecutada y verificada** (con `@supports` y estado final sin soporte) | Capas de papel del hero de Casandra v3; Chromium la anima |
| R3–R10 | **Documentadas, NO ejecutadas todavía** | Versión y licencia verificadas con `npm view` y la página de licencia (2026-11-08); los tamaños son estimaciones. **La primera vez que se use una receta, su prueba funcional descrita es obligatoria y el resultado se anota aquí** |
Una receta sin prueba ejecutada no se vende como capacidad probada.

## Selección (de menor a mayor coste)
| Necesidad | Técnica | Coste de JS |
|---|---|---|
| Estados (hover, foco, abrir/cerrar), reveals sencillos | **CSS** (transiciones, `@starting-style`, `details`) | 0 KB |
| Animación ligada al scroll sin JS | **CSS scroll-driven** (`animation-timeline`) | 0 KB |
| Secuencias, timelines, SVG, scroll complejo | **GSAP + ScrollTrigger** | ~25–40 KB gz según plugins |
| Animación vectorial interactiva con estados | **Rive** | runtime ~100–200 KB + archivo `.riv` |
| Secuencia cinematográfica sin 3D en vivo | **Vídeo corto o secuencia de imágenes optimizadas** | 0 JS; coste en bytes de medios |
| Objeto/escena 3D con cámara | **Three.js** (o R3F si el sitio ya es React) con **glTF optimizado** | ≥ 150–600 KB gz + modelo |
| Efectos de imagen sobre DOM (distorsión, ondas) | **DOM + WebGL (patrones de Codrops)** con `ogl`/Three | según librería + shader |

## Recetas
Formato: **Aplicación · Versión y licencia · Prueba funcional · Coste · Alternativa accesible · Presupuesto.**

**R1. CSS transitions / `prefers-reduced-motion`** · microinteracciones de estado, foco, selección. · Estándar web, sin dependencias. · Prueba: e2e `reduced-motion` del QA canónico (sin animaciones infinitas ni scroll suave con reduce). · 0 KB; solo propiedades compositables (`transform`, `opacity`). · Con `reduce` la duración baja a ~0 y la información no depende de la animación. · ≤ 160–240 ms por transición; 0 animaciones infinitas de diseño.

**R2. CSS scroll-driven animations (`animation-timeline: view()/scroll()`)** · reveals y progreso ligados al scroll, sin JavaScript. · Estándar W3C en implementación; el soporte varía por navegador: **verificar en caniuse al usar y envolver SIEMPRE en `@supports (animation-timeline: view())`**. · Prueba: captura con y sin `@supports` (estado final visible sin soporte). · 0 KB; corre en el hilo de composición cuando anima `transform`/`opacity`. · Sin soporte o con movimiento reducido el contenido queda en su estado final legible. · Sin impacto en TBT.

**R3. GSAP 3.15.1 + ScrollTrigger** · timelines, pinning, scrub, SVG (DrawSVG), texto (SplitText). · **Licencia «Standard no charge»** (gsap.com/standard-license): uso comercial gratuito incluidos los plugins; **prohibido** usarlo en herramientas que permitan crear animaciones visuales sin código que compitan con Webflow y hacer ingeniería inversa; no se retiran avisos de propiedad. **No es MIT**: anota la licencia en `assets.json`/`motion.md`. · Prueba: test que verifica el estado final con `matchMedia('(prefers-reduced-motion: reduce)')` y que el contenido existe sin JS. · ~30 KB gz core + ScrollTrigger ~12 KB; aumenta TBT proporcional al número de triggers; cargar solo en la sección que lo usa (isla). · `gsap.matchMedia()` con rama `reduce` que fija estado final; el contenido está en el HTML. · TBT ≤ 200 ms (presupuesto del QA) y 0 desplazamientos de layout (CLS = 0).

**R4. Lenis 1.3.27 (scroll suave)** · solo si el guion lo exige (MIT). · **Riesgo:** altera el scroll nativo y puede dañar accesibilidad y la sensación táctil en Android. · Prueba: teclado (PageDown/Espacio), anclas y lector de pantalla; desactivar con `reduce`. · ~3–5 KB gz. · Scroll nativo si `reduce`, si hay `data-no-smooth` o en táctil. · Por defecto **no se usa**; requiere justificación en `motion.md`.

**R5. Rive (`@rive-app/canvas` 2.49.4, MIT)** · animaciones vectoriales con estados e interacción (ilustración que responde a la selección del visitante). · Prueba: el archivo `.riv` carga y la máquina de estados responde a clic y a teclado; fallback con la imagen estática. · runtime ~150 KB gz + `.riv` (decenas de KB); carga diferida. · Fotograma estático/SVG con la misma información y descripción accesible. · LCP no debe depender del runtime (el fotograma estático es el LCP).

**R6. Three.js 0.187.0 (MIT) / React Three Fiber 9.8.2 (MIT) / drei 10.7.9 (MIT)** · escena 3D con cámara, iluminación y materiales (objeto de producto, geometría propia, tipografía extruida). R3F solo si el proyecto ya usa React. · Prueba: render por Playwright con WebGL (`--use-gl=swiftshader`), captura determinista; medición de fps/drawcalls; contexto perdido (`webglcontextlost`) restaurado. · ≥ 150–600 KB gz + modelo; GPU por dispositivo: medir en un Android de gama media. · Imagen/vídeo fijo equivalente + descripción; sin WebGL o con `reduce`, se muestra el póster. · LCP con póster ≤ 2,5 s; escena cargada después de la interacción o de `requestIdleCallback`; ≤ 100 drawcalls y ≤ 300k triángulos en móvil.

**R7. Pipeline glTF (Blender → glTF-Transform 4.5.1 (MIT) → Meshopt 1.3.0 (MIT) / Draco 1.5.9 (Apache-2.0) / KTX2)** · exportar `.glb` desde Blender; `gltf-transform optimize` con compresión de malla y texturas KTX2/WebP. · Prueba: `gltf-transform inspect` y presupuesto de bytes; renderizado de verificación. · Objetivo ≤ 1 MB por modelo en móvil. · Póster estático de la escena. · Presupuesto: tamaño del `.glb`, número de materiales (≤ 8) y texturas (≤ 2048 px).

**R8. Secuencia de imágenes / vídeo corto** · «transiciones de cámara» sin 3D en vivo: vídeo `mp4`/`webm` sin audio, 2–6 s, ≤ 1,5 MB, `preload="none"` + `poster`; o secuencia WebP/AVIF controlada por scroll. · Prueba: reproducción en Android; `prefers-reduced-motion` muestra el póster. · Coste en bytes, no en JS; evitar autoplay con sonido. · Póster + transcripción corta si el vídeo transmite información. · Peso total de medios de la página ≤ 3 MB en móvil.

**R9. DOM + WebGL de Codrops (con `ogl` 1.0.11, Unlicense, o Three)** · distorsión o ondas de imagen al pasar el cursor/scroll. · Cada demo de Codrops se cita con URL y se verifica su licencia **antes** de reutilizar código (suelen ser MIT, pero cada repositorio decide). · Prueba: la imagen base es un `<img>` real con `alt`; el canvas la reemplaza solo cuando carga. · Un canvas por vista; pausar fuera de pantalla. · `<img>` normal sin WebGL ni con `reduce`.

**R10. Iluminación, materiales y shaders (3D)** · reglas: una luz de dirección + ambiente HDRI pequeña (≤ 256 px KTX2) antes que muchas luces; materiales `MeshStandardMaterial` por defecto; shaders propios solo para un efecto que el material estándar no logra, con alternativa de baja calidad (sin ruido ni refracción) por `navigator.hardwareConcurrency`/`deviceMemory`. · Prueba: captura por nivel de calidad. · Coste: GPU. · Nivel bajo = imagen fija.

## Reglas transversales
* Todo efecto declara su **alternativa accesible** y se prueba con `prefers-reduced-motion: reduce`; la información esencial no depende del movimiento.
* El **LCP no puede depender de la librería de movimiento**: el contenido del hero está en el HTML y el efecto lo mejora.
* El peso de JavaScript de movimiento se declara en `motion.md › Presupuesto` y se compara con el real (`scriptKB` del QA).
* Toda dependencia con licencia distinta de MIT/Apache/BSD (p. ej. GSAP) se registra con su texto y alcance en `assets.json`; las licencias de pago o con restricción las decide el titular.

## Evidencia medida en la fase élite (laboratorio, Chromium headless; **sin evaluación externa**)
| Receta | Coste medido | Estado |
|---|---|---|
| **CSS-first**: entrada por palabras (`animation-delay` escalonado), carril fijado con `animation-timeline: view()` bajo `@supports`, sellado con IntersectionObserver, grano de papel con SVG `feTurbulence` | +6 KB gz por sitio; LCP/CLS/TBT dentro del presupuesto sin cambiarlo | **Recomendada por defecto**. Un carril horizontal legítimo se declara con `data-v10-allow-overflow` (si no, el QA de reflujo lo rechaza) |
| **R2 GSAP 3.15.1 + ScrollTrigger** (recibo fijado con `scrub`) | +43 KB gz de JS, 70–85 ms de tareas largas, 60 fps | **Condicional**: solo si el brief pide una pieza narrativa fijada y la evaluación externa la prefiere a la versión CSS |
| **R6 Three.js 0.187.0** (capas extruidas, sombras, marcas instanciadas) | +138 KB gz de JS; 3,4 s de tareas largas con GPU de software; en móvil no se carga | **No justificada** para sitios de servicios locales; no pasa al núcleo |
Nota de método: el LCP medido con desplazamiento programático puede inflarse por candidatos tardíos; medir también sin desplazar.
