# Diagnóstico de rendimiento móvil — qué se debe a hidratación, JavaScript, fuentes, renderizado y condiciones de laboratorio

**Naturaleza:** diagnóstico de laboratorio, N pequeño (5–6 por celda), un solo equipo. **No es evidencia de QA ni certificación.**
Los presupuestos **no se tocaron** (`v10/qa.config.json`: LCP 2500 ms · CLS 0,1 · TBT 200 ms; ver prueba T37). El veredicto de rendimiento del QA
canónico sigue siendo **FAIL**.
Etiquetas: **H** hecho medido · **I** inferencia · **Hip** hipótesis · **E** especulación. Evidencia: **C** = medición propia reproducible
(registro crudo en `v10/evidence/perf-experiments/` y en `LSS_EVIDENCIA_QA_CRUDA_2026-11-06/experimentos-rendimiento/`); no hay datos de campo.

## 1. Línea base (QA real, run `run-2026-11-07-e9f2b106`, commit `a780b28`)

Lighthouse 12.8.2, móvil, throttling **simulado** (Lantern): CPU×4, RTT 150 ms, 1,6 Mbps, latencia de petición 562,5 ms; mediana de 3 corridas.

| URL | LCP | TBT | Presupuesto |
|---|---|---|---|
| `/` | 3442,5 ms | 609 ms | 2500 / 200 → excede ambos |
| `/servicios/presencia-digital` | 2909,5 ms | 305 ms | 2500 / 200 → excede ambos |

CLS = 0 en ambas. Equipo: Intel Core i7-10510U (4 núcleos, portátil de 15 W), `benchmarkIndex` de Lighthouse entre 650 y 1300 según la corrida (H).

## 2. Experimentos de aislamiento (Lighthouse simulado, mediana de 5; ms)

| Variante (todo igual salvo lo indicado) | `/` LCP | `/` TBT | servicios LCP | servicios TBT |
|---|---|---|---|---|
| A. Base (CPU×4, red lenta) | 3480 | 632 (rango 424–3623) | 2880 | 313 |
| B. JavaScript bloqueado | 2114 | 360 | 1962 | 73 |
| C. Fuentes bloqueadas | 3377 | 263 | 2909 | 210 |
| D. CPU×1 (red lenta) | 3283 | 38 | 2666 | 22 |
| G. CPU×2 (red lenta) | 3197 | 186 | 2736 | 57 |
| E. Red rápida (CPU×4) | 816 | 637 | 567 | 397 |
| H. Ancho de banda ×10 (latencia lenta, CPU×4) | 1844 | 436 | 1644 | 300 |
| I. Latencia 20 ms (ancho lento, CPU×4) | 2501 | 525 | 2327 | 265 |
| F. Sin throttling | 497 | 27 | 199 | 16 |
| J. Throttling **aplicado** de Lighthouse (`devtools`, latencia 562,5 ms, CPU×4) | 5095 | 1052 | 2246 | 724 |

El TBT es muy ruidoso (una corrida de la base dio 3623 ms). Las diferencias menores de ~10 % no se interpretan.

## 3. Atribución

### 3.1 Hidratación y JavaScript (H, C)
* El JS transferido en `/` son **155 KB gz en 8 scripts**; el 97 % es del marco: `react-dom`+router (chunk de 70,7 KB gz) y el cliente de Next (39 KB gz).
  El código propio cliente es **≈4,7 KB gz** (5 componentes `use client`: `Nav`, `HeroTitle`, `PrivacyPreferencesButton`, `TrackingConsent`, `WhatsAppFloat`). (H)
* En la corrida mediana de `/`, la tarea larga de hidratación en el chunk de React empieza en 3061 ms, dura 382 ms y termina en **3443 ms = el LCP**. (H)
  El elemento LCP de `/` es el párrafo del aviso de consentimiento, que solo existe tras hidratar. Con visitante nuevo vs recurrente (aviso ausente),
  con throttling aplicado y N=6: LCP **3372 ms vs 1956 ms** (FCP idéntico). El aviso explica ≈1,4 s del LCP de la portada. (C)
* Con JS bloqueado el TBT baja de 632→360 (`/`) y de 313→73 (servicios): **I**: el JS (hidratación) aporta ≈43 % del TBT de la portada y ≈77 % del de servicios.
* En servicios el elemento LCP es `p.lede` (HTML del servidor), pero el LCP simulado baja de 2880 a 1962 ms sin JS: en el modelo, el pintado queda detrás de
  la descarga y ejecución de los scripts (**I**, comportamiento del modelo Lantern, no de un usuario real).
* Lighthouse señala 14 KiB de *polyfills* (`Array.prototype.at/flat/flatMap`, `Object.fromEntries/hasOwn`, `trimStart/End`) y 27 KiB de JS sin usar, **ambos dentro
  del chunk del marco**, con ahorro estimado de LCP de 90–300 ms. No es código del sitio; reducirlo exigiría cambiar la matriz de navegadores soportados (decisión del titular).

