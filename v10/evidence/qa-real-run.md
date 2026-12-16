# QA real de LSS WEB V10 — expediente `run-2026-11-07-e9f2b106`

Archivado el 2026-12-16: el expediente está ahora en `v10/evidence/superseded/runs/run-2026-11-07-e9f2b106/` (ligado a un commit anterior; ver `v10/evidence/superseded/runs/README.md`).

Datos crudos: `v10/runs/run-2026-11-07-e9f2b106/qa/` en su momento (no versionados; su hash está en `run-record.json`, `finalDigest`). Veredicto recalculado por `node v10/scripts/verify-run.mjs run-2026-11-07-e9f2b106` a partir de esos datos (JSON completo: `qa-real-run.json`).

## 1. Identidad de la corrida (hecho)

| Campo | Valor |
|---|---|
| Commit evaluado | `a780b282b0005969f80b93fa3b476f22ea33d4c6` (árbol limpio; el runner rehúsa árboles sucios) |
| Base | `cfe17ac9b9dad6d7d9c24419630ee82f1eefbaa1` (merge-base con `main`) |
| Modo / perfil | `revision` / `premium-commercial`; riesgo efectivo `critical` |
| Ejecutor | `local-unattested` — Windows 10.0.26200 x64, Node v22.17.1 |
| Ventana | 2026-11-07T03:24:28Z → 03:30:41Z (≈6 min 13 s) |
| Digest material | `a9d2ba43…eae9b` (120 archivos) |
| Digest del runner | `aaee2a20…c465e` |
| Procedencia | `LOCAL_UNATTESTED` (no es evidencia de CI ni está atestada) |

Aislamiento: durante la corrida no se lanzó ninguna otra tarea del agente (la suite adversarial y la búsqueda del respaldo habían terminado). No se controló la actividad del propio usuario en el equipo (su Chrome estaba abierto) → ruido residual posible, ver R-19.

## 2. Resultado por check (hechos del runner + estado derivado)

| Check | Exit | Duración | Estado derivado | Naturaleza |
|---|---|---|---|---|
| lint | 0 | 16,7 s | OK | sitio |
| typecheck (2 pasos) | 0 / 0 | 4,7 s / 7,9 s | OK | sitio |
| build | 0 | 21,2 s | OK | sitio |
| links | 0 | 0,2 s | OK | sitio |
| licenses | 1 | 0,1 s | **FAIL** | decisión humana pendiente (LGPL de sharp; `v10/docs/LICENSES-LGPL-SHARP.md`) |
| e2e (Playwright, 8 proyectos) | 1 | 150,5 s | **FAIL** (por exit code) | ver §3: todos los fallos son Firefox |
| accessibility (axe) | 0 | 22,1 s | OK + 6 pendientes humanos | ver §5 |
| performance (Lighthouse) | 0 | 147,0 s | **FAIL** (presupuesto) | sitio, ver §4 |

Subchecks derivados de Playwright: browser OK, responsive OK, keyboard OK, reduced-motion OK, ctas-and-forms OK, **cross-browser BLOCKED_INFRASTRUCTURE**.

## 3. E2E por proyecto (128 casos: 96 esperados, 32 inesperados)

| Proyecto | Pasan | Fallan |
|---|---|---|
| chromium-320 / 390 / 768 / 1440 | 16/16 en cada uno | 0 |
| webkit-390 / webkit-1440 | 16/16 en cada uno | 0 |
| firefox-390 / firefox-1440 | 0/16 en cada uno | 16 + 16 |

Causa de los 32 fallos (hecho, mensaje crudo): `browserType.launch: Failed to launch the browser process` en todos. Es **infraestructura** (el Firefox de Playwright no arranca en este equipo, ya reproducido y no atribuible a la pérdida de procesos), no un hallazgo del sitio: ningún test de Firefox llegó a ejecutar una aserción. Consecuencia: la cobertura Firefox es **N/D**, no PASS.

