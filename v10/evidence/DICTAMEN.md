# DICTAMEN — LSS WEB V10 (segunda ronda de remediación)

> **Actualización ronda 3 (2026-11-07):** el veredicto de este dictamen **se mantiene**: V10 NO es «ENGINEERING VERIFIED». Estado vigente, corridas y matriz en `MATRIZ-FINAL.md`, `ENTREGABLE-A-INFRAESTRUCTURA.md` y `ENTREGABLE-B-SITIO.md`. Cambios de cifras respecto a las que siguen: adversarial **61/61** (T00–T44; se añadieron 7 pruebas: T38–T39 del alcance de licencias y T40–T44, que cierran huecos hallados por mutación; 20/20 mutantes finales); corrida vigente `run-2026-11-07-8be8163c` (commit `6eaaaa5`): móvil `/` LCP 3293 ms · TBT 471 ms, servicios LCP 2841 ms · TBT 186 ms (**código del sitio idéntico al de la ronda 2: la diferencia es variación de laboratorio, no mejora**); E2E Chromium+WebKit 120/120 (+4 pruebas de consentimiento); Firefox local sigue sin arrancar (40 fallos de lanzamiento), Firefox en Linux/Docker 80/80 como diagnóstico. Correcciones a afirmaciones previas: el README de evidencia de la ronda 2 era erróneo respecto a `.gitignore` (N12), y la recomendación `--omit=optional` y la excepción de 14 paquetes LGPL quedan retiradas.

Fecha: 2026-11-06 (America/Monterrey). Rama local `feat/lss-web-v10-hardening-20261106`. Sin push, merge ni despliegue. Commit de código evaluado: `a780b282b0005969f80b93fa3b476f22ea33d4c6` (padre `ef81e9d`). El commit que añade esta carpeta de evidencia es el siguiente en la rama (un commit no puede contener su propio hash; se informa fuera de este archivo).

## 1. Veredicto

**V10 NO está «ENGINEERING VERIFIED».** Queda bloqueado por tres causas que no se ocultan ni se rebajan:

1. **Rendimiento móvil sobre presupuesto** (hecho): LCP 3442 ms en `/` y 2909 ms en servicio (presupuesto 2500); TBT 609 y 305 ms (presupuesto 200). Umbrales sin tocar.
2. **Licencias**: el check falla por la LGPL de `sharp`/libvips; requiere decisión y firma del titular.
3. **Cobertura Firefox = N/D**: el navegador no arranca en este equipo (infraestructura).

Etiquetas que **no** se otorgan: ENGINEERING VERIFIED · PREMIUM VERIFIED · TOP 1 % VERIFIED. No existe revisión artística, aceptación del titular ni autorización de publicación; el benchmark estético no se ejecutó.

Lo que sí está demostrado (ejecutado, no afirmado): el mecanismo de verificación resiste los 54 ataques adversariales; la corrida real en árbol limpio recalcula veredictos desde datos crudos; lint, tipos, build, enlaces, E2E Chromium/WebKit (96/96) y axe (sin violaciones) pasan en el sitio.

## 2. Pruebas ejecutadas

| Prueba | Resultado | Naturaleza |
|---|---|---|
| Adversarial T00–T37 (54 casos, git real, firmas SSH reales con claves desechables) | **54/54** | infraestructura de verificación |
| `v10:check` (contrato) | PASS | infraestructura |
| `sync-skills --check --global` | 4 copias idénticas, sin conflicto | infraestructura |
| `ci.yml` con `js-yaml` | válido; **no ejecutado en GitHub** | infraestructura |
| lint / typecheck / build (corrida real) | exit 0 / 0 / 0 | sitio |
| links | exit 0 | sitio |
| E2E Playwright | Chromium ×4 y WebKit ×2: 96/96; Firefox ×2: 0/32 (launch) | sitio / infra |
| axe-core 4.14.0 | 0 violaciones; 6 pendientes humanos (217 nodos de contraste) | sitio / humano |
| Lighthouse 12.8.2 (mediana de 3) | móvil excede LCP y TBT; escritorio sin incumplimiento reportado | sitio |
| licenses | FAIL (decisión humana) | humano |

Detalle y cifras: `qa-real-run.md`, `qa-real-run.json`, `adversarial-results.json`, `FINDINGS-MATRIX.md`.

## 3. Fallos corregidos en esta ronda

404 sin regreso (`app/not-found.tsx`); test de teclado de WebKit (límite de motor documentado); clasificación infraestructura/sitio/humano de motivos de bloqueo; axe `incomplete` ya no se lee como aprobado; T08 dependiente de la velocidad del equipo; `attest-build-provenance` v2→v4 tras revisar la documentación oficial; `implementation.json` con BOM (error propio); afirmación falsa del README de evidencia. Se añadieron T34–T37 por las debilidades que reveló el QA real (axe incomplete, infraestructura vs sitio, tests omitidos, relajación de presupuestos).

## 4. Rendimiento: diagnóstico y lo que NO se logró

