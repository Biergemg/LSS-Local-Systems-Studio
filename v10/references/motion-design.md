# Módulo `motion-design` — lenguaje de movimiento

**Cuándo se carga:** gate `motion` (perfiles Signature Studio y Cinematic Flagship) y cualquier cambio que añada animación. **`motion.md` requiere firma humana antes de construir.**

## 1. Principio
El movimiento comunica (orienta, jerarquiza, confirma, narra); si solo decora, se elimina. Todo movimiento tiene **propósito**, **disparador**, **duración**, **curva**, **estado inicial y final**, **interrupción** y **versión sin movimiento**.

## 2. Tokens de movimiento (valores de partida, a calibrar con prueba real)
Definir tokens en CSS (`--motion-*`) y usarlos en todo el sitio; no valores sueltos.
| Token | Uso | Duración inicial | Curva inicial |
|---|---|---|---|
| `instant` | cambio de estado de control (hover, foco) | 80–120 ms | `ease-out` |
| `quick` | microinteracción, tooltip | 150–200 ms | `cubic-bezier(.2,0,0,1)` |
| `base` | transición de componente, menú | 220–320 ms | `cubic-bezier(.2,0,0,1)` |
| `emphasis` | entrada de sección, cambio de escena | 400–700 ms | `cubic-bezier(.16,1,.3,1)` |
Reglas: entradas desaceleran (ease-out), salidas aceleran (ease-in), nada > 1 s sin razón narrativa, escalonado (stagger) ≤ 60–80 ms por elemento y ≤ 6 elementos, solo se animan `transform` y `opacity` salvo justificación (evita layout/paint costoso).

## 3. Secuenciación y coreografía
Orden de lectura = orden de movimiento. Un solo elemento "protagonista" por escena; el resto responde. Coreografía tipográfica: separar por línea o palabra (no por letra salvo titular corto) y **mantener el texto real en el DOM** (lectores de pantalla y SEO); no ocultar contenido con `aria-hidden` para animarlo.

## 4. Movimiento ligado al desplazamiento
* Preferir CSS `animation-timeline: scroll()` / `view()` con `@supports (animation-timeline: scroll())` y alternativa estática. **Verificar compatibilidad vigente en MDN/caniuse antes de depender de ella.**
* GSAP `ScrollTrigger` cuando se necesita control de timeline, `pin` o sincronía compleja; documentar `matchMedia` para móvil y para `prefers-reduced-motion`.
* **Prohibido** secuestrar el scroll (`wheel` bloqueado, velocidad alterada) o bloquear contenido tras animación. La página debe poder leerse sin animación completada.

## 5. Estados y microinteracciones
Todo control interactivo define: reposo, hover, **foco visible** (≥ 2 px de contraste suficiente), activo, deshabilitado, cargando, error. El foco nunca depende del movimiento.

## 6. Movimiento reducido (obligatorio)
`@media (prefers-reduced-motion: reduce)`: sin animación infinita, sin parallax ni zoom de fondo, sin autoplay de video decorativo; transiciones ≤ 100–150 ms o cambio instantáneo; la **información** equivale a la versión animada. El QA lo prueba (`[reduced-motion]`: sin animaciones infinitas, `scroll-behavior` no suave, contenido visible).
WCAG 2.2: 2.2.2 Pausar, detener, ocultar (movimiento > 5 s) y 2.3.3 (AAA, animación por interacción) como referencia.

## 6b. Seguridad fotosensible
Nada que parpadee más de 3 veces por segundo (WCAG 2.3.1). Revisar destellos en transiciones de pantalla completa.

## 7. Storyboard y tabla de movimientos (`motion.md`)
Secciones exigidas: **Tokens de movimiento · Storyboard · Reduced motion · Presupuesto**. Para cada escena: cuadro de inicio/fin, qué se mueve, disparador, token, duración, qué ocurre en táctil y con reduced motion. Presupuesto: tareas largas (> 50 ms) permitidas en la interacción, objetivo de ~60 fps (16,7 ms/cuadro) en móvil medio, y límite de bytes de librerías de animación.

## 7b. El movimiento se deriva de los keyframes (dirección, no decoración)
* El `Storyboard` de `motion.md` parte de los keyframes 1440 y 390 y de la tira de transición de `art-direction §1c`; cita qué cuadro es el de reposo de cada escena y qué elemento es el protagonista.
* **Un gesto de movimiento firma** por proyecto (p. ej. «el trazo se cierra», «la capa se desliza al borde»), con token propio, que reaparece en hero, firma funcional, formulario y estado de error: es la continuidad que pide `art-direction §2`.
* **Móvil con coreografía propia:** en 390 se reduce o reordena (menos capas, sin paralaje, sin *pin* salvo justificación y medición); se declara por escena qué cambia respecto a escritorio. Pinning ≤ 1–2 secciones y `scrub` 0,5–1,5 (dominio `gsap` de UI/UX Pro Max); `ScrollTrigger.refresh()` tras fuentes/imágenes.
* **Ritmo de montaje:** alternar plano abierto → detalle → vacío; el silencio (pausa sin movimiento) es una decisión escrita, no un hueco.
* Si no hay receta ejecutada en `motion-recipes` para la técnica, el storyboard la marca `NO PROBADA` y propone la alternativa CSS-first.

## 8. Medición
Prototipar la escena crítica y medir en dispositivo real: tareas largas, cuadros caídos, INP de la interacción. Si el movimiento degrada INP/LCP, se simplifica. **No se puntúan FPS sin traza.**

## Qué verifica la máquina y qué no
Máquina: existencia de pruebas `[reduced-motion]`, ausencia de animación infinita bajo reduced motion, firmas. Humano: calidad de oficio del movimiento (rúbrica `motion`).
