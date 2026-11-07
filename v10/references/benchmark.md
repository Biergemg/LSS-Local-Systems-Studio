# Módulo `benchmark` — comparación internacional y límites de afirmación

**Cuándo se carga:** cuando alguien pide comparar el trabajo con referencias internacionales o afirmar posición, nivel "top" o "premium".
**Fuentes:** `v10/benchmark/atlas.json` (atlas fijo) y `v10/benchmark/PROTOCOL.md` (procedimiento completo).

## Reglas
1. Estado actual: **benchmark NO ejecutado**. No existe afirmación de posición internacional. Si se pide, se responde con el protocolo y sus bloqueos.
2. "Top 1 %" **no se afirma**: requiere población definida, muestreo representativo y métrica con distribución. Con el atlas (muestra curada de premiados) solo cabe "posición relativa dentro de esta muestra".
3. Premios, galerías y estudios de referencia sirven para extraer **principios** (jerarquía, ritmo, narrativa, dirección de movimiento), nunca para clonar ni para inferir conversión, accesibilidad o rendimiento.
4. Toda observación de una referencia se registra con fecha, observador, dispositivos y medición reproducible; sin observación, el campo queda `null`.
5. La estética se juzga con la rúbrica y revisores humanos independientes (módulo `review-protocol`); la técnica, con el QA canónico. Nunca se mezclan en una sola nota.
6. No construir una demo para "demostrar" resultados: un resultado de benchmark solo existe si el protocolo se ejecutó completo.

## Qué responder cuando preguntan "¿ya estamos entre los mejores?"
"Hay verificación técnica de ingeniería (QA canónico y gates). La calidad estética y la posición relativa no han sido evaluadas: el benchmark está definido pero no ejecutado. Bloqueos: revisores humanos independientes, observación del atlas y presupuesto para tres briefs."
