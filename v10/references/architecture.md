# Módulo `architecture` — pila, backend y seguridad proporcionales al servicio (gates `impact-analysis`, `implementation`; se carga con `frontend-engineering`)

**Principio:** la arquitectura se elige por lo que el servicio **necesita**, no por prestigio. Una landing no recibe base de datos, autenticación, CRM ni servidor propio. La calidad del backend se demuestra con **pruebas, seguridad y mantenibilidad**, no con la cantidad de tecnologías.

## 1. Elegir la pila de frontend (decisión por escrito en `impact.md`)
| Señal del proyecto | Pila | Por qué |
|---|---|---|
| Sitio de marketing/servicios, contenido mayormente estático, formularios simples, necesidad de LCP bajo | **Astro** (`new-client` por defecto; HTML sin JavaScript, islas puntuales) | Medido en este equipo con el mismo Lighthouse móvil: página vacía **Astro LCP 632 ms y 0 KB de JS; Next 3 452 ms y 515 KB**; el presupuesto del QA es 2 500 ms |
| Estado de aplicación, sesión de usuario, rutas dinámicas, panel, mucha interactividad compartida | **Next.js** (`--stack next`) | Modelo de componentes y servidor integrados; el coste de JS se paga por una razón |
| El cliente ya tiene una plataforma (Shopify, WordPress, Webflow) | **Plataforma existente** | No se reconstruye; V10 audita y mejora dentro de sus límites |
| Solo una microinteracción (selector, calculadora) en un sitio estático | **Isla** (script del propio componente; framework solo si ya se usa) | No arrastrar React a una página por un widget |
Reglas: HTML semántico y un solo `main`; tipografía autoalojada con `font-display` controlado y ≤ 2 familias; imágenes con dimensiones, `loading` y formatos modernos; navegación con enlaces reales (sin depender de JS); responsive verificado a 320/390/768/1440; `noindex` mientras sea prototipo.

## 2. ¿Hace falta backend? (árbol de decisión)
1. ¿Recoge datos personales o de salud? **Sí** → ver §4 (datos sensibles); se evita recogerlos en el sitio si basta un canal directo (WhatsApp/teléfono con mensaje que la persona envía).
2. ¿Necesita guardar algo? **No** → sitio estático + `mailto:`/WhatsApp. **Sí, un formulario** → un servicio de formularios o una función sin servidor mínima; no una base de datos propia.
3. ¿Hay cuentas de usuario, pagos, panel o historial? **Sí** → backend real (§3) con autenticación y autorización diseñadas, no pegadas.
4. ¿Integra agenda/CRM/correo? → integración mediante API con credencial de **mínimo privilegio**, desde el servidor, nunca desde el navegador.
Si la respuesta es «no» en todo, **no se instala backend**.

## 3. Backend cuando sí es necesario (patrón mínimo)
* **API** con validación de entrada en el borde (esquema), límites de tamaño, errores sin detalles internos y versionado.
* **Base de datos** con migraciones, usuario de aplicación de mínimo privilegio, consultas parametrizadas, backups automáticos **probados con restauración** y retención declarada.
* **Autenticación y sesiones:** no inventar criptografía; usar un proveedor/librería mantenida; sesiones con cookies `HttpOnly`, `Secure`, `SameSite`; expiración y revocación; protección contra fuerza bruta.
* **Autorización:** comprobar permisos **en el servidor por recurso** (no solo ocultar botones); prueba negativa de acceso a recursos ajenos.
* **Correo y formularios:** validación, `rate limiting`, anti-abuso (honeypot/token), SPF/DKIM/DMARC en el dominio, sin reenviar contenido del usuario a ciegas.
* **Secretos:** solo en variables de entorno del hosting; nunca en el repositorio ni en el cliente; rotación documentada; `.env.example` sin valores. El agente **no lee ni escribe** secretos reales.
* **Entornos:** desarrollo, vista previa y producción separados (datos, credenciales, dominios); producción solo se despliega con autorización del titular.
* **Observabilidad:** logs estructurados sin datos personales, correlación por id de petición, alertas mínimas (errores 5xx, fallos de envío), y un plan de recuperación (quién, cómo, en cuánto tiempo).
* **Cabeceras y transporte:** HTTPS siempre; `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`; el andamio de V10 incluye `public/_headers` como base.

## 4. Datos personales y sensibles
Datos de salud y financieros son **sensibles**: requieren aviso de privacidad redactado por quien tenga competencia legal, base de legitimación y medidas técnicas proporcionales. V10 **no recoge datos de salud** en prototipos y no sustituye asesoría legal. Un formulario con datos de salud o fiscales es una **decisión del titular** (legal) antes de construirse.

## 5. Seguridad proporcional (OWASP ASVS)
Referencia: **OWASP ASVS 5.0.0** (versión estable publicada el 2025-05-30; capítulo «Encoding and Sanitization» requisitos 1.x.x, entre otros: validación, autenticación, sesiones, autorización, criptografía, configuración, protección de datos y registro). Los tres niveles (L1 base, L2 para la mayoría de aplicaciones con datos relevantes, L3 para alto valor/riesgo) se eligen según riesgo: **sitio estático de marketing → controles del `check-security` + cabeceras + sin datos sensibles; formulario con datos personales → L1 completo; cuentas y pagos → L2**. Verifica la numeración y los requisitos exactos en la norma al citarlos; este módulo no sustituye una revisión ASVS.
Lo que V10 verifica solo (`check-security.mjs`, generico): secretos versionados, dependencias de producción con vulnerabilidades altas/críticas (`npm audit`, requiere red), contenido mixto, scripts de terceros, `target=_blank` sin `noopener`, sourcemaps publicados, cabeceras declaradas. **No** es un pentest ni cubre autenticación, autorización ni lógica de negocio: eso exige pruebas propias del backend (casos negativos por rol, límites, fuzzing de entrada) y, si el riesgo lo pide, una revisión independiente.

## 6. Qué se entrega con un backend (además de lo de un sitio)
Diagrama de datos y flujos, lista de secretos requeridos (nombres, no valores), pruebas automáticas (unitarias + de autorización + de entrada inválida), checklist ASVS del nivel elegido con estado por requisito (cumple / no aplica / pendiente), runbook de backup/restauración y de rotación de secretos, y una nota de **qué queda bajo control del titular** (credenciales, DNS, pagos).
