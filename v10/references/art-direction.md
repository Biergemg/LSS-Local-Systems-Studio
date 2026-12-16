# Módulo `art-direction` — idea visual propia, tres escenas y autoría demostrable (gates `concepts`, `styleframes`, `critique`)

**Cuándo se carga:** al definir territorios (`concepts`) y al criticar capturas (`critique`), siempre junto con `creative-direction`. **Qué añade:** un proceso que impide que una combinación de «tipografía elegante + fondos lisos + secciones ordenadas» pase por dirección de arte. No instala skills externas: absorbe, de forma selectiva, lo que cada fuente aporta de verdad.

## 1. Proceso obligatorio (en este orden; cada paso deja un artefacto en `concepts.md`)
1. **Idea visual de marca (una frase + una metáfora de materia).** Sale de `copy.md` (insight del comprador y objeción) y del oficio real del negocio, no de un moodboard de otros. Prueba: ¿podría esta idea ser de otro negocio de otro sector? Si sí, se descarta. Ejemplo válido: «ortodoncia = alinear con calma; materia: arco de puntos que se ordena». Inválido: «moderno, limpio y profesional».
2. **Tres escenas materializadas** (se construyen como HTML real, no como descripción), por territorio:
   * **Escena de impacto:** la primera pantalla móvil. Debe contener la promesa, un gesto visual único y el CTA, sin desplazar.
   * **Escena de servicio:** la que **demuestra** lo que se vende (no lo decora): una interacción o composición donde el visitante vea cómo trabaja el negocio.
   * **Cierre comercial:** la última pantalla; resuelve la objeción principal y deja una sola acción.
3. **Poda temprana:** con las tres escenas de cada territorio se descarta el genérico **antes** de construir el sitio completo. Se registra por qué se descartó (qué eje lo hacía intercambiable).
4. **Validación:** composición móvil primero (390 px), luego comportamiento funcional (teclado, táctil, movimiento reducido), luego el resto.

## 1b. Dirección de arte ANTES de diseñar componentes (orden duro)
Ningún componente (botón, tarjeta, formulario, navegación) se diseña ni se codifica hasta existir, por territorio, este paquete mínimo en `concepts.md` (secciones adicionales a las que exige el contrato; las comprueban `critique` e `independent-review`, no la máquina):
1. **Idea visual + materia** (§1.1) y **una regla de composición** enunciada en una frase («todo se alinea a la baseline del titular y se rompe con un recorte al borde»).
2. **Sistema de tres decisiones**: voz tipográfica (pareja + salto de escala), esquema de color por roles con pares de contraste calculados, gesto de movimiento repetible (un solo gesto).
3. **Keyframes 1440 y 390** (§1c) de las tres escenas.
4. **Componentes derivados**: cada componente se justifica contra la regla de composición y el gesto; un componente que podría vivir sin cambios en otro territorio se rediseña. Un kit de UI genérico recolorado **no** es un sistema.
Si la dirección de arte llega después de los componentes, la crítica lo registra como P1 («componentes sin dirección»).

## 1c. Storyboard y keyframes 1440 y 390 (antes de construir el sitio completo)
* **Mínimo por territorio:** 3 escenas (§1.2) × 2 anchos = **6 keyframes**. Se generan como HTML estático desechable (sin componentes reutilizables) y se capturan a PNG (≥ 1440 y ≥ 390 px de ancho). Se guardan en `v10/runs/<id>/exploration/keyframes/` con el nombre `kf-<territorio>-<escena>-1440.png` / `-390.png` y se **citan por nombre** en `concepts.md › Keyframes`. Un keyframe dibujado a mano o con una herramienta externa vale si se declara su origen; no se presenta como captura del sitio.
* **Storyboard de transición:** entre las tres escenas, una tira de 4–6 cuadros (qué entra, qué sale, dónde queda el ojo) por ancho. Alimenta `motion.md › Storyboard`: el movimiento se deriva de los keyframes, no se añade después.
* Los keyframes son **la base de la poda** (§1.3): se comparan lado a lado antes de elegir. La máquina no verifica su existencia salvo que estén citados; su calidad la juzgan humanos.

