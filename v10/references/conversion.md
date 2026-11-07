# Módulo `conversion` — oferta, copy, conversión y medición con consentimiento

**Cuándo se carga:** cambios de copy, estructura de información, CTA, formularios, tracking o pruebas de hipótesis.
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

## Qué verifica la máquina y qué no
Máquina: formato de CTA/enlaces (`[cta]`), `mailto/tel`, objetivos táctiles, ausencia de marcadores en documentos. Humano: veracidad del copy, claridad de la oferta, legalidad del consentimiento, interpretación de resultados.
