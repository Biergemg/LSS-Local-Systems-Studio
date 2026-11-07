# Entregable B — Sitio LSS: defectos, rendimiento móvil, consentimiento, licencias, Firefox y revisión humana

Fecha de corte: 2026-11-07. Corrida vigente: `run-2026-11-07-8be8163c` (commit `6eaaaa5`, árbol limpio, `LOCAL_UNATTESTED`).
**El código del sitio (`app/`, `components/`, `lib/`, `public/`, `data/`, `next.config.ts`, `package*.json`) no cambió entre `a780b28` y `6eaaaa5`** (`git diff --stat` vacío).
Esta ronda no modificó el banner, los presupuestos ni la hidratación. Ningún presupuesto se alteró (`v10/qa.config.json` intacto).

Etiquetas: **H** hecho medido · **I** inferencia · **Hip** hipótesis · **E** especulación.

## 1. Estado del QA del sitio (H)

| Check | Resultado | Nota |
|---|---|---|
| lint / typecheck / build / links | OK (lint: 0 errores, 10 avisos preexistentes en `v10/`) | |
| E2E Chromium (320/390/768/1440) y WebKit (390/1440) | **120/120** | incluye 4 pruebas `[consent]` nuevas y 404 |
| E2E Firefox | 0/40: `browserType.launch` | infraestructura local, ver §5 |
| axe-core 4.14.0 | 0 violaciones; 6 grupos `incomplete` de contraste (217 nodos) | pendiente humano, ver §6 |
| Lighthouse móvil `/` (mediana de 3) | LCP **3293 ms**, TBT **471 ms** (rangos 3228–3298 / 315–719) | presupuesto 2500 / 200 → **FAIL** |
| Lighthouse móvil servicios (mediana de 3) | LCP **2841 ms**, TBT 186 ms (129–211) | LCP **FAIL**; TBT dentro de presupuesto en esta corrida |
| Lighthouse escritorio | LCP 654/603 ms, TBT 30/17 ms | OK |
| licenses | FAIL | decisión del titular, ver §4 |

**Cuidado con leer mejoras donde no las hay:** entre la corrida de `a780b28` (`/` 3442/609; servicios 2909/305) y esta (3293/471; 2841/186) el código del sitio es idéntico.
La diferencia (LCP −4 %/−2 %, TBT −23 %/−39 %) es **variación de laboratorio** (I; efecto de carga del equipo, ruido de Lantern). Que TBT de servicios haya quedado por debajo de 200 ms en una corrida **no** es una corrección ni una evidencia de cumplimiento (sesgo: conclusión sobre un resultado favorable aislado).

## 2. Rendimiento móvil: qué corresponde a cada factor

Detalle, tablas y reproducción: `PERF-DIAGNOSIS.md`. Resumen (laboratorio, N pequeño, un equipo; sin datos de campo):

| Factor | ¿Contribuye? | Evidencia | Acción legítima |
|---|---|---|---|
| Hidratación | **Sí** en `/`: el LCP simulado coincide con el fin de la tarea larga de hidratación (3061 ms + 382 ms = 3443 ms); el elemento LCP es el párrafo del aviso de consentimiento, que sólo existe tras hidratar | H | Opción O1 del banner (REQUIERE TITULAR) |
| JavaScript | **Sí**, pero casi todo es del marco: 155 KB gz, de los que el código propio cliente son ≈4,7 KB; con JS bloqueado el TBT baja ≈43 % (`/`) y ≈77 % (servicios) | H/I | Poco margen propio; polyfills (14 KiB) son del chunk del marco |
| Fuentes | **No** | bloquear las 4 fuentes (89 KB) no cambia LCP/TBT distinguiblemente | Nada |
| Renderizado (estilo/layout/pintura) | **Sí** en la portada: con JS bloqueado quedan 360 ms de TBT (≈57 %) | I; regla CSS causante **no aislada** (Hip) | Requiere traza del hilo principal |
| Condiciones de laboratorio | **Dominante** en LCP (perfil de red simulado: red rápida 816 ms; ancho de banda ×10 −1,6 s) y en TBT (escala con el multiplicador de CPU: ×1 38, ×2 186, ×4 632 ms) | H | Ejecutor calibrado (CI) y datos de campo |
| Método de medición | Mueve el LCP de servicios entre 1,35 s y 2,9 s sin cambiar la página | H | No comparar métodos entre sí |

Respuesta directa: el defecto **no** es de fuentes ni de peso de recursos (285 KB, 0 KB de imágenes, CLS 0). Es una combinación de hidratación del marco + coste de render
de la portada + un perfil de laboratorio severo para este equipo (host `benchmarkIndex` ≈650–1300 frente a la calibración 4× para ≈1500–2000; Hip). No se demuestra que usuarios reales superen o no superen los umbrales: **Evidencia insuficiente**.

**Qué quedó sin corregir y por qué:** no existe aún una causa de código comprobada y barata de corregir sin decisión externa. Las dos palancas reales
(aviso de consentimiento renderizado en servidor; reducir hidratación del hero) tocan comportamiento/cumplimiento o diseño → REQUIERE TITULAR. Lo demás sería Goodhart (relajar umbrales, ocultar contenido).

## 3. Banner de consentimiento: análisis previo (no se modificó)

Documento: `CONSENT-BANNER-ANALYSIS.md`. Conclusiones:

* **Funcional/técnico (H):** GA/Meta sólo se inyectan tras «Permitir»; el aviso no se renderiza en SSR (`pending`) y aparece tras hidratar; revocar borra `_ga*` y recarga. Se detectó que **no existía ninguna prueba del consentimiento**; ahora hay 4 (primera visita sin tráfico a terceros, rechazar, permitir, revocar) que pasan en Chromium ×4, WebKit ×2 y Firefox (Linux).
* **Rendimiento (C):** el aviso añade ≈1,4 s al LCP de `/` sólo para visitantes nuevos (3372 vs 1956 ms, N=6). No basta para aprobar: servicios excede el LCP **sin** que el aviso sea su LCP.
* **Legal (I, grado A para el texto; no es asesoría legal):** el diseño actual (opt-in previo) es más estricto que lo que exige la LFPDPPP (reforma DOF 2025-03-20; art. 7 consentimiento tácito, art. 16 aviso simplificado; sin reglas explícitas de cookies) y compatible con regímenes opt-in. Cargar GA/Meta antes del sí **reduce** el nivel de cumplimiento → descartado.
* **Opciones:** O0 mantener · **O1** aviso en HTML de servidor + script mínimo (pendiente de prototipo medido; REQUIERE TITULAR) · O2 reducir/reubicar para dejar de ser LCP (rechazada: Goodhart) · O3 cargar antes del consentimiento (rechazada).
* **Hallazgo adicional (H):** el build auditado dependía de `.env.local` no versionado (Meta Pixel); en un clon limpio el texto/etiquetas del aviso pueden diferir. Las pruebas `[consent]` buscan los botones por `/^Rechazar/` y `/^Permitir/` para tolerar ambas variantes.

## 4. LGPL de Sharp/libvips: situación real

Documento: `v10/docs/LICENSES-LGPL-SHARP.md` (v2). **No se pidió ninguna excepción genérica y no se creó `license-exceptions.json` ni `deploy-targets.json`.**

* H: 14 de los 25 paquetes `@img/*` son LGPL-3.0-or-later; `sharp@0.34.5` (Apache-2.0) llega como dependencia **opcional** de `next`; el sitio no usa `next/image` (0 coincidencias; `imageKB` 0). Cada plataforma instala **exactamente un** paquete LGPL.
* Por tanto una excepción para «los 14» sería **injustificada**: basta una por plataforma de despliegue. La propuesta anterior se retiró (`v10/evidence/superseded/`).
* Retractación: la sugerencia previa `npm ci --omit=optional` es **insegura** (los 8 `@next/swc-*` también son opcionales); no se recomienda.
* Texto primario verificado: GPL-3.0 §0, «Mere interaction with a user through a computer network, with no transfer of a copy, is not conveying». I: servir el sitio desde un hosting no «transmite» libvips; se transmitiría al entregar `node_modules`/imagen/binario a terceros. L: la interpretación jurídica final no es mía.
* **Corregido localmente:** el checker admite alcance por plataforma sólo si el titular confirma `v10/qa/deploy-targets.json` (fail-closed; T38/T39); el alcance nunca aprueba una licencia.
* **Resultado actual: FAIL**, correcto mientras el titular no confirme plataforma y excepción.

## 5. Firefox

* **Local (Windows): BLOQUEADO (H).** El binario de Playwright 1.65.0 (`firefox-1572`) sale con código 0 inmediatamente, también autónomo, con copia limpia y tras reinstalar. Hip (no verificada): política de seguridad/antivirus del equipo. No se alteró la configuración del equipo.
* **Entorno alternativo (Linux, Docker oficial `mcr.microsoft.com/playwright:v1.65.0-noble`): ejecutado, 80/80** (firefox-390/1440 + controles chromium), incluidas las 4 pruebas de consentimiento. Es **diagnóstico**: no entra en la cadena canónica ni cierra `cross-browser`. Detalle: `FIREFOX-ENTORNO-ALTERNATIVO.md`.

## 6. Revisión humana: preparada, no ejecutada

`HUMAN-REVIEW-KIT.md`: lista de trabajo de los 6 grupos `color-contrast` incompletos con selectores, motivo de axe e hipótesis (pseudo-contenido, caracteres no BMP, `#efece6` sobre `#efece6` en `.pr-n` probablemente por estado de animación, aviso superpuesto), procedimiento (contraste 1.4.3/1.4.11, teclado, lector de pantalla, zoom/reflujo, movimiento reducido, rúbrica de diseño) y reglas de separación de funciones. **Ninguna fila es PASS.**

## 7. Qué se puede cerrar localmente y qué no

| Cerrable localmente (hecho) | Requiere autorización/firma/configuración remota |
|---|---|
| Atribución del rendimiento · pruebas de consentimiento · alcance de licencias fail-closed · kit de revisión humana · reproducción en clon limpio · Firefox en Linux · evidencia cruda duradera | Excepción LGPL y plataforma de despliegue (titular) · decisión sobre el banner SSR (titular) · revisión de contraste/a11y/diseño (humanos) · pins/anclas firmados (titular) · CI/atestación, CODEOWNERS, branch protection (GitHub) · datos de campo CrUX/RUM y dispositivos reales |

## 8. Cierre

Conclusión sólida: el incumplimiento del presupuesto móvil **es real en este laboratorio y no se resuelve ocultando nada**; su causa es principalmente hidratación del marco + render de la portada bajo un perfil de red/CPU severo, no fuentes ni peso. Lo restante exige decisiones del titular o mediciones fuera de este equipo.
Inconclusividad explícita: no se sabe si usuarios reales cumplen LCP/INP/TBT (sin campo), qué regla CSS genera el 57 % del TBT de la portada (sin traza), ni si el aviso SSR llevaría `/` por debajo de 2500 ms (sin prototipo).
