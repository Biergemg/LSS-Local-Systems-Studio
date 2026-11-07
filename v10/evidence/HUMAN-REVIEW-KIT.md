# Kit de revisión humana — contraste, accesibilidad y diseño

**Estado: PREPARADO, NO EJECUTADO. Ningún elemento de este kit es PASS.** Cada fila queda `PENDIENTE-HUMANO` hasta que una persona la
revise y registre el resultado según `v10/qa/references/review-protocol.md` y `rubric.json`. Una herramienta automática (axe) que declara
"incomplete" significa *no pudo decidir*, no *aprobó*.

Datos crudos: `v10/evidence/human-review-axe-incomplete-detail.json` (nodos, selectores, HTML, motivo axe).
Etiquetas: **H** hecho medido · **I** inferencia · **Hip** hipótesis sin verificar.

## 1. Lista de trabajo — grupos `color-contrast` incompletos (axe-core 4.14.0)

| # | Ruta @ ancho | Nodos | Motivo axe | Elementos (muestra) | Hipótesis de causa (Hip) | Qué debe comprobar la persona |
|---|---|---|---|---|---|---|
| 1 | `/` @320 | 101 | `pseudoContent` 92, `nonBmp` 5, `equalRatio` 4 | `#h1 .ln > span` (3 líneas), `.hx-lede`, `.btn-lg.btn-primary`, `.link-line`, `.hx-ticks > li` | axe no calcula contraste cuando hay pseudo-elementos (`::before/::after`) o fondos no deterministas sobre el texto | Medir manualmente fg/bg reales de h1, lede, botón primario, enlace y lista (herramienta: DevTools "Contrast" o Colour Contrast Analyser). Umbral WCAG 2.2 AA: 4.5:1 texto normal, 3:1 texto grande (≥24 px, o ≥18.66 px en negrita) |
| 2 | `/` @1440 | 111 | `pseudoContent` 99, `nonBmp` 5, `equalRatio` 7 | ídem + `.pr-step .pr-n` (01–04…) | ídem | ídem, en escritorio |
| 3 | `/privacidad` @1440 | 1 | `elmPartiallyObscuring` | `.privacy-consent > div:nth-child(1) > p` | el aviso de consentimiento (posición fija) se superpone al contenido de la página | Con el aviso visible: ¿el texto del aviso es legible y cumple 4.5:1 sobre su propio fondo? ¿tapa contenido esencial al desplazarse? |
| 4 | `/terminos` @1440 | 1 | `elmPartiallyObscuring` | ídem | ídem | ídem |
| 5 | `/servicios/presencia-digital` @320 | 2 | `elmPartiallyObscured` 1, `elmPartiallyObscuring` 1 | `.nav-inner > a[href="/"] > div > span:nth-child(1)` (marca en la barra) y el aviso | el aviso fijo y la barra de navegación se solapan en 320 px | Verificar a 320 px que el logotipo/marca queda legible y que el aviso no lo oculta |
| 6 | `/servicios/presencia-digital` @1440 | 1 | `elmPartiallyObscuring` | `.privacy-consent > div:nth-child(1) > p` | ídem 3 | ídem 3 |

### Observaciones específicas (no son veredictos)

* **`.pr-n` con fg = bg = `#efece6`, ratio 1 (H, axe)**: valor leído por axe en el momento del escaneo. **Hip**: los elementos `.reveal`
  parten de un estado de animación de entrada (opacidad/transformación) y axe leyó un estado intermedio; **no verificado**. Si en el estado final el
  número `01…04` fuese realmente del mismo color que el fondo, sería un defecto real. La persona debe verlo con la animación completada y con
  `prefers-reduced-motion: reduce`.
* **Flechas `→` (`nonBmp`, 5 nodos)**: son decorativas (`aria-hidden="true"`); axe no puede medir contraste de texto que no está en el plano básico.
  Comprobar visualmente que son perceptibles (contraste no textual 3:1 si transmiten información; si son puramente decorativas no se exige).
* **Grupos 3–6 (aviso de consentimiento) dependen de la decisión del banner**: si el titular autoriza prototipar O1
  (`CONSENT-BANNER-ANALYSIS.md`), estos grupos deben re-abrirse sobre el resultado. No cambiar el banner para "limpiar" axe.
* **`.env.local` (H)**: el build auditado usó un `.env.local` no versionado (Meta Pixel). El texto del aviso ("Google Analytics … Meta …") puede
  diferir en un clon limpio; revisar ambas variantes.

## 2. Procedimiento

1. Revisor humano **distinto de quien implementó** el cambio (separación de funciones; ver `v10/trust/roles.json`). Registrar su identidad.
2. Preparar entorno: `npm run build && npm start` (puerto 3107) con el commit exacto a revisar; anotar el hash de commit y el navegador/versión.
3. Contraste (WCAG 2.2 SC 1.4.3, 1.4.11): recorrer las filas 1–6; para cada nodo medir fg/bg en el estado final (animación completa) y con el aviso
   visible/oculto. Registrar ratio medido y resultado `CUMPLE / NO CUMPLE / NO APLICA` con captura.
4. Teclado (SC 2.1.1, 2.4.7, 2.4.3): recorrer `/`, `/servicios/*`, `/privacidad` solo con Tab/Shift+Tab/Enter/Esc; el foco debe ser visible, el aviso de
   consentimiento alcanzable y operable (Permitir/Rechazar), sin trampas de foco; "Preferencias de privacidad" operable.
5. Lector de pantalla (NVDA + Firefox/Chrome en Windows; VoiceOver en iOS/macOS si hay dispositivo): jerarquía de encabezados, nombre accesible
   de botones/enlaces, anuncio del aviso de consentimiento, flechas decorativas ignoradas.
6. Zoom/reflujo (SC 1.4.4, 1.4.10): 200 % y 400 % a 1280 px (equiv. 320 px); sin pérdida de contenido ni scroll bidireccional; revisar solape aviso/barra.
7. Movimiento (SC 2.3.3 / `prefers-reduced-motion`): con la preferencia activada no debe haber animaciones que oculten contenido.
8. Diseño (rúbrica `v10/qa/references/rubric.json`): puntuar cada criterio con evidencia (captura) y justificar; no promediar para aprobar.
9. Registrar el resultado en `v10/evidence/human-review/<fecha>-<revisor>.md` (+ capturas) y **solo entonces** el titular decide si actualiza el estado en
   el veredicto firmado. El agente no escribe ni infiere ese resultado.

## 3. Límites declarados

* Este kit no establece conformidad WCAG: axe cubre una fracción de los criterios (consenso B: las herramientas automáticas detectan sólo una parte de los problemas).
* Las hipótesis de causa de la tabla no están comprobadas; son orientación para el revisor.
* La revisión de diseño ("premium") es juicio humano; ninguna métrica de este repositorio la sustituye.
