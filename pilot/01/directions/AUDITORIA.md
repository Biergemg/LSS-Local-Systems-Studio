# Auditoría visual de las direcciones A, B y C (2026-11-07)

**Esto es una autoevaluación.** La hizo quien diseñó las tres direcciones, y un autor tiende a ver lo que quiso hacer (sesgo de confirmación). No es una auditoría independiente. La sección final es una lista para que otra persona la repita.

Tres tipos de afirmación, separados:

- **Medido**: salida de una herramienta, reproducible con los scripts descritos abajo.
- **Verificable**: se puede comprobar abriendo la página o leyendo el código.
- **Juicio estético**: opinión del autor. No es evidencia.

Entorno de medición: Chromium 1243 (Playwright 1.63) sin GPU, servidor local HTTP, Lighthouse 12.8.2 (simulado, mobile y desktop), axe-core 4.10.2. Son datos de laboratorio. No hay datos de campo ni de dispositivos reales.

## 1. Medido

| Medida | A | B | C |
|---|---|---|---|
| Lighthouse móvil: rendimiento | 100 | 96 | 98 |
| Lighthouse móvil: accesibilidad | 100 | 100 | 100 |
| Lighthouse móvil: buenas prácticas / SEO | 96 / 90 | 96 / 90 | 96 / 90 |
| FCP = LCP móvil | 1,5 s | 1,8 s | 2,0 s |
| TBT móvil | 0 ms | 0 ms | 0 ms |
| CLS móvil | 0,006 | 0,091 | 0 |
| Lighthouse escritorio: rendimiento | 100 | 100 | 100 |
| Peso transferido (HTML + fuentes) | 109 KB | 157 KB | 202 KB |
| Desborde horizontal a 320, 360, 390, 414, 768, 1440 y 1920 px | ninguno | ninguno | ninguno |
| Texto visible más pequeño | 11 px (12 etiquetas) | 12 px | 12 px |
| Objetivos interactivos < 44 px a 390 px | 1 (logotipo, 33 px alto) | 1 (logotipo, 22 px) | 1 (logotipo, 26 px) |
| Objetivos < 44 px a 320 px | 3 (logotipo y dos botones de 42 px) | 1 | 1 |
| Errores de consola | 0 | 0 | 0 |
| Tarea del hilo principal en un recorrido de 6 a 9 s (sin GPU) | 4 % | 2 % | 9 % móvil, 16 % escritorio |
| Igual con CPU 4× más lenta (390 px) | 14 % | 5 % | 25 % |
| Cuadros de más de 50 ms | 0 % | 0 % | 0 % |

Notas de lectura:

- Lighthouse señala en las tres «errors-in-console» (es el `favicon.ico` que el servidor local de prueba no tiene), `meta-description` ausente (son prototipos) y `label-content-name-mismatch` en el enlace del logotipo (su `aria-label` no repite literalmente el texto visible).
- CLS 0,091 en B móvil: la claqueta del encabezado se desplaza cuando se aplica la fuente. Es el valor más alto de las tres y queda cerca del umbral de 0,1 de Lighthouse.
- Los cuadros a 16,7 ms se miden sin GPU en un navegador sin cabeza con sincronía vertical fija. Indican que no hubo bloqueos largos, no que la animación sea fluida en un teléfono real.

### axe-core (violaciones por estado)

- **A**: 0 en reposo y en 4 posiciones de desplazamiento, salvo contraste bajo (serio, 3 nodos) en las etiquetas de la escena 2 medido durante la transición de color (las transiciones llevan retrasos de hasta 1,4 s). Con 3,5 s de espera en 7 posiciones y dos anchos: 0 violaciones. El contraste es bajo solo durante la transición.
- **B**: 0 en reposo y con tomas marcadas.
- **C**: 0 en reposo. En los capítulos 1 a 4, 1 violación moderada: `page-has-heading-one`. El único `<h1>` está en el panel del capítulo 0 y queda oculto al avanzar.

### Teclado, sin JavaScript y movimiento reducido

- Las tres: el primer tabulador va al enlace «saltar»; todos los elementos enfocables muestran contorno de 3 px.
- Sin JavaScript: el `<h1>` y los CTA se ven en las tres. En A y B el contenido se lee completo. En C, los cuatro paneles de escena quedan con el atributo `hidden`: sin JavaScript, las escenas 1 a 4 no se muestran.
- `prefers-reduced-motion`: A pasa a modo estático (las cuatro escenas en columna, sin cámara). B casi no tiene movimiento (0 animaciones activas). C deja de interpolar la cámara y la luz (posición inmediata). Ninguna se desborda a 390 px.

