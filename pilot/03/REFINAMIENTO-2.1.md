# LSS WEB V10 · Piloto 01 · Ronda 3 — refinamiento cinematográfico 2.1 (A «Visor» y C «Vecindario»)

Estado: candidatos de producción para comparación artística externa. No es la web oficial. No se publicó nada en producción.
Referencia congelada: `reference-v2.0/` (copias de 2.0) y la etiqueta `pilot02-r2-approved-v2.0`. `pilot/02` queda intacto.
Fuentes 2.1: `a-visor-21/index.html`, `c-vecindario-21/index.html` (usan `../fonts/`). Diferencias exactas respecto a 2.0: `diffs/`.

## Alcance
Refinamiento, no rediseño. Concepto, narrativa comercial, recorrido, texto de la oferta y CTA se conservan. Cada cambio se aceptó solo si produjo una diferencia visible en una captura.

## Auditoría plano por plano (hallazgos reales en 2.0)
A: mancha negra en el borde del cono del foco; aletas y paredes casi sin lectura de material; globo de mensaje translúcido; portal final quemado a blanco; el sol del cielo seguía visible en la escena 2; texto sin contraste suficiente en apertura y cierre; unas 350 llamadas de dibujo.
C: la luna asomaba sobre el muro trasero del local; el celular atravesaba el mostrador; escritura del mensaje desfasada del subtítulo; local de caja plana sin materiales; haz de búsqueda con borde duro; texto sin contraste suficiente; sin punto de referencia `main` ni texto inicial en subtítulos.

## Cambios en A 2.1 (justificación)
- Raíles de perforaciones de película en el suelo: convierten el pasillo en un fotograma; es la idea del logotipo.
- Materiales de pared, aletas y suelo más claros y rugosos; foco con cono más abierto: las sombras de las aletas se leen.
- Iris con aro de lente y marcas de barril: el paso entre escenas se lee como óptica.
- Globo de mensaje opaco; portal final sin quemar; sol atenuado en la escena 2.
- Charcos de luz bajo las nervaduras, con color por escena.
- Instanciado de aletas, tiras, brazos de nervadura y perforaciones; visibilidad por trazo (`setDraw`): 350 → 55–122 llamadas de dibujo (medido en Chromium sin cabeza).
- Velo local tras los textos; `main` y subtítulo inicial.

## Cambios en C 2.1 (justificación)
- Haz de búsqueda con penumbra más suave; ventanas más luminosas; paleta de fachadas menos saturada.
- Descubrimiento: parpadeo del local al encenderse, dos anillos de pulso en la calle, lámpara de letrero.
- Local: texturas procedurales (estuco, madera, toldos a rayas), cornisa, marcos, escalón, volumen trasero (corrige la luna), cono de la lámpara colgante y polvo cálido, sombra de contacto del celular.
- Barrio: cables sobre calles principales, tapas de azotea, varillas, luces lejanas más grandes.
- Celular: textura 720×1440, posición corregida, avance ligado al scroll; subtítulo 4 aguanta hasta terminar la escritura.
- Cámara: curva de easing más suave; en vertical, inicio más bajo.
- Velo local tras los textos; `main` y subtítulo inicial.

## Verificación (7 nov 2026)
Hecho: capturas antes/después en 1280×720 y 390×844 en seis puntos del recorrido; axe-core sin violaciones; contraste texto/fondo ≥ 4.5:1 calculado sobre capturas; `prefers-reduced-motion`; sin WebGL (texto y CTA); scroll táctil con eventos CDP emulados; sin desborde horizontal; carga y scroll en Chrome real de escritorio con GPU, vía artefacto publicado.
No hecho: Android físico, fotogramas por segundo, temperatura, memoria en dispositivo de gama baja. El render de las capturas es por software (SwiftShader) y muestra el cono de C más tenue que una GPU real.
Materiales: todo procedural, sin Blender ni fotos; de cerca las superficies siguen leyéndose estilizadas. No se declara nivel de calidad; falta comparación externa.

## Procedencia
Código propio. Three.js r128 (MIT) por CDN con versión fija. Fuentes OFL (fontsource 5.3.0) en `../fonts/`. Sin imágenes, vídeo ni audio externos.
