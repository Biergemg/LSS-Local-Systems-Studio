# Módulo `copywriting` — mensaje antes que diseño (gate `copy`)

**Cuándo se carga:** gate `copy`, que se ejecuta **después de `research` y antes de `cro` y `concepts`**. El diseño nace del mensaje, no al revés: un territorio visual elegido antes de saber qué se dice y a quién produce una portada bonita con texto de relleno.
**Salida:** `v10/runs/<id>/copy.md` con **texto real y publicable**, no solo estrategia. Un documento que describe «un titular que comunique confianza» sin escribirlo no cumple el gate.
**Restricción absoluta (heredada de `conversion`):** nada de testimonios, cifras, rankings, garantías, resultados ni tiempos sin fuente primaria. Lo ausente se escribe N/D y se diseña con ese hueco.

## 1. Insumos (de `brief.md` y `research.md`)
Quién decide y qué le preocupa · en qué idioma habla de su problema (voz del cliente: reseñas públicas, preguntas que hace en redes, lo que busca; citar la fuente) · qué hace el negocio que otros no · qué se puede probar hoy · qué está prohibido afirmar (sector regulado: salud, finanzas, legal) · desde dónde llega el visitante y qué ya sabe.

## 2. Procedimiento
1. **Tres propuestas de valor candidatas**, cada una en una frase que responde *qué recibe, quién, bajo qué condiciones*. Se elige una y se explica por qué las otras dos se descartan. Prohibido el trío «calidad, confianza, compromiso».
2. **Hero**: titular (la promesa más importante, específica y creíble), subtítulo (cómo y para quién), CTA principal con verbo y resultado (no «Enviar» ni «Saber más») y una línea de apoyo que baje la fricción del primer paso.
3. **Mensaje por sección**: una idea por sección, escrita completa en el idioma del sitio, con su titular, su cuerpo y el microcopy de su acción. El orden lo valida `cro`.
4. **Objeciones**: las cinco reales del nicho, la respuesta que **sí se puede sostener** y dónde aparece. Si no hay respuesta honesta, es un vacío declarado, no copy decorativo.
5. **Afirmaciones y evidencia**: tabla con cada afirmación del texto, su clase (hecho respaldado, promesa contractual, opinión del titular, ilustración) y su fuente o N/D. Toda afirmación sin fuente se reescribe o se elimina.
6. **CTA y FAQ**: variantes de CTA por posición (hero, intermedio, cierre, móvil fijo), mensaje inicial del canal de contacto (p. ej. texto prellenado de WhatsApp) y FAQ construida con las objeciones, no con preguntas de relleno.

## 3. Reglas de estilo
Claro antes que ingenioso. Beneficio antes que característica, siempre con el límite honesto («depende de tu caso»). Específico antes que vago. Lenguaje del cliente antes que lenguaje del estudio. Voz activa, frases cortas en 390 px, sin signos de exclamación, sin «líder», «innovador», «soluciones integrales», «la mejor», «garantizado», «sin dolor» ni promesas de resultado. Sector salud: se informa tipo, características y finalidad del servicio; no se prometen resultados ni se comparan tratamientos como si el resultado estuviera asegurado; todo lo clínico es información general y remite a la valoración individual.
**Prueba de sustitución:** si cambias el nombre y la ciudad y el texto sirve igual para cualquier competidor, está sin terminar.

## 4. Textos ilustrativos
Cuando el contenido real no existe (biografía, horarios, precios), se escribe el texto con la estructura final y se marca como **provisional** en la tabla de evidencia; jamás se inventa el dato. Un texto provisional se ve en el prototipo con una marca discreta, no se oculta.

## 5. Controles
Cada sección tiene titular y cuerpo escritos · el CTA principal aparece en el hero · la objeción principal se responde antes del CTA de cierre · ninguna afirmación carece de clase · no hay marcadores de relleno · la voz es consistente entre secciones.

## 6. Profundidad comercial (recuperada de V8; un solo brief y un solo copy maestro, sin multiplicar documentos)
**Estrategia antes del texto** (cabe en `brief.md` + `research.md`; plantilla: `v10/templates/brief-comercial.md`):
* **Comprador y contexto de decisión:** quién decide, qué disparó la búsqueda, qué alternativas compara (incluida «no hacer nada»), en qué dispositivo y canal llega, qué riesgo percibe.
* **Diferenciación comprobable:** una diferencia que (a) importe al comprador, (b) los competidores no digan o no puedan sostener y (c) se pueda **mostrar** en el sitio (proceso, documento, demostración). Si no se puede probar, es posicionamiento aspiracional y se marca como hipótesis.
* **Análisis competitivo y posicionamiento:** tres competidores reales de la misma zona/segmento; qué prometen, qué prueban, qué callan. Mapa de dos ejes elegidos por el insight del comprador (no los ejes de siempre «precio/calidad»). El hueco se escribe como hipótesis a validar.
**Voz del cliente (método):** reunir frases literales de reseñas públicas, preguntas en redes/foros, mensajes recurrentes del negocio y búsquedas relacionadas; agruparlas en 5–8 temas; usar sus **palabras** en titulares y FAQ, no las del estudio. Cada frase cita su fuente; las inventadas no existen.
**Arquitectura argumental (storytelling comercial):** situación del comprador → fricción que vive → giro (la forma distinta de trabajar) → prueba (proceso, documento, demostración, caso real **solo si existe**) → paso siguiente pequeño. Una historia por página; el titular promete, el cuerpo explica, el CTA reduce el siguiente paso. No se inventan casos ni cifras para que la historia «cierre».
**Pruebas y credibilidad:** jerarquía de pruebas: (1) lo verificable públicamente (cédula, registro, documento), (2) lo demostrable en el sitio (proceso, ejemplo etiquetado), (3) testimonios reales con permiso, (4) opinión del titular rotulada como tal. Sin 1–3, el sitio dice menos, no más.
**Revisión crítica de afirmaciones (adversarial, antes de cerrar `copy`):** para cada afirmación preguntar «¿quién lo discutiría y con qué?»; reescribir las absolutas («el mejor», «sin dolor», «garantizado»), las comparativas sin fuente y toda promesa de resultado en rubros regulados (salud, finanzas, legal). Las fuentes se clasifican A–D; un blog comercial es C y no sustenta cifras.

## Qué verifica la máquina y qué no
Máquina: encabezados exigidos, longitud, ausencia de marcadores y de relleno. Humano: que el mensaje sea verdadero, específico y propio del negocio. La revisión humana final es la del titular sobre sus propias afirmaciones.
