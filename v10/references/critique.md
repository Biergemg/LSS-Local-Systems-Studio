# Módulo `critique` — revisión visual con capturas reales y corrección obligatoria (gate `critique`)

**Cuándo se carga:** gate `critique`, después de `implementation` y antes de entregar un prototipo. Recupera la Fase 7 (crítica) y la Fase 8 (corrección obligatoria) de V8, con una diferencia: aquí se critican **capturas generadas del sitio que corre**, no el código ni la intención.
**Honestidad de alcance:** esta crítica la hace el mismo equipo constructor (puede incluir una pasada de IA independiente de la sesión de construcción). **No cuenta como revisión artística independiente**: no entra en `independent-review`, no sube ninguna capa de aprobación y se reporta aparte.

## 1. Captura (la hace un script, no el agente)
`node v10/scripts/capture.mjs --run <id>` sirve el sitio construido y guarda en `v10/runs/<id>/captures/` una captura de primera pantalla y otra de página completa por **ruta × viewport** (390×844, 768×1024, 1440×900; 320×640 opcional) más `captures.json` con ruta, viewport, tamaño, hash SHA-256, commit y huella del código. Si el código cambia después, la captura queda obsoleta y el gate lo detecta. Sin navegador, el gate queda `BLOCKED`; nunca se sustituye por descripciones.

## 2. Qué se mira (con las imágenes delante)
* Primera pantalla en móvil: ¿se entiende en 5 segundos qué es, para quién y qué sigue? ¿el CTA principal está visible sin desplazar?
* Jerarquía, ritmo, densidad y espacio negativo; composición intencional en cada ancho, no apilamiento.
* Recortes, desalineaciones, solapamientos, texto sobre imagen sin contraste, desbordes, imágenes rotas o vacías, huecos sin explicación.
* Coherencia: tipografía, color, iconografía y tono entre secciones; fotografía o ilustración coherente y **honestamente etiquetada** (una ilustración no se presenta como instalación real ni como persona real).
* Copy contra diseño: titulares que se parten mal, párrafos largos, promesas que el diseño no sostiene, afirmaciones sin respaldo.
* Interacción: estados de foco, hover y error visibles; la firma funcional hace lo que dice y falla con elegancia.

## 3. Filtro de calidad (se responde por escrito, una línea cada pregunta, con evidencia)
1. ¿Se entiende la oferta en menos de 5 segundos? 2. ¿El hero transmite el nivel de calidad prometido y la claridad necesaria? 3. ¿La visual está pensada para este negocio o está impuesta? 4. ¿Cada sección ayuda a decidir? 5. ¿La versión móvil funciona de verdad? 6. ¿El CTA principal aparece lo bastante pronto? 7. ¿Hay algo bonito pero inútil? Si sí, se elimina. 8. ¿Hay algo inflado o no verificable? Si sí, se corrige. 9. ¿Parece un negocio real y no una demo superficial? 10. ¿Quedan frases vacías de agencia? 11. ¿La conversión principal es clara y dominante? 12. ¿La objeción principal se resuelve antes del CTA final? 13. ¿El FAQ responde objeciones reales? 14. ¿El sistema visual es coherente de inicio a fin? 15. ¿Cada componente tiene función comercial? 16. ¿La tipografía es legible en móvil? 17. ¿El contraste basta sobre todos los fondos? 18. ¿Los objetivos táctiles son utilizables (≥ 44 px recomendado, ≥ 24 px obligatorio)? 19. ¿La carga será aceptable en un teléfono medio? 20. ¿Este diseño podría ser de cualquier otro negocio? Si sí, falta autoría. 21. ¿Algún elemento ilustrativo puede confundirse con un hecho real? 22. ¿Funciona sin JavaScript o con movimiento reducido?

23. ¿Existen los keyframes 1440/390 de exploración y lo construido conserva su idea, regla de composición y gesto? 24. ¿El móvil tiene jerarquía propia (orden, escala, recorte) o es el escritorio apilado? 25. ¿La experiencia firma pasa la prueba de retirada y funciona con un puntero, teclado y sin movimiento? 26. ¿Los dos territorios pasaron las cinco pruebas de distinción, o uno era relleno? 27. ¿Los componentes derivan de la dirección de arte, o es un kit genérico recolorado?

## 3b. Crítica visual independiente (separada del constructor; no cuenta como revisión humana)
La autocrítica del constructor sufre sesgo de autoevaluación. Por eso, además del filtro anterior:
* **Pasada de contexto limpio:** otra sesión/subagente **sin acceso al código, al brief ni a las justificaciones del constructor** recibe solo el paquete anónimo de `review-protocol §2` (capturas 1440/768/390, grabación de movimiento reducido) y la rúbrica `v10/rubric/rubric.json`. Puntúa por criterio con justificación y lista hallazgos P0/P1/P2 **antes** de ver nada más. Su salida se guarda como `review/ai-critic.json` y **no cuenta** para umbral ni acuerdo.
* **Contraste con la autocrítica:** las discrepancias entre ambas pasadas se registran en `critique.md › Correcciones`; se resuelven con la captura, no eligiendo la opinión favorable.
* **Impeccable ejecutado** (`skill-run.mjs exec … -- impeccable detect --json <objetivos>`) sobre la UI terminada, una vez; sus hallazgos mecánicos se corrigen. Es detección de patrones, no juicio estético.
* **Límite:** una IA, aunque independiente de la sesión, comparte sesgos del modelo; esta pasada filtra defectos, **no certifica nivel**. Solo `independent-review` (humanos) aprueba.

## 4. Hallazgos y corrección obligatoria
`critique.md` lista cada hallazgo con severidad (P0 bloquea, P1 grave, P2 menor), la captura donde se ve, la causa y su estado. **Todo P0 y P1 se corrige**; los P2 se corrigen o se justifican. Después de corregir se regenera la captura y se hace una **segunda pasada** que declara qué cambió. Un hallazgo no se cierra con una frase: se cierra con la captura nueva.

## 5. Formato de `critique.md`
Secciones **Capturas revisadas · Hallazgos · Correcciones · Filtro de calidad**. «Capturas revisadas» cita por nombre de archivo cada imagen analizada (mínimo la primera pantalla móvil y de escritorio de cada ruta). «Correcciones» enlaza hallazgo → cambio → captura posterior.

## Qué verifica la máquina y qué no
Máquina: que las capturas existan, sean PNG válidos, coincidan con su hash, correspondan al código actual y estén citadas por nombre. **No juzga su calidad.** Humano: toda valoración estética; la crítica propia no sustituye a los revisores independientes del gate `independent-review`.