### 3.2 Fuentes (H, C)
Bloquear las 4 fuentes (89 KB) **no cambia el LCP** (3377 vs 3480; 2909 vs 2880) ni el TBT de forma distinguible. Las fuentes no son factor de LCP/TBT en este sitio.
(El FCP sube al bloquearlas; **I**: artefacto de la técnica de bloqueo.)

### 3.3 Renderizado (estilo, layout, pintura, animaciones CSS) (H, I)
* Hilo principal de la corrida mediana: `/` 3607 ms (scriptEvaluation 807, styleLayout 768, paint 263, «other» 1595); servicios 1470 ms (scriptEvaluation 584, styleLayout 294).
* Con JS bloqueado la portada **conserva 360 ms de TBT** (servicios solo 73): **I** ≈57 % del TBT de la portada no es JavaScript sino estilo/layout/pintura (hero con
  animaciones CSS de entrada, `lineUp` 0,9 s y `fadeUp` 0,8 s con retardo 0,9 s). No se ha aislado qué regla CSS lo causa: **Hip** que requiere traza del hilo principal.
* La optimización ya aplicada en `a780b28` (eliminar el reflow forzado de `HeroTitle`) no movió el LCP simulado (ver `DICTAMEN.md` §4). En la corrida mediana de `/` el reflow forzado
  restante suma 0,9 ms atribuidos a código y 34,8 ms «no atribuidos»: no es una causa material del TBT.

### 3.4 Condiciones de laboratorio (H, C)
* **El LCP lo gobierna el perfil de red simulado, no la CPU**: red rápida 816/567 ms; ancho de banda ×10 baja 1,6 s; latencia baja 1,0 s; CPU×1 apenas −0,2 s.
* **El TBT escala con el multiplicador de CPU**: 38/22 (×1) → 186/57 (×2) → 632/313 (×4). Con CPU×2 la portada queda en 186 ms (< 200) y servicios en 57 ms.
* Lighthouse documenta el multiplicador 4× calibrado para máquinas de escritorio de gama alta (`benchmarkIndex` ≈1500–2000) y ≈2× para las de gama baja (1000–1500).
  Este equipo está en torno a 1000. **Hip:** con 4× el laboratorio sobreestima la lentitud de un móvil de gama media en este equipo. **No se concluye** que los
  presupuestos se cumplan en un dispositivo real: sin datos de campo ni de dispositivo real, la experiencia de usuarios reales es «Evidencia insuficiente».
* **El método de throttling mueve el LCP de servicios entre 1,3 y 2,9 s sin cambiar la página:** Playwright con throttling aplicado (150 ms, 1,47 Mbps, CPU×4) 1348 ms; Lighthouse
  `devtools` aplicado 2246 ms; Lighthouse simulado 2909 ms. (Los perfiles no son idénticos —latencia de petición 562,5 ms en Lighthouse—, por eso solo se concluye la dependencia del método.)
* El orden de magnitud del TBT también cambia con el método (J: 724 ms en servicios, aplicado).

## 4. Respuesta resumida

| Factor | ¿Contribuye? | Cuánto (lab) | Qué se puede hacer |
|---|---|---|---|
| Hidratación / JS | **Sí**, sobre todo en `/` (LCP = fin de hidratación; ≈43–77 % del TBT) | JS de marco ≈97 % de 155 KB gz | Poco margen en código propio (≈4,7 KB). Mover el aviso a HTML de servidor es una opción (**REQUIERE TITULAR**, ver `CONSENT-BANNER-ANALYSIS.md`) |
| Fuentes | **No** | ≈0 | Nada |
| Renderizado (CSS) | **Sí**, en la portada (≈57 % del TBT, sin aislar la regla) | ≈360 ms de TBT sin JS | Requiere traza del hilo principal; **no hay defecto comprobado aún** |
| Condiciones de laboratorio | **Sí, dominante** en LCP (perfil de red) y en TBT (multiplicador de CPU/host/método) | LCP 3,3 s → 0,8 s con red rápida; TBT 632 → 186 con CPU×2 | Medir en un ejecutor calibrado (CI) y con datos de campo; **no** relajar presupuestos |

## 5. Lo que no se hizo (a propósito)
No se cambiaron presupuestos, multiplicadores de CPU ni el perfil de red del QA canónico (efecto Goodhart). No se modificó el aviso de consentimiento. No se tocó el código del sitio.
Lo único que cerraría la brecha de forma legítima: (a) decisión del titular sobre el aviso SSR (solo mejora `/`), (b) corrida del QA canónico en un ejecutor calibrado (CI) y
(c) datos de campo (CrUX/RUM) o dispositivo real. (a)–(c) requieren titular, configuración remota o hardware.

## 6. Reproducción
Datos y scripts en `v10/evidence/perf-experiments/` (`perf-experimentos*.json`, `lcp-aplicado-banner.json`, `scripts/`). Extracción de la corrida mediana: `scripts/lhx2.cjs <lighthouse.json>`.