## 1d. Dos territorios genuinamente distintos (umbral operativo, antes de decidir)
Cumplir «≥ 3 de 5 ejes» de `creative-direction §B` es necesario pero **no suficiente**. Cada par de territorios debe pasar además estas pruebas, registradas en `concepts.md › Prueba de distinción` con el resultado de cada una:
1. **Silueta:** a 1440, ambas primeras pantallas en escala de grises y desenfocadas (≈ 8 px) no se confunden: distinta masa, distinto eje de lectura.
2. **Mismo copy, otra estructura:** con el **mismo** `copy.md`, el orden y el rol de al menos dos secciones difieren (p. ej. A abre con la prueba y B con la pregunta del comprador); no basta cambiar el estilo.
3. **Insight distinto:** cada territorio atiende un miedo o deseo diferente del comprador (no el mismo con otro tono). Se escribe en una línea cada uno.
4. **Criterio de descarte propio:** qué evidencia haría perder a cada territorio. Sin criterio, la elección es gusto.
5. **Riesgo asimétrico:** al menos uno de los dos asume un riesgo real (convención rota, densidad inusual); dos territorios «seguros» equivalentes cuentan como uno.
Si fallan 2 o más, no hay dos territorios: se rehace uno. La decisión sigue siendo del titular; el agente recomienda con esta tabla.

## 1e. Jerarquía responsive real (390 no es 1440 encogido)
Cada keyframe 390 declara en `concepts.md › Jerarquía responsive` qué **cambia a propósito** frente a 1440: orden de lectura, escala tipográfica (valores `clamp()` por rol), recorte de imagen (dirección de arte con `object-position`/`<picture>`, no solo escalar), qué se elimina, qué se promueve y dónde queda el CTA (visible sin desplazar). Reglas: un foco por pantalla; ninguna columna doble a 390; objetivos táctiles ≥ 44 px recomendados; la firma (§1f) tiene composición móvil propia, no una versión reducida. La crítica compara 1440, 768 y 390 de la misma ruta; que el móvil sea la misma maquetación apilada es hallazgo P1.

## 1f. Experiencia firma (una por proyecto; demuestra la oferta)
Se especifica antes de construir, en `concepts.md › Experiencia firma`: **qué entra** (la elección del visitante), **qué transforma** (regla verificable, sin cifras ni resultados inventados), **qué sale** (algo que el visitante entiende o usa para decidir/contactar), tres estados (reposo, activo, error/vacío), alternativa de un solo puntero y teclado, versión sin movimiento y **nombre propio** (para poder citarla en la crítica). Prueba de retirada: si se elimina, ¿cambia lo que el visitante entiende de la oferta? Si no, es decoración y se descarta. Se construye como prototipo mínimo antes del sitio y se mide en móvil (INP, tareas largas). Un efecto de hover o un fondo animado **no** es experiencia firma.

## 2. Autoría demostrable (lista de verificación para `critique`; se responde con capturas)
Un territorio no pasa si falla dos o más:
* **Composición:** hay una decisión de rejilla visible y una ruptura intencional (escala, alineación, recorte, asimetría) que se repite como sistema.
* **Ritmo:** alternan densidades (denso/vacío, claro/oscuro, grande/pequeño); no es una pila de secciones del mismo peso.
* **Profundidad:** capas (fondo, figura, texto) con sombras, superposición, paralaje CSS o escala; no todo está en el mismo plano.
* **Recursos originales:** al menos un elemento gráfico propio y específico (SVG generado con código, patrón, ilustración, textura procedural, escena 3D propia). **Prohibido:** banco de imágenes, personas inventadas, instalaciones falsas, retratos que aparenten ser personas reales, resultados clínicos o financieros ilustrados como si fueran reales. Todo recurso ilustrativo lleva leyenda que lo declara.
* **Interacción con sentido:** la firma funcional cambia lo que el visitante entiende o hace; no es un efecto al hacer hover.
* **Continuidad:** la idea visual aparece en el hero, el servicio, el formulario, el pie y los estados de error; hay un detalle que se repite (un trazo, una forma, un gesto de movimiento).
* **Voz tipográfica:** pareja de fuentes elegida por el carácter del negocio y justificada; escala modular con al menos un salto dramático; cifras tabulares donde haya datos.

## 3. Qué se toma de cada fuente (y qué no)
| Fuente | Se toma | No se toma |
|---|---|---|
| **Frontend Design (Anthropic)** | Elegir una dirección estética **extrema y deliberada** (no un punto medio), evitar la estética genérica de IA (Inter/Roboto sin decisión, degradados morados sobre blanco, tarjetas idénticas), un detalle memorable por pantalla, coherencia total de tipografía, color, movimiento y composición | Su procedimiento de entrega; V10 ya tiene gates |
| **UI/UX Pro Max** | **SE EJECUTA** (gate `concepts`, ver `skill-orchestration`): `search.py` sobre el brief real del sector produce sistema de diseño, parejas tipográficas y paletas con su razonamiento; sus listas de errores de UX se aplican | Elegir un estilo del catálogo tal cual: la decisión final es del orquestador y del titular |
| **Impeccable** | **SE EJECUTA** (gate `critique`): contexto + detección con su lanzador sobre el código y las capturas reales; sus hallazgos se corrigen y se repiten las capturas | Que su autoinforme sustituya la revisión humana independiente |
| **Codrops (Creative Hub)** | Patrones DOM/WebGL con código publicado y demo (hover distortions, scroll reveals, cursor, shaders de imagen) como **punto de partida técnico**; se cita la demo concreta y su licencia en `motion.md` | Copiar composiciones o efectos sin receta, licencia y alternativa accesible |
| **Estudios con casos técnicos publicados** | Principios de producción visibles en sus *making-of*: escenas con presupuesto, carga progresiva, degradación en móviles | Imitar su estilo; sus casos se leen como referencia de método |
| **Dirección editorial/cinematográfica** | Ritmo de montaje (plano abierto → detalle → vacío), jerarquía de titulares, encuadre, luz como estructura | Duplicar un look reconocible |

