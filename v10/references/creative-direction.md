# Módulo `creative-direction` — dirección creativa, sistema visual y autoría

**Cuándo se carga:** gates `concepts` y `styleframes` (modo `new-build`; en `revision` solo si cambia identidad o composición). **Los conceptos nacen de `copy` y `cro`**, no antes. La exploración y el prototipo privado **no exigen firmas**; la firma humana de `concepts`, `styleframes` y `motion` es condición de la **publicación**, no del prototipo.

## A. Descubrimiento de marca (antes de dibujar)
Responder por escrito, con evidencia: ¿qué hace el negocio que otros no? (verdad de marca) · ¿qué tensión resuelve? (p. ej. "pequeño pero confiable") · ¿qué promesa **se puede comprobar**? · ¿quién decide y qué lo frena? · ¿qué NO debe parecer? Sin prueba, no hay promesa: el contenido inventado (clientes, cifras, testimonios) está prohibido.

## A2. Referencias reales (antes de dibujar)
Tres competidores locales o directos y dos referencias de excelencia (de cualquier sector), con URL, fecha de consulta, qué se aprende y en qué se difiere a propósito. Se registran en `concepts.md › Referencias`. Se extraen **principios**, jamás composiciones, copy ni identidades. Si una plataforma bloquea el acceso, se registra la limitación; no se simula haber visto lo que no se vio.

## B. Territorios estructuralmente distintos (mínimo dos, tercero opcional)
Tres paletas de la misma plantilla **no** son territorios. Dos territorios son distintos si difieren en **≥3 de estos 5 ejes**: (1) estructura de retícula y flujo, (2) sistema tipográfico, (3) relación imagen/texto, (4) ritmo y densidad, (5) paleta y contraste.
`concepts.md` documenta cada uno bajo **Territorio A / B (y C si se explora)** con: **insight del comprador** (qué siente o teme quien decide y cómo este territorio lo atiende), idea en una frase, esquema de página, tipografía, color con razones de contraste, activos necesarios (y su licencia), costo/tiempo, riesgo, **objeción que resuelve** y **motivo por el que se descartaría**. Una sección **Firma funcional** describe la interacción que **demuestra la oferta** (no que decora): una guía, un comparador honesto, un explorador, una calculadora sin cifras inventadas, un armador de mensaje de contacto; prohibido fingir IA viva, resultados o rankings. Cierra con **Decisión** (la toma el titular; el agente recomienda, no decide). La ausencia de revisión humana nunca cuenta como aprobación.

**Umbral operativo (obligatorio, ver `art-direction §1b–1f`):** además de los ejes, el par de territorios pasa las cinco pruebas de distinción (silueta, mismo copy con otra estructura, insight distinto, criterio de descarte, riesgo asimétrico) y se decide **mirando los keyframes 1440 y 390 lado a lado**, no leyendo descripciones. `concepts.md` añade las secciones **Keyframes**, **Prueba de distinción**, **Jerarquía responsive** y **Experiencia firma** (el contrato exige solo Referencias, Territorio A/B, Firma funcional y Decisión; las demás las exige la revisión humana). La dirección de arte (idea, regla de composición, tipografía, color, gesto) precede a cualquier componente.

## C. Composición
* Retícula explícita (columnas, módulos, márgenes) en 1440 y 390; jerarquía en máximo tres niveles; espacio negativo como decisión. **La retícula de 390 es una decisión propia** (orden, escala, recorte, promoción de elementos), no la de 1440 apilada (`art-direction §1e`).
* Prueba de 5 segundos: un lector nuevo identifica qué ofrece, para quién y qué sigue. (Autoevaluación del constructor **no** es evidencia; se prueba con terceros.)
* Alineaciones y ritmos vertical/horizontal consistentes; un único foco por pantalla.

