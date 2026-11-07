# Módulo `creative-direction` — dirección creativa, sistema visual y autoría

**Cuándo se carga:** gates `concepts` y `styleframes` (modos `new-build`; en `revision` solo si cambia identidad o composición). **Nada se construye hasta que un humano firme `concepts` y `styleframes`.**

## A. Descubrimiento de marca (antes de dibujar)
Responder por escrito, con evidencia: ¿qué hace el negocio que otros no? (verdad de marca) · ¿qué tensión resuelve? (p. ej. "pequeño pero confiable") · ¿qué promesa **se puede comprobar**? · ¿quién decide y qué lo frena? · ¿qué NO debe parecer? Sin prueba, no hay promesa: el contenido inventado (clientes, cifras, testimonios) está prohibido.

## B. Tres territorios estructuralmente distintos
Tres paletas de la misma plantilla **no** son tres territorios. Dos territorios son distintos si difieren en **≥3 de estos 5 ejes**: (1) estructura de retícula y flujo, (2) sistema tipográfico, (3) relación imagen/texto, (4) ritmo y densidad, (5) paleta y contraste.
`concepts.md` documenta cada uno bajo **Territorio A / B / C** con: idea en una frase, esquema de página, tipografía, color con razones de contraste, activos necesarios (y su licencia), costo/tiempo, riesgo y **motivo por el que se descartaría**. Cierra con **Decisión** (la toma el titular; el agente recomienda, no decide). La ausencia de revisión humana nunca cuenta como aprobación.

## C. Composición
* Retícula explícita (columnas, módulos, márgenes) en 1440 y 390; jerarquía en máximo tres niveles; espacio negativo como decisión.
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

## H. Styleframes (gate `styleframes`)
Mínimo: hero 1440 y 390, una sección singular, CTA, y estados (foco, error, vacío). Archivos reales en `v10/runs/<id>/styleframes/` nombrados `desktop-*.png` y `mobile-*.png` (ancho ≥ 1280 y ≥ 360 px), **referenciados por nombre** en `styleframes.md` (secciones Desktop · Móvil · Rejilla y tipografía · Estados). El verificador comprueba PNG válido, tamaño y referencia; **no** juzga su calidad.

## I. Registro de decisiones de autoría
Una línea por decisión: *qué se decidió · alternativas · por qué esta sirve a esta marca · riesgo*. Sirve para la revisión ciega y para el retrabajo.

## Qué verifica la máquina y qué no
Máquina: estructura documental, imágenes válidas y referenciadas, licencias declaradas, firmas. **Humano:** originalidad, composición, tipografía, identidad, calidad de activos (rúbrica `v10/rubric/rubric.json`).
