# Revisión independiente y QA
1. El constructor prepara paquete anónimo: URLs/capturas desktop y móvil, vídeo de interacción, estado de motion reducido, prueba de teclado; sin código, prompt original ni autojustificación.
2. Un revisor en contexto limpio compara contra rúbrica predeclarada y referencias fijas. La revisión IA se reporta separada de humana.
3. Rubrica: originalidad, composición, tipografía, identidad, motion, usabilidad, claridad comercial, móvil, accesibilidad, rendimiento y mantenibilidad.
4. Ninguna autoevaluación del constructor se marca como independiente; el manifiesto exige `reviewerId` distinto de `builderId`.
5. Riesgos críticos bloquean; discrepancias numéricas entre reportes se resuelven con artefactos fuente, no se escoge la medición más favorable.
6. Cada gate tiene `PASS`, `FAIL` o `BLOCKED`, nunca puntuación fingida. QA se adjunta con comandos y exit codes.
7. Para releases exige aceptación del propietario y revisión humana real. No publicar por defecto.