## D. Tipografía editorial
* Selección por rol (titular, cuerpo, dato) y por **licencia** (OFL/propietaria con prueba), subconjuntos, fuentes variables, `font-display`, y peso de carga.
* Escala modular con `clamp()`; medida de lectura ≈ 45–75 caracteres; interlineado de cuerpo ≈ 1,4–1,6; números tabulares para datos. *(Convenciones de legibilidad: son puntos de partida, se validan con lectura real y zoom 200 %.)*
* Control: ninguna línea de cuerpo < 16 px en móvil salvo texto auxiliar; sin saltos visibles de carga de fuente (CLS).

## E. Color y contraste (WCAG 2.2)
* Texto normal ≥ **4,5:1**; texto grande ≥ **3:1**; componentes de interfaz y gráficos ≥ **3:1** (1.4.11); la información nunca solo por color (1.4.1).
* Definir **roles** (fondo, superficie, texto, acento, estado) y verificar cada par con la fórmula de luminancia relativa de WCAG, no a ojo. Si se admite modo oscuro, se verifica por separado.

## F. Fotografía, ilustración y activos originales
Brief fotográfico (luz, encuadre, sujeto real), consentimiento de personas, derechos por escrito. Prohibido: stock genérico que simule clientes o equipo; retratos de personas reales generados con IA presentados como reales. Generación con IA solo con términos revisados y declaración explícita. Cada activo entra en `assets.json` con origen, licencia y prueba (control `licenseRequired`).

## G. Control de interfaz genérica (señales observables)
Hero centrado con degradado + dos botones · tres tarjetas idénticas con icono · "testimonios" sin fuente · apretón de manos de stock · tipografía por defecto sin decisión · sombras suaves uniformes · acordeón de preguntas como relleno.
**Prueba de sustitución:** cambia el logotipo y el rubro; si la pieza sigue funcionando igual, es genérica. Originalidad ≠ WebGL: una pieza editorial estática puede resolver mejor el problema.

## F2. Recursos ilustrativos (cuando no hay fotografía real)
Falta de fotografía no justifica cajas vacías ni imágenes de banco que simulen personas. Se diseña con **ilustración propia, geometría, tipografía, fotografía de objetos o composición editorial** y cada pieza lleva una marca visible de «ilustración». Reglas: no representar pacientes, clientes ni empleados reales; no simular instalaciones, equipos ni resultados como si fueran del negocio; no usar personas generadas con IA presentadas como reales; el hueco del retrato real se resuelve con composición que funciona **sin** la foto y deja prevista su integración. Todo recurso entra en `assets.json` con origen y licencia, aunque sea propio.

## H. Styleframes (gate `styleframes`)
Pueden ser **capturas del prototipo funcional** (`capture.mjs`) en lugar de maquetas aparte: el resultado visual real vale más que un informe. Mínimo: hero 1440 y 390, una sección singular, CTA, y estados (foco, error, vacío). Archivos reales en `v10/runs/<id>/styleframes/` nombrados `desktop-*.png` y `mobile-*.png` (ancho ≥ 1280 y ≥ 360 px), **referenciados por nombre** en `styleframes.md` (secciones Desktop · Móvil · Rejilla y tipografía · Estados). El verificador comprueba PNG válido, tamaño y referencia; **no** juzga su calidad.

## H2. Keyframes previos a componentes
Antes de los styleframes del prototipo existen los **keyframes de exploración** (`v10/runs/<id>/exploration/keyframes/kf-<territorio>-<escena>-1440|390.png`, 6 por territorio, `art-direction §1c`). Los styleframes posteriores muestran el territorio elegido ya construido; los keyframes son su origen y permiten comprobar fidelidad (¿lo construido conserva la idea, la regla de composición y la jerarquía móvil?). Una divergencia no declarada es hallazgo de `critique`.

## I. Registro de decisiones de autoría
Una línea por decisión: *qué se decidió · alternativas · por qué esta sirve a esta marca · riesgo*. Sirve para la revisión ciega y para el retrabajo.

## Qué verifica la máquina y qué no
Máquina: estructura documental, imágenes válidas y referenciadas, licencias declaradas, firmas. **Humano:** originalidad, composición, tipografía, identidad, calidad de activos (rúbrica `v10/rubric/rubric.json`).
