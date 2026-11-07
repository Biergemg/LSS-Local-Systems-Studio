# LSS WEB V10 · Piloto 01 · Ronda 2 — dirección artística (A 2.0 «Visor» y C 2.0 «Vecindario»)

Estado: prototipos de dirección. No es la web oficial. Ronda 1 (A/B/C) intacta en `pilot/01/directions/`.
Escrito antes del código; el apartado «Auditoría adversarial» se redactó después de verlo funcionar.

## Herramienta (elegida después de definir las escenas)
Three.js r128 (WebGL2) + bloom HDR + pase final propio. Justificación: ambas piezas necesitan luz que se comporta como luz (haz oblicuo con sombras, haz de búsqueda que ilumina fachadas y polvo, glow de emisores) y una cámara que atraviesa un espacio continuo. Eso no se obtiene con CSS/SVG ni con capas 2D. No se usó vídeo ni Blender: sin activos externos no hay procedencia que acreditar (todo es geometría y shaders propios; fuentes OFL). Coste: ~150 KB gz de librería + 80–220 KB de página.

## A 2.0 «Visor» — concepto propio
- La cámara es el logotipo. Las cuatro esquinas del visor son la arquitectura (nervaduras cada 7,8 m); el trazo verde del logotipo es una línea de señal que recorre el suelo con quiebres a 90°, como una pista de circuito.
- Una sola toma, dos escenas. Escena 1 (día, «te buscan»): pasillo de aletas con luz oblicua y sombras. El iris de una lente (hexágono con láminas) es la puerta: se abre, sobreexposición, y la escena 2 (noche, «te escriben»): techo con tiras de luz, lámparas cálidas y señal verde.
- Cada estación es un objeto de luz, no una maqueta de pantalla: mapa de puntos con un punto que se enciende (te encuentran), anillo de enfoque que se cierra (te entienden), globo de mensaje con el texto de WhatsApp escrito con luz (te escriben), cuadrícula de agenda con una celda confirmada (agendan). Final: el visor se abre y aparece el CTA.
- Cámara: dolly hacia adelante, paradas de lectura en cada estación, balanceo de mano mínimo, ligero giro en el iris. Lente 38° (58° en vertical).
- Luz/profundidad: SpotLight con sombras, niebla exponencial, láminas aditivas entre aletas, polvo, bloom, aberración cromática y grano mínimos. Paleta: ámbar → verde esmeralda, crema como emisor.
- Tipografía: Instrument Serif (titulares), Space Grotesk (interfaz), IBM Plex Mono (código de tiempo y mensaje).
- Móvil: composición propia (pasillo 2,1 m de medio ancho, FOV 58°, globo y texto reducidos, esquinas y subtítulos rehechos), no una reducción del escritorio.

## C 2.0 «Vecindario» — concepto propio
- «La luz es legibilidad.» Un barrio de cerro de noche, sin cuadrícula: calles curvas, ~470 construcciones con altura y giro irregulares, tinacos, escaleras de azotea, antenas, letreros de otros negocios, montañas con bruma, luna y estrellas.
- Una toma continua sin cortes: vuelo sobre el barrio → un haz de búsqueda recorre fachadas y polvo (en el escritorio puedes moverlo con el cursor) → encuentra el local, que se enciende (lámpara, letrero, derrame de luz) → la cámara baja a la calle, cruza la puerta → mostrador, teléfono: el mensaje se escribe, llega la respuesta y la agenda confirma la cita.
- Materiales y luz: estuco con variación, azoteas, ventanas con luz propia (ámbar, blanco cálido, TV azul con parpadeo, fluorescente), farolas con charcos de luz, luna fría. Interior con materiales estándar y dos luces puntuales.
- Tipografía: Newsreader (titulares), Inter Tight (interfaz).
- Móvil: FOV 60°, menos edificios (330), resolución limitada a 1,75×, composición vertical.

## Relación con la oferta
Las cuatro estaciones reproducen el mensaje comercial ya vigente: te encuentran / te entienden / te escriben / agendan; CTA final «Pedir mi diagnóstico» a WhatsApp con el texto predefinido. No contienen clientes, métricas ni el dato «hasta 10 diagnósticos por semana». Todo lo mostrado en pantallas es ejemplo ilustrativo y lo dice.

