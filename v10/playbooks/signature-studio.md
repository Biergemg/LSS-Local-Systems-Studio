# Playbook: Signature Studio

**Para qué:** identidad visual autoral y microexperiencia distintiva y verificable (portafolio, estudio, marca con presupuesto de diseño).

## Módulos a cargar
`research` (completo) · `copywriting` · `conversion` · `creative-direction` (completo, con `art-direction` para la idea visual y las tres escenas) · `motion-design` (con `motion-recipes`) · `frontend-engineering` · `seo-technical`. `cinematic-web` solo si hay un elemento espacial de firma justificado en `concepts`.

## Gates efectivos
`new-build` completo, en cuatro etapas. **Explorar y construir (hasta un prototipo privado funcional) no exigen firmas**: `concepts`, `styleframes` y `motion` avanzan con `EVIDENCE_READY`. Su **aprobación humana firmada** (`humanDecision`) es condición de la **publicación**, no de la construcción. Perfil: `humanReviewers: 3`, `blindReview: true` → revisión **ciega** por ≥ 3 revisores humanos distintos, con acuerdo entre revisores (α de Krippendorff ≥ 0,667) antes del release.

## Exigencias
* `copy` y `cro` existen **antes** de decidir el diseño. Dos territorios estructuralmente distintos como mínimo (un tercero es opcional), cada uno con idea visual propia, escena de impacto, escena que demuestra el servicio y cierre comercial materializados; styleframes desktop/móvil como capturas reales; storyboard y tokens de movimiento; activos originales con licencia; prototipo de la interacción de firma.
* **Orden de dirección de arte (`art-direction §1b–1f`):** idea + regla de composición + sistema de tres decisiones → **keyframes 1440 y 390** (6 por territorio) y tira de transición → prueba de distinción entre territorios → experiencia firma especificada y prototipada → solo entonces componentes. Jerarquía móvil propia declarada por keyframe.
* **Crítica visual:** además de `critique` propia, pasada de contexto limpio (`critique §3b`) sobre el paquete anónimo; no cuenta como revisión humana.
* **Mérito:** no se afirma «élite»; la redacción permitida sigue la escalera de `benchmark` (benchmark ciego humano **pendiente** hasta ejecutarse).
* Pila elegida con criterio (`frontend-engineering`): Astro por defecto para sitios de marketing; Next.js cuando hay estado de aplicación, autenticación o rutas dinámicas. GSAP/CSS scroll-driven/Rive/Three.js solo con receta en `motion-recipes` y alternativa accesible. Fallback y `prefers-reduced-motion` desde el primer prototipo.
* Medición real de la interacción (tareas largas, INP en prototipo) y del peso de JavaScript.

## Presupuesto
Diseño + activos + QA específico, no número de paquetes. Declarar retrabajo esperado (iteraciones tras revisión).

## Entregables mínimos
Los de Premium Comercial + `concepts.md`, `styleframes.md` con imágenes reales, `motion.md`, `critique.md`; para **publicar**: 3 declaraciones de revisión firmadas (paquete anónimo + rúbrica), aceptación y autorización firmadas.
