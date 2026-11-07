# Módulo `cinematic-web` — experiencias cinematográficas (perfil Cinematic Flagship)

**Cuándo se carga:** solo perfil `cinematic-flagship` (o escena 3D puntual aprobada). **No** se carga en proyectos Premium Comercial ni por defecto. Exige gate `device-qa` (dispositivos físicos) y presupuestos aprobados.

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

## Qué verifica la máquina y qué no
Máquina: estructura de `device-qa.md`, firma, presupuestos de bytes de Lighthouse (lab). Humano: dirección cinematográfica, calidad del oficio, comportamiento en dispositivos reales.
