# Protocolo de benchmark internacional de LSS WEB V10

**Estado del benchmark: NO EJECUTADO.** Este documento define el procedimiento. No existe resultado hasta que se completen las fases 3–6 con revisores humanos reales. Ninguna demo inventada se presenta como resultado.

## Lo que el benchmark puede y no puede afirmar
* **Puede:** posición relativa de piezas producidas por V10 frente a un *atlas fijo* (`atlas.json`) bajo una rúbrica y revisores independientes, con acuerdo entre revisores reportado.
* **No puede:** "top 1 %". Eso exige una población definida, muestreo representativo y una métrica con distribución conocida. Con una muestra curada de sitios premiados el resultado se limita a "posición dentro de esta muestra". Premios ≠ conversión ni accesibilidad ni rendimiento.

## Fase 1 — Atlas fijo (congelado)
`atlas.json` (13 entradas, 5 categorías: premium comercial, editorial, marca corporativa, signature studio, cinematic flagship). Se congela por fecha y se versiona; cambiarlo invalida comparaciones previas. Cada entrada se **observa** y registra: fecha, observador, dispositivos, capturas desktop 1440/tablet 768/móvil 390, vídeo de interacción, métricas medidas (LCP/CLS de laboratorio con el mismo perfil que el QA, KB transferidos, JS). La observación es independiente del juicio estético.

## Fase 2 — Tres briefs de complejidad comparable
Briefs *ficticios pero realistas*, con **idéntico**: número de páginas (1 landing + 1 página de servicio), volumen de contenido (≈ 600–800 palabras), activos disponibles (los mismos), stack (Next.js 16), gates de QA, presupuesto de horas máximo declarado, y restricciones legales/consentimiento.
| Brief | Sector | Perfil V10 |
|---|---|---|
| B1 | Clínica dental local (reserva por WhatsApp) | Premium Comercial |
| B2 | Estudio de arquitectura (portafolio editorial) | Signature Studio |
| B3 | Lanzamiento de producto físico con experiencia 3D | Cinematic Flagship |
Cada brief se ejecuta **una vez por sistema comparado**, con registro de: horas reales, costo de licencias/activos, retrabajo (nº de iteraciones tras revisión), incidencias de QA y tiempo hasta gates verificados. No se comparan horas entre perfiles distintos como si fueran equivalentes: se reportan por perfil.

## Fase 3 — Paquetes anónimos
Por cada pieza (V10, referencias del atlas pertinentes a la categoría, y —si se desea— un sistema control): capturas y grabaciones **sin nombre de sistema ni de estudio**, orden aleatorizado, mismas resoluciones, mismo tiempo de exposición. El mapeo código↔pieza lo guarda una persona ajena a la revisión hasta el cierre.

## Fase 4 — Revisión ciega
≥ 3 revisores humanos independientes (idealmente 5), con formación en diseño o desarrollo web, que no participaron en la construcción. Rúbrica `v10/rubric/rubric.json` (12 criterios, 1–5). Cada revisor puntúa solo, firma su declaración (`review-protocol`), declara conflicto de interés. **No se revela cuál pieza es de V10.**

## Fase 5 — Análisis
* Mediana por criterio y por pieza; **alfa de Krippendorff** (intervalo) por criterio y global con IC por *bootstrap*; si α < 0,667 no se interpreta el orden, se revisa el protocolo.
* Comparación de V10 contra cada categoría del atlas con **rangos** (no promedios únicos): "V10 está dentro/debajo/encima del rango intercuartil de la categoría". Sin pruebas de significancia con n tan pequeño.
* Resultados técnicos paralelos (nunca mezclados con estética): LCP/CLS/TBT de laboratorio, peso, accesibilidad automatizada + manual, con el mismo perfil.
* Usuarios (cuando sea viable): 5–8 personas por brief, tarea concreta (p. ej. "reservar por WhatsApp"), tasa de éxito y tiempo; reporte cualitativo.

## Fase 6 — Reporte
Estructura obligatoria: método, muestra y sus sesgos, resultados por pieza, acuerdo entre revisores, límites, **conclusión estrictamente relativa a la muestra**. Sesgos a nombrar: selección, supervivencia, halo, anclaje, familiaridad, confirmación, autoevaluación, Goodhart (la rúbrica se congela antes de construir).

## Criterio comercial (capacidad ≠ rentabilidad)
Para cada perfil se registra costo real y retrabajo. Premium Comercial debe ser eficiente y rentable en clientes locales; Signature y Cinematic se ofrecen solo con presupuesto que cubra diseño, activos y QA específicos. No se cargan herramientas cinematográficas en proyectos que no las necesitan.

## Lo que falta para ejecutarlo (bloqueos reales)
1. Reclutar ≥ 3 revisores humanos independientes y que registren su clave en `allowed_signers` con rol `reviewer`.
2. Sesión de observación del atlas (navegador y dispositivos físicos).
3. Presupuesto de horas para producir B1–B3.
4. Persona ajena al equipo para la aleatorización.
