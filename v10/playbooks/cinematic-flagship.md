# Playbook: Cinematic Flagship

**Para qué:** producto cuyo argumento necesita escenas, cámara, espacialidad o audiovisual; no una landing con animaciones. **No se ofrece como oferta estándar económica**: requiere presupuestos y aprobaciones humanas específicas.

## Módulos a cargar
Todos los de Signature Studio **+ `cinematic-web`**.

## Gates efectivos
Los de `new-build` **+ `device-qa`** (pruebas manuales en dispositivos físicos, con firma humana). Perfil: `humanReviewers: 3`, `blindReview: true`.

## Flujo
Guion → styleframes → storyboard/animatic → plan de activos Blender/GLB/KTX2 → prototipo de la escena crítica → presupuesto GPU/frame/bytes (medido) → integración → degradación WebGL2/estática → QA en dispositivo físico (`device-qa.md`).

## Ruta sin Higgsfield (por defecto)
Higgsfield OFF. Se asciende por la escalera de `cinematic-web §9` (CSS/SVG → plano o vídeo propio → secuencia renderizada propia → glTF/Three medido). La dirección (lista de planos, *color script*, ritmo de montaje, keyframes 1440/390) precede a la producción de medios. Ningún peldaño depende de una suscripción; si el usuario autoriza Higgsfield para una tarea concreta, se sigue `higgsfield-opt-in.md` y el gate de coste, sin heredar autorizaciones.

## Reglas técnicas
* DOM mantiene contenido y navegación accesibles; el canvas es presentación.
* Three.js con renderer compatible (WebGL2 base); WebGPU solo con detección y fallback explícito; GSAP si aporta timeline.
* No depender solo de audio ni de gestos; alternativa de un puntero y teclado.
* Cada activo 3D con origen, licencia y presupuesto; compresión Draco/Meshopt y texturas KTX2.
* Degradación obligatoria en 4 niveles (ver `cinematic-web` §7).

## Presupuesto
Cotizar por separado: dirección, producción de activos, desarrollo de escena, QA en dispositivo, mantenimiento. Registrar horas reales y retrabajo.

## Entregables mínimos
Los de Signature Studio + presupuesto de GPU medido por dispositivo, `device-qa.md` firmado y evidencia de degradación (capturas de cada nivel).