Defecto del 404 (corrida previa) corregido: el caso «ruta inexistente responde 404 con navegación de regreso» pasa en los 6 proyectos Chromium/WebKit.

Límite de motor documentado: Playwright-WebKit no mueve el foco con Tab hacia enlaces; para ese motor el test de «saltar al contenido» enfoca el primer elemento por orden DOM. WebKit de Playwright no es Safari.

## 4. Rendimiento (Lighthouse 12.8.2, mediana de 3 corridas; laboratorio simulado, no datos de campo)

| URL @ perfil | LCP (ms) | CLS | TBT (ms) | Presupuesto móvil | Resultado |
|---|---|---|---|---|---|
| `/` @mobile | 3442,5 | 0 | 609 | LCP 2500 · CLS 0,1 · TBT 200 | LCP y TBT **exceden** |
| `/servicios/presencia-digital` @mobile | 2909,5 | 0 | 305 | ídem | LCP y TBT **exceden** |
| `/` @desktop | 688,1 | 0 | 51 | — | sin incumplimiento reportado |
| `/servicios/presencia-digital` @desktop | 613,4 | 0 | 45 | — | sin incumplimiento reportado |

El resumen del verificador muestra solo la primera causa por check (`BUDGET_EXCEEDED: /@mobile.lcpMs: 3442.50 > 2500`); los demás incumplimientos móviles salen de comparar las métricas del registro con los presupuestos de `qa.config.json` (aritmética mía, reproducible desde `qa-real-run.json`).

Comparación con la corrida previa (inicio 3,15–4,21 s; servicios ≈2,9 s): dentro del ruido del laboratorio, **sin mejora material**. La optimización probada (eliminar el reflow forzado en `HeroTitle`) mejoró la auditoría `forced-reflow-insight` de 0 a 1, pero no movió el LCP simulado. Los experimentos `inlineCss` y `preload:false` de la fuente mono no dieron ganancia (TBT empeoró) y se revirtieron. Diagnóstico completo en `DICTAMEN.md` §4. Los umbrales no se tocaron.

## 5. Accesibilidad (axe-core 4.14.0)

Sin violaciones (`violations` vacío en todas las URL/viewports). **6 grupos `incomplete`** (contraste que axe no pudo resolver automáticamente, regla `color-contrast`, impacto serious) tratados como **pendientes humanos**, no como aprobados:

| URL | Viewport | Nodos |
|---|---|---|
| `/` | 320 | 101 |
| `/` | 1440 | 111 |
| `/privacidad` | 1440 | 1 |
| `/terminos` | 1440 | 1 |
| `/servicios/presencia-digital` | 320 | 2 |
| `/servicios/presencia-digital` | 1440 | 1 |

Hipótesis (no verificada): los 101/111 nodos de `/` se deben a texto sobre fondos con degradado/capas de la dirección artística, donde axe no puede calcular el color de fondo. Requiere revisión humana con herramienta de contraste.

## 6. Estado por capa (derivado)

| Capa | Estado |
|---|---|
| intake / impact-analysis / implementation | VERIFIED |
| technical-qa | **BLOCKED** (licenses, e2e→Firefox, performance) |
| independent-review | NOT_STARTED (`AWAITING_HUMAN_REVIEWS`) |
| owner-acceptance | NOT_STARTED |
| publication-authorization | NOT_STARTED / `NOT_AUTHORIZED` |
| Autenticidad | `NOT_CERTIFIED` (sin anclas humanas); `verifierPins: MISSING` |

## 7. Qué NO prueba esta corrida

- No es evidencia de CI ni está firmada: un actor con control del equipo podría fabricarla (límite R-01, documentado).
- No mide campo (CrUX/RUM): N/D.
- No cubre Firefox, Safari real, dispositivos reales ni lector de pantalla.
- No evalúa estética ni identidad de marca.
