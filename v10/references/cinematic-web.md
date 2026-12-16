# Módulo `cinematic-web` — experiencias cinematográficas (perfil Cinematic Flagship)

**Cuándo se carga:** solo perfil `cinematic-flagship` (o escena 3D puntual aprobada). **No** se carga en proyectos Premium Comercial ni por defecto. Exige gate `device-qa` (dispositivos físicos) y presupuestos aprobados. **Higgsfield no forma parte del stack obligatorio**: está OFF salvo respuesta del usuario y gate de costo por tarea (`v10/references/higgsfield-opt-in.md`). Sin suscripción, se diseña igualmente con el stack estándar.

## 1. Dirección por escenas
Guion → escenas → **plano por plano** (qué se ve, qué dice el texto, qué hace el usuario) → animatic (storyboard animado) → prototipo de la escena crítica **antes** de producir activos finales. Cada escena declara: objetivo narrativo, cámara (posición, lente/FOV, movimiento), continuidad con la anterior, interacción, degradación.

## 2. Cámara y continuidad
Definir cámara con restricciones (límites de órbita/zoom), ejes de movimiento coherentes entre escenas, y puntos de reposo legibles. La navegación por scroll mapea a un *timeline* con progreso reversible; permitir salto por anclas y teclado.

## 3. Pila técnica (decisión por necesidad)
* **DOM/CSS primero** para contenido, navegación y texto: el DOM mantiene lo accesible e indexable; el canvas es presentación.
* **GSAP** (timelines, ScrollTrigger) cuando la coreografía lo requiere. **Three.js** (o React Three Fiber en proyectos React; `drei` para utilidades) solo si hay información espacial o identidad que 2D no resuelve.
* **WebGL2** como base; **WebGPU** opcional con detección (`navigator.gpu`) y degradación a WebGL2 y luego a imagen/video estático. Verificar soporte vigente en MDN/caniuse antes de prometerlo.
* Shaders: mantenerlos pequeños y comentados; probar en GPU móvil; sin bucles no acotados; precisión explícita.

## 4. Pipeline de activos (Blender → glTF)
1. Modelado y materiales PBR en Blender (documentar versión y *add-ons*; licencias de cada modelo/textura).
2. Exportar **glTF/GLB**; aplicar escala/ejes y nombres estables; eliminar geometría invisible y UV no usadas.
3. Compresión de geometría: **Draco** (`KHR_draco_mesh_compression`) o **Meshopt** (`EXT_meshopt_compression`). Compresión de texturas: **KTX2/Basis** (`KHR_texture_basisu`) para reducir memoria de GPU.
4. Inventario en `assets.json`: origen, licencia, prueba, bytes, y presupuesto asignado.
5. Verificar en dispositivo: carga progresiva, memoria, calentamiento, batería (observar).

## 5. Presupuestos (puntos de partida; validar en dispositivo físico)
| Recurso | Móvil medio | Escritorio |
|---|---|---|
| Tiempo de cuadro | ≤ 16,7 ms (60 fps), p95 ≤ 33 ms | ≤ 16,7 ms |
| Llamadas de dibujo por cuadro | ≤ ~100 | ≤ ~300 |
| Triángulos en pantalla | ≤ ~300 k | ≤ ~1 M |
| Texturas (memoria GPU) | presupuesto explícito por escena; RGBA8 sin comprimir ≈ ancho×alto×4 B ×1,33 (mipmaps) | idem |
| Bytes de 3D inicial | decidir presupuesto y diferir el resto | idem |
Los números son **hipótesis de partida**, no estándares. Se reemplazan por mediciones del dispositivo objetivo y se registran en `motion.md` (Presupuesto).

## 6. Interacción táctil y accesibilidad
Gestos con alternativa de un solo puntero (WCAG 2.5.1, 2.5.7 arrastre); objetivo táctil ≥ 24×24 px CSS (2.5.8); sin depender de audio ni de gestos; pausa/omitir; `prefers-reduced-motion` → escena estática con la misma información.

## 7. Degradación progresiva (obligatoria)
Nivel 0: contenido y navegación sin JS de escena. Nivel 1: imagen/video estático de la escena. Nivel 2: WebGL2 reducido (menos efectos). Nivel 3: experiencia completa (WebGPU/WebGL2). Detectar por capacidad (no por *user agent*), por memoria (`navigator.deviceMemory` donde exista), `prefers-reduced-motion` y *save-data*; fallos de contexto (`webglcontextlost`) restauran el nivel inferior.

## 8. QA específico
Matriz de dispositivos físicos (≥ 2 móviles de gama distinta + 1 escritorio con GPU integrada) en `device-qa.md` (secciones **Dispositivos físicos · Resultados · Defectos**), con firma humana. Medir: cuadros caídos, tareas largas, memoria, tiempo hasta primer cuadro de la escena, comportamiento con red lenta y tras 5 min de uso.

## 9. Integración cinematográfica opcional SIN Higgsfield (escalera de coste; se sube solo con necesidad demostrada)
Higgsfield sigue OFF (`higgsfield-opt-in.md`). La calidad cinematográfica sale de la **dirección**, no del proveedor. Escalera, de menor a mayor coste y riesgo:
1. **Montaje con CSS/SVG** (clip-path, capas, `animation-timeline: view()` con `@supports`): 0 KB de JS; receta R1/R2 (ejecutadas).
2. **Plano propio fijo o vídeo corto** (R8): fotografía/vídeo de producción propia o con licencia escrita, 2–6 s, sin audio, `poster` obligatorio, ≤ 1,5 MB.
3. **Secuencia renderizada propia** (Blender Eevee/Cycles → WebP/AVIF o `webm`): cámara y luz diseñadas, sin 3D en vivo; el póster es el LCP.
4. **glTF + Three.js** (R6/R7/R10) solo si hay información espacial que 2D no resuelve **y** hay medición en móvil de gama media. La evidencia de laboratorio de este núcleo (+138 KB gz, 3,4 s de tareas largas con GPU por software) lo declara **no justificado** para servicios locales.
**Dirección obligatoria en cualquier peldaño:** lista de planos (qué se ve, lente/encuadre, qué dice el texto), guion de luz y color por escena (*color script*), ritmo de montaje (abierto → detalle → vacío) y keyframes 1440/390 (`art-direction §1c`) **antes** de producir medios. Cada medio entra en `assets.json` con origen y licencia; una imagen generada o ilustrada se rotula como tal y no simula instalaciones, personas ni resultados reales. Si se cambia de peldaño, se registra la medición que lo justifica. Esta escalera **no** exige ni da por supuesta ninguna herramienta de pago.

## Qué verifica la máquina y qué no
Máquina: estructura de `device-qa.md`, firma, presupuestos de bytes de Lighthouse (lab). Humano: dirección cinematográfica, calidad del oficio, comportamiento en dispositivos reales.