## Degradación progresiva
1. Rendimiento: si la media de fotograma supera 26 ms durante ~100 fotogramas, se baja la resolución (×0,84, hasta 0,62) y después se apaga el bloom.
2. `prefers-reduced-motion`: sin balanceo, sin grano ni polvo animado; la cámara sigue el scroll sin suavizado.
3. Sin WebGL o sin los scripts de CDN: la página muestra el mismo contenido como texto en orden, con el CTA (verificado sin WebGL en emulación móvil 390×844).
4. Subtítulos y CTA son HTML real (accesibles); el lienzo es decorativo (`aria-hidden`).

## Procedencia de activos
Código propio. Three.js r128 (MIT), cargado desde cdnjs/jsDelivr con versión fija. Fuentes OFL de fontsource 5.3.0 (en `fonts/`). Sin imágenes, vídeo ni audio externos. Dependencia de CDN: si cdnjs/jsDelivr no responde, se cae al texto.

## Verificación hecha (7 nov 2026)
- Render real con SwiftShader (Chromium headless) en 1280×720 y 390×844 en 7–9 puntos del recorrido de cada pieza.
- Publicadas como dos artefactos (privados, visibles desde la cuenta del titular) y abiertas en Chrome real de escritorio: scripts, fuentes y WebGL cargan; el recorrido avanza con la rueda.
- Peso aprox. (gz): A 75 KB + librerías 155 KB; C 219 KB (incluye fuentes) + librerías 155 KB.
- NO verificado: dispositivo Android real, gestos táctiles reales, fotogramas por segundo en GPU móvil, batería/temperatura, Lighthouse, axe-core, contraste del texto sobre la escena. Los subtítulos tienen degradado oscuro bajo ellos pero no se midió contraste.

## Auditoría creativa adversarial (autoevaluación; no es una auditoría independiente)
**Parece de plantilla**
- Dolly con scroll sobre escena 3D oscura con bloom, grano y subtítulos abajo a la izquierda: es el género dominante de los «sitios WebGL de agencia».
- Verde de señal sobre negro/azul noche, serif de titular + sans de apoyo (par común).
- Burbuja de chat con texto que se escribe: recurso muy visto.
- C: la ciudad de cajas con ventanas emisivas se parece a muchos prototipos de «ciudad low-poly nocturna».

**Recursos demasiado comunes**: bloom, viñeta, polvo en suspensión, cono de luz, cielo con estrellas, siluetas de montañas, teléfono sobre mostrador.

**Decisiones con autoría**
- A: la geometría del logotipo como arquitectura y como ruta; el iris como puerta entre escenas; el cambio día→noche ligado a pasar de «te buscan» a «te escriben»; objetos de luz en lugar de maquetas de interfaz.
- C: toma única sin cortes de la búsqueda a la conversación; el haz como mecánica (la luz hace legible; el local se enciende al ser encontrado, que es el título «luz encendida»); barrio de cerro irregular en lugar de cuadrícula.

**Complejidad técnica sin valor artístico apreciable**
- Sombras con mapa de 2048 y MSAA 4× en A: el patrón de sombras es poco legible a distancia.
- Estrellas, tinacos/antenas, repisas y planta del interior: casi no se ven en los planos de lectura.
- Lectura de hasta 10 farolas por píxel en C: coste sin diferencia visible a partir de la tercera.

**Lo que NO alcanza la intención cinematográfica**
- Todo son prismas y planos procedurales. De cerca (calle y interior de C; aletas de A) se ve «geometría», no materiales: sin modelado, sin texturas fotográficas, sin reflejos reales, sin personas ni vida en la calle.
- A, escena 1: la bruma ámbar baja el contraste; los muros terminan en escalones poco elegantes.
- C: el haz tiene borde duro y plano; sin profundidad de campo real; sin sonido.
- Ninguna escena demuestra todavía producción de activos: el techo lo marca el enfoque 100 % procedural.

## Diagnóstico (lo que pidió el titular si no se alcanza la ambición)
Hay un salto medible respecto de la ronda 1 (espacio 3D continuo, luz, cámara, narrativa de una sola toma). No puedo afirmar que sea «excepcional» ni de nivel internacional: Evidencia insuficiente (sin comparación con referencias ni juicio externo; el dictamen es del titular). La causa principal de lo que aún falta es el tope de los activos procedurales: pasar al siguiente nivel requiere activos de producción (modelado y renderizado en Blender o fotografía/vídeo propios) y esa decisión, con su coste, es del titular.