## 3b. Reglas concretas tomadas de las skills ejecutadas (no son nombres citados)
Origen: ejecución real de `search.py` (`--design-system --variance 8 --motion 6 --density 3`, más dominios `ux` y `gsap`) y del lanzador `impeccable context`, el 2026-11-14 (ver `v10/docs/AGENT-SKILLS-EJECUCION-ELITE.md`). Cada regla es verificable en `critique`:
1. **Narrativa legible sin efectos de scroll** (UI/UX Pro Max, patrón *Scroll-Triggered Storytelling*): orden del DOM completo, cada capítulo en su estado final legible con `prefers-reduced-motion`, paralaje y *scrub* desactivados, animación en pausa fuera de pantalla. CTA mínimo al final de cada capítulo y uno final.
2. **Pinning con tope** (dominio `gsap`): máximo 1–2 secciones fijadas por página; `scrub` entre 0,5 y 1,5; `ScrollTrigger.refresh()` tras cargar fuentes e imágenes; probar en un móvil de gama media, no solo en escritorio.
3. **Matriz de anchos**: la guía UX recomienda 320, 375, 414, 768, 1024 y 1440. La captura canónica cubre 390/768/1440 (+320 opcional): el ancho **1024 no se captura**; se revisa a mano (o con captura adicional) cuando el diseño cambia de columnas en ese rango, y se declara si no se miró.
4. **El catálogo no decide**: la búsqueda devolvió *Brutalism* e *Inter + Playfair Display* para una consulta genérica de estudio/portafolio; esa salida es un insumo, no una dirección (la pareja devuelta, además, asigna Inter a titulares y Playfair a cuerpo, contrario a la convención de lectura). Se adopta solo lo que sobrevive a la prueba de sustitución (`creative-direction §G`) y se registra por qué se descartó el resto.
5. **Modo por superficie** (Impeccable): cada página declara si es *Persuade* (decide y actúa), *Operate*, *Read* o *Experience*; la ambición visual se escala a ese modo (una página de servicio persuade; un aviso legal se lee). Un ornamento que compite con la acción de la superficie es P1.
6. **El brief manda** (Impeccable): si el titular fija época, material, tipografía o paleta, se respetan aunque contradigan una preferencia del agente; redirigirlo es defecto.
7. **Símbolos cargados fuera de la decoración** (Impeccable): ningún motivo, insignia ni ornamento tomado de emblemas de militarismo, supremacismo u odio; se usan las formas neutras del oficio.
8. **Detector mecánico una sola vez, al final** (Impeccable): `impeccable detect --json <objetivos>` se ejecuta sobre la UI ya terminada, con su salida registrada por `skill-run.mjs exec`; sus hallazgos se corrigen y las capturas se rehacen. El detector no sustituye la mirada sobre capturas ni la revisión humana.
9. **Revisión por lotes sobre lo renderizado**: se mira el resultado a los anchos de entrega, se anotan todos los hallazgos y se corrigen juntos antes de volver a capturar (no una captura por cada retoque).

## 4. Prohibiciones de dirección de arte
* No presentar como «original» una plantilla editorial ordinaria (cabecera + hero con titular serif + tres tarjetas + testimonios + CTA).
* No usar fotografías vacías ni recuadros «foto aquí».
* No sustituir imágenes por descripciones ni por informes: la evidencia visual son capturas y secuencias reales del prototipo.
* No copiar identidad de un cliente a otro: dos clientes distintos no comparten paleta, pareja tipográfica, rejilla ni gesto de movimiento (ver `diferenciación` en `critique`).

## 5. Qué verifica la máquina y qué no
Máquina: que existan las capturas citadas y que `concepts.md` contenga las secciones requeridas. **No juzga la originalidad.** La autoría la juzgan humanos: `independent-review` (ciega) y, para la crítica propia, el filtro de `critique` (que no cuenta como independiente). Un puntaje de IA no sustituye a un revisor humano.
