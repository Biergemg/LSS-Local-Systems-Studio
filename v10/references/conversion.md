# Módulo `conversion` — oferta, copy, conversión y medición con consentimiento

**Cuándo se carga:** gate `cro` (después de `copy`, antes de `concepts`) y cualquier cambio de estructura de información, CTA, formularios, tracking o pruebas de hipótesis.
**Restricción absoluta:** no se afirman métricas, testimonios, clientes, rankings, garantías, resultados ni tiempos que no tengan fuente primaria comprobable. Lo ausente se escribe **N/D**.

## 1. Propuesta de valor y oferta
Una frase que responde: *qué recibe, quién, en cuánto tiempo, bajo qué condiciones*. Registrar antes de diseñar: valor ofrecido, **alcance contractual**, exclusiones, precio (si se publica), garantía real (texto legal aprobado por el titular). La oferta aprobada vive en documentación del titular, no en la cabeza del agente.

## 2. Arquitectura de información
Orden por decisión del lector: qué es → para quién → cómo funciona → prueba permitida → objeciones → acción. Una sola acción principal por pantalla; acciones secundarias subordinadas visualmente. Etiquetas de navegación en lenguaje del cliente, no del estudio.

## 3. Copy
Específico, verificable, sin superlativos vacíos. Cada afirmación se clasifica: **hecho respaldado / promesa contractual / opinión del titular**. Las promesas contractuales se alinean con términos legales. Microcopy de formularios, enlaces y errores: dice qué pasó y cómo corregir. Revisar tono en 390 px (líneas cortas).

## 4. Objeciones
Listar las 5 objeciones reales (precio, confianza, tiempo, resultado, dependencia) con la **respuesta que sí se puede sostener** y dónde aparece. Una objeción sin respuesta sostenible se declara como vacío, no se tapa con copy.

## 5. CTA y formularios
* CTA único y claro; verbo + resultado; destino real (p. ej. WhatsApp `wa.me/<número>?text=` con mensaje precargado útil).
* Formularios: campos mínimos, etiqueta visible, error asociado y descrito, autocompletado correcto, sin entrada redundante (WCAG 3.3.7), sin CAPTCHA que bloquee (3.3.8). Estado de envío/éxito/error probado.
* No enviar comunicaciones reales durante QA; usar destinos de prueba aprobados.
* Fricción: medir pasos y campos; cada campo extra se justifica por uso posterior.

## 6. Tracking con consentimiento
Ningún script de analítica o píxel se carga antes del consentimiento donde la normativa lo exija; consentimiento revocable; categorías claras; registro de qué se mide y para qué (`impact.md`). Eventos mínimos y con nombre estable: `cta_click`, `form_submit`, `whatsapp_open`. Los datos personales no van en parámetros de URL ni en eventos.

## 7. Hipótesis y experimentos
Formato: *Si cambiamos [X] para [segmento], esperamos [métrica] pase de [base medida] a [objetivo] en [ventana], y lo descartamos si [criterio]*. Sin base medida no hay objetivo. Muestras pequeñas (negocio local) → no se hacen pruebas A/B estadísticas; se usan pruebas cualitativas (5–8 usuarios) y comparaciones antes/después con sus límites declarados. **Implementación técnica no demuestra leads ni mejora causal** (sesgo post hoc ergo propter hoc).

## 8. Instrumentación y lectura
Definir de antemano: métrica principal, métricas de protección (velocidad, errores), fuente (GA4/Search Console/WhatsApp manual), periodicidad y umbral de decisión. Reportar intervalos o rangos, no promesas.

## 9. Gate `cro` — arquitectura de conversión antes del diseño
`cro.md` toma el texto de `copy.md` y decide **la estructura de la página y del recorrido** sin dibujar nada. Secciones exigidas: **Recorrido · Orden de secciones · Fricción · CTA · Prueba de cinco segundos**.
* **Recorrido:** quién llega, desde dónde, con qué duda y qué acción deseada; el camino más corto del primer contacto al contacto real, en móvil primero.
* **Orden de secciones:** la lógica problema → solución → confianza → objeción → acción, con una línea de justificación por sección y la decisión de **qué se elimina** por no ayudar a decidir. Una página no tiene doce bloques iguales.
* **Fricción:** cada paso, campo, clic o dato innecesario que hoy separa al visitante del contacto, y cómo se quita. En negocios sin backend, el canal de contacto (WhatsApp, llamada, correo) se prefiere a un formulario que no esté conectado.
* **CTA:** una acción dominante; posiciones (hero, tras la objeción principal, cierre, barra fija móvil); texto de cada una; destino real y su formato; qué ocurre si el canal falla.
* **Prueba de cinco segundos:** el guion de prueba con terceros (qué ve, qué debe poder responder en 5 s) y los criterios de éxito. La autoevaluación del constructor no cuenta como resultado; se registra como pendiente hasta ejecutarla.
La **firma funcional** (ver `creative-direction`) se decide aquí en su función comercial: qué fricción elimina o qué parte de la oferta permite probar.

## 10. Profundidad CRO (recuperada de V8)
* **Secuencia de información:** responder en este orden: ¿qué es? → ¿es para mí? → ¿puedo confiar? → ¿qué pasa si actúo? → ¿cuál es el paso? La objeción que decide la compra va **antes** del CTA de cierre, no en un FAQ escondido.
* **Evaluación de fricción:** contar pasos, campos, decisiones y palabras desconocidas entre «llego» y «contacto». Cada fricción se justifica (¿qué dato necesito realmente?) o se elimina. Heurística útil: si la persona no puede decir en cinco segundos qué sigue, falta claridad, no diseño.
* **Prueba de comprensión de cinco segundos con personas externas:** 3–5 personas del público objetivo que no conozcan el proyecto ven la primera pantalla móvil 5 s y responden por escrito: ¿qué hace? ¿para quién? ¿qué harías? Se registran **respuestas literales** y quién las dio. Éxito: ≥ 2/3 aciertan las tres. **Sin personas externas, la prueba queda «no ejecutada»** (nunca se simula con el agente): se declara en `cro.md` y en el cierre. Una persona del equipo constructor no cuenta como externa.
* **Jerarquía de CTA:** un CTA primario por pantalla con verbo + resultado; uno secundario de menor esfuerzo (llamar/WhatsApp); el resto son enlaces. El primario se repite en cabecera, hero, cierre y barra fija móvil. En móvil, el objetivo táctil ≥ 44 px y a distancia del pulgar.
* **Formularios y rutas de contacto:** pedir solo lo necesario para responder; etiqueta visible (no solo placeholder); errores junto al campo y en texto; no pedir datos sensibles (salud, fiscales) sin base legal y decisión del titular; ofrecer siempre una ruta sin formulario (teléfono/WhatsApp/correo directo); confirmar al usuario qué pasa después y **no presentar un mensaje armado como cita confirmada**.
* **Medición sin atribuciones causales falsas:** definir antes qué evento mide el CTA (clic en WhatsApp ≠ cita), declarar que sin línea base ni tráfico suficiente **no hay conclusión causal**; un cambio de diseño y una campaña a la vez confunden el efecto. Se reportan conteos y fechas, no «subió la conversión por X». El tracking requiere consentimiento (§6) y se limita a lo que se usa.

## Qué verifica la máquina y qué no
Máquina: formato de CTA/enlaces (`[cta]`), `mailto/tel`, objetivos táctiles, ausencia de marcadores en documentos. Humano: veracidad del copy, claridad de la oferta, legalidad del consentimiento, interpretación de resultados.
