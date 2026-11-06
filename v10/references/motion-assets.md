# Motion direction y cadena de activos
- Motion como lenguaje: identificar escena, objetivo narrativo, trigger, duración, easing, trayectoria, estado inicial/final, interrupción y comportamiento en táctil.
- Antes del build entregar storyboard y tabla de movimientos; cada movimiento debe tener finalidad y versión `prefers-reduced-motion`.
- Prototipar escena crítica y medir interacción real. Evitar scroll hijacking, autoplay invasivo o pantallas inaccesibles.
- Elegir CSS scroll-driven/View Transitions cuando compatibilidad y complejidad lo permitan; GSAP para timelines complejos; Motion para interacción; WebGL/Three.js solo si añade información espacial o identidad.
- Para 3D: inventario GLB/glTF, texturas comprimidas cuando corresponda (KTX2), tamaño, derechos, fallback estático/vídeo y presupuesto de memoria/GPU; WebGPU debe degradar con gracia.
- Registrar origen/licencia de fotografía, ilustración, tipografía, audio y modelos. No copiar referencias premiadas.