### Oferta comercial

Verificado: «Hacemos hasta 10 diagnósticos por semana» aparece solo en `data/content.ts:102` (el sitio actual) y en las tres páginas v1. No hay en el repositorio política de cupo, registro ni documento que lo respalde. Los términos dicen que las consultas no generan reserva de capacidad (`app/terminos/page.tsx:19`). Una frase de escasez sin respaldo documentado se considera no respaldada. **Se retiró de los tres prototipos** (verificado: 0 apariciones en v2 y en las vistas previas). Sigue en el sitio actual, que no se tocó: decisión del titular. Si el titular tiene un respaldo, el texto se puede restituir.

El resto de la oferta es la del sitio actual: sitio, página del servicio principal, ficha de Google, WhatsApp y agenda, dominio, hospedaje y correo; diagnóstico sin costo por WhatsApp. Sin precios, clientes, testimonios, portafolio ni resultados (verificable: ninguna de las tres los contiene; las pantallas internas se rotulan «Ejemplo ilustrativo»). El mensaje de WhatsApp y el número son los del sitio actual.

## 2. Observaciones verificables

- **A** · una sola secuencia fija (`position: sticky`) con una cámara 2D que se desplaza y se acerca entre cuatro bloques en escalera; el trazo verde se dibuja con el avance. HUD fijo «Escena n de 4». Las «pantallas» son maquetas de bloques sin imágenes. Sin imágenes ni vídeo en todo el archivo.
- **B** · interactiva sin movimiento de cámara. Tres tarjetas tipo claqueta con botones «Toma buena / A repetir» (`aria-pressed`); una cuenta de 5 s; el montaje compone el mensaje de WhatsApp con el resultado y lo muestra antes de abrirlo. La página no envía ni guarda las respuestas.
- **C** · canvas 2D con una ciudad generada con semilla fija (16×10 manzanas), extrusión a 45°, haz de luz que sigue al cursor o al toque, cinco capítulos con teclado («Iluminar siguiente punto» como alternativa). En móvil el canvas queda fijo arriba (42 % de la altura).
- Paletas: A negro y verde señal `#00ff88` (las de la marca actual). B papel `#ecece7`, tinta y verde oscuro `#006b3a`. C noche `#060a12` y ámbar `#ffc766`.
- Tipografía: A Space Grotesk + Inter Tight + IBM Plex Mono. B Archivo condensada + Inter Tight. C Newsreader + Inter Tight. B y C cambian la tipografía de la marca actual (Space Grotesk + Inter Tight).
- Ninguna usa WebGL, imágenes de archivo ni librerías externas.
- Verificado en Chrome real a través de la extensión y en Chromium (escritorio y móvil): las fuentes reales cargan en las tres; A, B y C responden al desplazamiento y a los botones.

## 3. Juicios estéticos (del autor)

Escala cualitativa; no es una puntuación.

**Dirección artística y originalidad.**
- A: la idea (el logotipo como cámara y como recorrido) viene de la propia marca y es la que mejor encaja con ella. Pero su paleta (casi negro con un único verde ácido) pertenece al grupo de resultados que las guías de diseño con IA citan como genérico. Aquí es la paleta de la marca, no una elección libre, y eso lo justifica; sigue siendo el riesgo de que se lea como plantilla. Las etiquetas monoespaciadas «Escena n de 4» refuerzan esa lectura.
- B: la más original en mecánica (un autodiagnóstico que se hace en la página) y en tipografía (titular condensado enorme). Se aparta de la identidad visual actual (claro, no oscuro).
- C: la más atmosférica. La metáfora «Local = una ciudad con luces» es literal y legible. La ciudad es una cuadrícula de cubos que se repite, y eso la acerca a un fondo procedural genérico. Cambia paleta y tipografía de la marca.

**Calidad cinematográfica y narrativa visual.**
- Ninguna de las tres es cine en sentido estricto: no hay imagen fotográfica, vídeo, sonido ni profundidad real. Lo que hacen es movimiento y lenguaje de cine sobre geometría.
- A tiene la narrativa continua más clara (cámara que avanza). Es movimiento 2D de ampliar y desplazar.
- C tiene la mejor atmósfera (luz, estado por color) pero su narrativa depende de que la persona mueva la luz.
- B es la menos cinematográfica: usa el vocabulario de la claqueta como adorno y su valor está en la interacción.

