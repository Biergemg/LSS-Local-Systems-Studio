# Módulo `research` — investigación y evidencia

**Cuándo se carga:** gate `research` (modos `research` y `new-build`). No se carga para `hotfix`.
**Salidas obligatorias en `v10/runs/<id>/`:** `research.md` y `sources.json`. El verificador (`sourceRequired`) las valida por forma; **no** comprueba que las fuentes digan lo que afirmas. Esa lectura la hace el humano en `concepts`.

## Procedimiento
1. **Extraer del brief** (`brief.md`: Audiencia, Objetivo, Restricciones, Prueba disponible): quién decide, qué problema resuelve el servicio, qué se puede afirmar con prueba real, qué restricciones legales/licencias aplican, presupuesto y plazo.
2. **Plan de búsqueda en cuatro frentes** (registrar consulta, fecha y resultado de cada una):
   * Mercado: competidores directos y sustitutos locales; cómo comunican la oferta.
   * Oficio: referencias **premiadas y no premiadas** (los premios miden criterio de jurado, no conversión ni accesibilidad).
   * Usuario: cómo busca, qué objeciones aparecen, en qué dispositivo (datos propios > estudios genéricos).
   * Restricciones: normativa (privacidad, publicidad, consumo), plataforma (Next.js, hosting), accesibilidad (WCAG 2.2 AA).
3. **Graduar cada fuente** (el verificador aplica estas reglas):
   * **A** = oficial o revisado por pares (`type: official | peer-review`). **B** = meta-análisis o consenso (`meta-analysis`, o A). **C** = periodismo con registro verificable (`press`). **D** = opinión, marketing, foros (`vendor`, `community`, `opinion`).
   * No se puede marcar A sin `official|peer-review`, ni B sin `official|peer-review|meta-analysis` (`SOURCE_GRADE_INFLATED`).
   * Afirmaciones duras solo con A/B; si no alcanzan: "Evidencia insuficiente".
4. **Escribir `sources.json`** — mínimo 5 fuentes, 3 dominios distintos, 2 de grado A/B, URLs `https` públicas, fecha de consulta ISO-8601 no futura:
   ```json
   { "sources": [ { "url": "https://web.dev/articles/vitals", "title": "Web Vitals (web.dev)", "retrievedAt": "2026-11-06T18:00:00-06:00", "type": "official", "grade": "A", "claims": ["umbrales CWV"] } ] }
   ```
5. **Escribir `research.md`** con las secciones **Hechos · Inferencias · Hipótesis · Vacíos · Sesgos** (≥25 palabras cada una). Reglas:
   * *Hecho*: respaldado por fuente A/B citada por URL. *Inferencia*: deducción explícita desde hechos. *Hipótesis*: se puede probar y falla de forma observable. *Vacío*: lo que no se sabe y qué lo resolvería.
   * Distinguir "tecnología confirmada" (cabeceras, código fuente, trazas) de "inferida".
6. **Sesgos a nombrar y neutralizar:** selección (solo se ven sitios visibles), supervivencia (solo se estudian los premiados), confirmación (buscar lo que ya creo), novedad, anclaje (primera referencia), autoridad (confiar en el estudio famoso), correlación/causalidad (premio ≠ conversión).
7. **Traducir a decisiones originales.** Prohibido clonar marca, copy, layout distintivo o activos ajenos. Una referencia se cita para extraer un *principio* (p. ej. "jerarquía por escala tipográfica"), no un resultado visual.

## Qué debe incluir la investigación de un negocio de clientes (además de lo anterior)
Canales del cliente leídos directamente (con fecha y limitación si hay bloqueo) · qué dice la competencia local y cómo se presenta (3 casos) · cómo busca y qué pregunta el cliente final (voz del cliente, con fuente) · normativa del sector que limita el copy · activos reales existentes y su estado de autorización. Lo que se extrae de aquí alimenta `copy`, que es el siguiente gate.

## Qué verifica la máquina y qué no
| La máquina verifica | Un humano debe juzgar |
|---|---|
| Encabezados, longitud, ausencia de marcadores y de relleno; fuentes con formato, fechas, dominios y coherencia de grados | Si las fuentes sustentan la afirmación; si falta una fuente decisiva; si el plan de búsqueda fue sesgado |

## Fuentes legítimas de partida (verificar vigencia)
W3C WCAG 2.2 (`w3.org/TR/WCAG22/`), web.dev (Web Vitals), MDN (`developer.mozilla.org`), Google Search Central (`developers.google.com/search/docs`), documentación oficial de Next.js/Playwright/GSAP/three.js, schema.org. Datos de campo: CrUX/Search Console del propio sitio.