Hechos: el perfil móvil de Lighthouse es **simulado** (Lantern: CPU×4, 1,6 Mbps, 150 ms RTT); el LCP simulado difiere mucho del observado (≈0,5 s). El elemento LCP es **texto que aparece tras hidratar**: en `/` primero la capa del lente del hero y, en su ausencia, el banner de consentimiento; en el servicio, `p.lede`. Por eso el LCP depende del coste de hidratación bajo CPU×4, no del peso de recursos (≈285 KB totales, 0 KB de imágenes, CLS 0).

Intervenciones: se eliminó la medición síncrona de `HeroTitle` (forced reflow; insight 0→1) y la capa permanece oculta hasta `data-ready`. `inlineCss` y `preload:false` en la fuente mono se probaron y se **revirtieron** (sin ganancia de LCP; TBT peor). Resultado: sin mejora material del LCP móvil; **no se resolvió**.

Opciones que requieren decisión del titular porque tocan comportamiento o cumplimiento: renderizar el banner de consentimiento en el servidor con un script mínimo (`TrackingConsent` **no se modificó**: es lógica legal), y reducir el alcance de hidratación del hero. Sesgo evitado (Goodhart): no se relajaron presupuestos ni se ocultó contenido para mejorar la métrica; T37 prueba que relajarlos haría fallar los pins.

Límite: datos de laboratorio, no CrUX/RUM. No se puede inferir la experiencia real de usuarios.

## 5. Riesgos residuales

| Riesgo | Estado |
|---|---|
| LCP/TBT móvil | Abierto (§4) |
| LGPL sharp | Propuesta documentada; sin firma → el check seguirá fallando |
| Firefox / Safari real / dispositivos / lector de pantalla | No probados (N/D) |
| Contraste (217 nodos `incomplete`) | Requiere revisión humana |
| R-01: QA falsificado localmente con logs y cadena recalculados no es detectable sin CI atestado | Documentado (T03b); la publicación sigue bloqueada |
| CI nunca ejecutado en GitHub; branch protection y CODEOWNERS sin confirmar | No probado (remoto) |
| Etiqueta `e2e: FAIL` global engañosa cuando solo falla Firefox-infra (N10) | Abierto; el desglose por subcheck es correcto |
| Respaldo del historial en la misma unidad (`C:`) | Pendiente de copia externa (R-13) |
| Sin pins firmados ni anclas humanas (`verifierPins: MISSING`, `NOT_CERTIFIED`) | Pendiente de claves del titular |

## 6. Validez del QA tras la interrupción accidental de procesos

Divulgación: durante una limpieza anterior ejecuté una terminación amplia de procesos que mató navegadores y procesos node de prueba (el Chrome del usuario sobrevivió). Efecto: la corrida en curso se interrumpió y su carpeta se recreó; dicha corrida (`run-2026-11-07-18b9e7a0`) quedó además **obsoleta** porque el código material cambió después (`QA_STALE_AFTER_CODE_CHANGE`). Se archivó su resumen en `evidence/superseded/` y **no se usa como evidencia**. La corrida vigente se hizo desde un árbol limpio, sobre el commit `a780b28`, sin otras tareas concurrentes del agente. Conclusión: la interrupción no contamina la evidencia actual. Reserva: el ruido de fondo del equipo no se controló (R-19), por lo que el TBT en particular admite variación.

## 7. Acciones que solo puede ejecutar el titular

1. Generar la clave humana (FIDO2), registrarla en `allowed_signers` y `roles.json`, y firmar los pins del verificador.
2. Activar CODEOWNERS y branch protection en GitHub y ejecutar el CI real (incluida la atestación v4).
3. Decidir y firmar la excepción LGPL (`license-exceptions.json` con `reviewedBy`, `reviewedAt`, `rationale`); la propuesta no es asesoría legal.
4. Revisar manualmente el contraste (6 grupos, `/` es el crítico) con herramienta específica.
5. Decidir sobre el banner de consentimiento (renderizado en servidor) y el alcance de hidratación para atacar el LCP móvil.
6. Convocar ≥3 revisores humanos (perfil `signature-studio`), pruebas en dispositivos reales y con lector de pantalla, y ejecutar el benchmark estético.
7. Ejecutar Firefox en otro equipo o en CI; guardar una copia del respaldo fuera de `C:`.
8. Autorizar explícitamente cualquier push, merge o despliegue (no se hizo ninguno).

## 8. Límites de independencia y sesgos

Este dictamen lo emite el mismo agente que corrigió el sistema: **no es una auditoría independiente**. Sesgos a vigilar: confirmación (las pruebas adversariales las diseñó quien implementó las defensas), Goodhart (optimizar métricas en vez de la experiencia), y autoevaluación. Mitigaciones: veredictos recalculados por código desde datos crudos, umbrales fijados por pins, y todo lo que depende de juicio humano queda en estado pendiente. Una auditoría independiente real exige un tercero con acceso al repositorio y claves propias.

## 9. Cierre

Conclusión sólida: V10 es **confiable como mecanismo** (54/54 ataques contenidos, veredictos recalculados, nada se autoriza sin firma humana) y **no está verificado como entrega**: el sitio incumple el presupuesto de rendimiento móvil y las capas de licencia, cobertura Firefox, contraste y aprobaciones humanas siguen abiertas. Inconclusos por falta de datos y no estimados: experiencia real en campo, estética frente al benchmark internacional, y comportamiento del CI en GitHub.