**Tipografía, composición e identidad.** B tiene la tipografía más memorable. A conserva mejor la identidad. C tiene la composición más delicada y se aparta más de la marca.

**Animaciones.** A: el movimiento tiene propósito (lleva de una escena a la siguiente). B: casi todo el movimiento es el propio ejercicio (la cuenta de 5 s), lo que es coherente y sobrio. C: la luz que sigue al cursor es el propio mecanismo; el anillo que pulsa y la animación de la última planta son más decorativos.

**Experiencia móvil.** A: la cámara en vertical funciona, pero las escenas se ven pequeñas y el texto interno es chico (11–12 px). B: la más cómoda en móvil, es una página normal. C: el canvas fijo arriba ocupa casi la mitad de la pantalla y resta espacio al texto.

**Claridad de la oferta.** B y A explican la oferta y piden el diagnóstico con más claridad; en C el CTA de WhatsApp aparece hasta el último capítulo, y quien no entra a la ciudad ve el CTA arriba a la derecha y la sección de servicio debajo.

**Diferenciación frente a diseños genéricos de IA.** Riesgos propios, sin ocultarlos: A (negro más verde ácido, etiquetas mono, números de escena), B (tipografía condensada grande sobre papel y reglas gruesas: es un recurso frecuente), C (oscuro azulado con acento ámbar y serif ligera). Ninguna está libre de estos lugares comunes. Lo que sí las distingue de una plantilla es que cada una resuelve una idea concreta del negocio (recorrido, autodiagnóstico, búsqueda).

## 4. Valoración artística condicional (no se elige dirección)

- Si el criterio principal es **continuidad con la marca y una narrativa de un solo gesto**, la dirección A es la más coherente. Su riesgo es verse genérica y que su contenido gráfico sea pobre.
- Si es **que la persona haga algo útil en la página** (y que el mensaje de WhatsApp llegue más completo), B. Su riesgo es que no es una experiencia cinematográfica y rompe con la identidad oscura.
- Si es **atmósfera y una metáfora propia de LSS**, C. Su riesgo es el coste de rehacer paleta y tipografía, el rendimiento en móviles modestos (25 % de hilo principal con CPU 4× más lenta) y la accesibilidad sin JavaScript.
- Evidencia de que alguna dirección convierta más que el sitio actual o que otra: **insuficiente**. No hay pruebas con usuarios ni datos de conversión. Las referencias externas (Lusion, Basement, Immersive Garden) son de grado C: periodismo y autodeclaración.

## 5. Límites y pruebas pendientes

- No se midió el sitio actual con las mismas herramientas, así que no hay línea base numérica para decir si V10 es «superior» al sitio actual. Pendiente.
- Todo es laboratorio sin GPU. Pendiente: dispositivos reales (iPhone y Android modestos), Safari y Firefox, y rendimiento con GPU.
- Sin revisión humana de accesibilidad: lectores de pantalla (VoiceOver, TalkBack, NVDA), zoom al 200 % y 400 %, contraste de las etiquetas de 11–12 px, navegación solo con teclado en C con el canvas.
- Sin pruebas con usuarios, sin pruebas A/B, sin datos de conversión. «Superior» es una pregunta que estas pruebas no pueden responder.
- C sin JavaScript no muestra las escenas; C pierde el `<h1>` desde el capítulo 1; A tiene 3 objetivos táctiles de menos de 44 px a 320 px; B tiene un CLS de 0,091 en móvil. No se corrigieron: no eran parte del encargo y alteran lo que se evalúa. Corregibles en la dirección elegida.
- Las vistas previas son artefactos privados dentro de una plataforma; el comportamiento fuera de ella (dominio propio, cabeceras, caché) no se probó.
- La pregunta del titular, «¿V10 produce experiencias cinematográficas superiores al sitio actual?», no se resuelve aquí. Lo que sí se puede decir con evidencia: las tres corren, cargan bien, no se desbordan y no inventan clientes ni resultados. Lo demás depende de verlas.

## Lista para una revisión independiente

1. Abrir cada vista previa en un móvil real y en escritorio; recorrerla sin leer esta auditoría.
2. Escribir primero qué entendió de la oferta en 5 segundos, antes de leer el texto.
3. Repetir Lighthouse y axe con `tools/` y las mismas versiones.
4. Probar con lector de pantalla y solo teclado.
5. Comparar contra el sitio actual con las mismas herramientas.
6. Revisar si la frase de 10 diagnósticos tiene respaldo en la operación real.
