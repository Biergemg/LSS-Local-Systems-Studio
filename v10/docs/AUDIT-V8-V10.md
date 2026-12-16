# Auditoría V8 → V10 y corrección multicliente (10.2.0)

Fecha: 2026-11-08. Rama: `fix/v10-multicliente-20261108`. V10 original (10.1.0) queda intacto en `integration/v10-visor-20261107`.

## Por qué falló al abrir el primer cliente independiente

V10 se probó construyendo la web de LSS y por eso absorbió supuestos de LSS en la parte que debía ser genérica. Siete defectos de arquitectura, comprobados leyendo el código:

| # | Defecto | Dónde | Corrección en 10.2.0 |
|---|---|---|---|
| 1 | El QA protegido tenía rutas de LSS fijas (`/privacidad`, `/terminos`, `/servicios/presencia-digital`) | `qa.config.json`, `qa/tests/site.spec.mjs`, `run-axe`, `run-lighthouse` | Check `routes`: se descubren las rutas **reales** del sitio construido (`discover-routes.mjs`), se guardan con hash en el registro y axe/Lighthouse/Playwright las usan. Lo propio de cada cliente vive en `v10/project.json` (digest registrado). `check-contract` prohíbe rutas o textos de un cliente en el QA. |
| 2 | Las pruebas asumían `next start`, `.next/server/app` y un menú `button.nav-toggle` | `qa/scripts/lib/server.mjs`, `check-links.mjs`, `site.spec.mjs` | `site.mjs` resuelve sitio estático (`out/`) o Next; servidor estático sin dependencias; detección genérica de menú. Las pruebas de consentimiento de Google/Meta pasan a un módulo opcional que solo corre con `features.lssConsent`. |
| 3 | Los gates creativos exigían **firma criptográfica** (`satisfiedAt: APPROVED`) para que el siguiente gate pudiera avanzar | `contract.json`, `derive.mjs` | Nuevo `proceedAt`: explorar y construir avanzan con `EVIDENCE_READY`. La aprobación firmada solo condiciona la capa de **publicación**. Nueva capa `prototype` (sin firmas ni anclas). |
| 4 | Las anclas de confianza vivían en el commit base: un proyecto nuevo nacía con anclas vacías y no había forma reutilizable de configurarlas | `trust.mjs`, `bootstrap-project.mjs` | El titular registra **una vez** su clave (`trust-init.mjs`, con frase obligatoria); cada proyecto nuevo hereda su **clave pública** (`new-client.mjs`). `sign.mjs` firma cada decisión con un comando. El agente no puede crear la identidad ni firmar. |
| 5 | El contrato, la skill y `AGENTS.md` se contradecían: la skill decía «firma humana antes del build» mientras el contrato no la exigía; la tabla de módulos omitía `device-qa`, aprobaciones y capas | `skill/SKILL.md`, `AGENTS.md`, `contract.json` | Una sola fuente. `check-contract` verifica ahora ciclos, dependencias fuera del modo, etapas válidas y que la skill y la plantilla de cliente mencionen **todos** los gates y capas. |
| 6 | Bootstrap manual: copiar archivos, instalar QA, ajustar rutas, configurar confianza | `bootstrap-project.mjs` | `new-client.mjs`: detecta la carpeta, instala núcleo, crea sitio base, hereda anclas, inicializa git (`main` + rama de trabajo), instala dependencias y QA, comprueba que construye y que descubre rutas, y abre el expediente. |
| 7 | El validador marcaba «relleno» cualquier documento con la palabra **«todo»** o **«método»** (patrón `TODO\b` sin distinguir mayúsculas) | `validate.mjs` | Los marcadores técnicos solo cuentan en MAYÚSCULAS y como palabra completa. |

## Capacidades de V8 que V10 no había incorporado

| Capacidad V8 | Estado en 10.1.0 | Ahora |
|---|---|---|
| Fase Copy antes de diseñar (propuesta de valor, hero, objeciones, FAQ, texto real) | Ausente; `conversion` se cargaba al final | Gate `copy` + módulo `copywriting`; texto real, tabla de afirmaciones con evidencia |
| Fase CRO (recorrido, orden de secciones, fricción, CTA) antes del diseño | Ausente como gate | Gate `cro` (módulo `conversion §9`), anterior a `concepts` |
| 3 competidores + 2 referencias de excelencia con aprendizajes | Solo genérico en `research` | Sección «Referencias» obligatoria en `concepts` |
| Dos territorios contrastados con insight del comprador y objeción que resuelve | Tres territorios por ejes, sin insight | Mínimo dos territorios; insight y objeción obligatorios en la guía; tercero opcional |
| **Firma funcional**: interacción que demuestra la oferta | Ausente | Sección «Firma funcional» obligatoria; se construye y se prueba |
| Keyframes desktop/móvil | Maquetas aparte | Capturas reales del prototipo (`capture.mjs --styleframes`) |
| Crítica visual + corrección obligatoria (Fases 7 y 8) y filtro de 22 preguntas | Ausente | Gate `critique`: capturas reales con hash, hallazgos P0/P1/P2, correcciones y segunda pasada; no cuenta como revisión independiente |
| Política de recursos ilustrativos (sin personas ni instalaciones falsas) | Parcial | Regla explícita en `creative-direction §F2`; `critique` pregunta si algo ilustrativo puede confundirse con un hecho |
| Entregable de dirección de arte y evidencia visual | Ausente | Capturas + `concepts.md` + `critique.md` |

## Lo que V8 hacía y NO se recupera, a propósito

El orquestador con 7 skills externas «congeladas», el bootstrap de skills de terceros, el contrato de 21st.dev y la entrega en 12 bloques A–L. Añadían burocracia y dependencias sin evidencia de que mejoraran el resultado visual. V10 sigue siendo **una sola skill** con módulos propios.

## Decisiones que no se tomaron

No se redujo ningún control de publicación. No se tocó `trust/`, la rúbrica ni los umbrales de rendimiento. Las firmas siguen verificándose contra anclas del commit base y las pins firmadas siguen cubriendo verificador, QA, contrato y pruebas. Lo que cambió es **qué exige cada capa**, no cuán estricta es la publicación.

## Hallazgos de la prueba de aceptación (10.2.1 a 10.2.3)

Al ejecutar V10 desde cero en dos clientes aparecieron defectos que el primer cliente no revelaba. Todos se corrigieron en el núcleo, con prueba de regresión, y no en los proyectos:

| Defecto | Corrección | Prueba |
|---|---|---|
| El servidor estático de QA devolvía 404 a las precargas RSC de Next y las capturas nunca terminaban | `server.mjs` resuelve `__next.a.b.__PAGE__.txt` → `__next.a.b/__PAGE__.txt`, con y sin grupos de rutas | T46 |
| Plantilla `not-found` con `<a href="/">`: rompía el lint de todo cliente nuevo | Usa `next/link` | contrato / lint real |
| El check `licenses` fallaba por los binarios opcionales de `sharp` en cualquier sitio, aunque no se distribuyan | Si el proyecto declara servir estático y `next.config` lo confirma (`output:'export'`, `images.unoptimized`), los opcionales con restricción de plataforma salen del alcance y la salida lo dice; sin la doble confirmación o con una LGPL no opcional, falla igual | T45 |
| La prueba de teclado ignoraba `<label>` al calcular el nombre accesible: falso positivo en cualquier formulario | Calcula `aria-labelledby`, `aria-label`, `label`, contenido, `alt`, `value`, `title`; un control sin ninguna etiqueta sigue fallando | prueba e2e real |
| `new-client` solo instalaba Chromium; el QA exige Firefox y WebKit | Instala los tres | humo de `new-client` |
| `test-results/` ensuciaba el árbol y el runner rechazaba el QA | Ignorado por plantilla; `update-core` lo añade a clientes existentes | humo |
| Un defecto del núcleo obligaba a parchear dentro de la rama del cliente (riesgo «crítico») | `update-core.mjs`: un commit en `main` del cliente; la rama de trabajo se rebasa | humo |
| `init-run --from` dejaba `implementation.json` obsoleto | Se recalcula con el commit nuevo y el mismo resumen | humo |
| Firefox de Playwright no arranca en este equipo (R-16) y un presupuesto inalcanzable bloqueaban SIEMPRE el prototipo | `technical-qa` pasa a `EVIDENCE_READY` con `PUBLICATION_PENDING` **solo** si todo lo que falla es infraestructura o presupuesto excedido; un fallo real, aun sin etiqueta, bloquea. Nunca llega a `VERIFIED` ni permite publicar | T47 |

**Piso de rendimiento medido en este equipo (laboratorio, Lantern móvil, CPU×4):** el andamio vacío de `new-client` (Next exportado, sin contenido) da LCP 4,1 s con JavaScript y 1,0 s sin él; las fuentes pesan poco. El presupuesto de 2,5 s **no se relajó**; con esta pila no es alcanzable en este equipo, por lo que ningún cliente Next lo cumplirá aquí. Sigue siendo condición de publicación: repetir en CI/otro equipo, o reducir JavaScript. No es un resultado de campo.

## Consolidación 10.3.0 (2026-11-08): de funcional a plataforma

Estado de partida verificado por el titular: 10.2.4 con dos clientes (Casandra v2 y Ríos v2). Lo que se midió, corrigió o añadió **sin rehacer lo anterior**:

| Hallazgo (reproducido) | Causa | Corrección | Prueba |
|---|---|---|---|
| e2e 138/184 y 126/168: todos los fallos eran Firefox | Firefox de Playwright **no arranca en este Windows** (sale con código 0); en Linux sí | `qa-linux.mjs` ejecuta el **mismo runner** en WSL y trae el registro; Firefox real: 184/184 y 168/168 | ejecución real de ambos clientes; la verdad sigue calculándola `verify-run` |
| LCP móvil 4 872 ms y 5 306 ms frente a 2 500 ms | Next envía ≈ 515 KB de JavaScript incluso en una página **vacía** (medido: LCP 3 452 ms; Astro vacío 632 ms con 0 KB) | Pila **Astro por defecto** (`new-client --stack`); Next queda para aplicaciones; presupuesto **sin tocar** | LCP v3: 1 656 ms y 1 354 ms (mismo Lighthouse móvil, Linux) |
| Plantilla `not-found`, `main` limitado a 70 caracteres, andamio que no cumplía el QA | andamios sin estructura mínima | Andamios con `header`, `nav`, `main`, `footer`, enlaces y `_headers`; `main` sin ancho fijo | `autotest.mjs`: andamio vacío pasa el QA completo |
| Avisos críticos de Astro 6.x (XSS y ejecución remota en optimización de imágenes) | dependencia vulnerable | Astro 7.4.7; como exige Node ≥ 22.23.4, la plantilla fija `node@22.23.4` **dentro del proyecto** (no toca el Node del sistema) | `check-security` + `npm audit`: 1 aviso bajo |
| Lo que ningún check medía: secretos, dependencias, cabeceras, formularios | no existía | `check-security.mjs` (`npm audit` de producción, secretos, contenido mixto, terceros, `noopener`, sourcemaps, `_headers`); sin red = **INCOMPLETE**, nunca aprobado | T49 |
| CSS que el navegador descarta en silencio (Astro 7 fusionó `font-stretch:118%` en `font:`) | minificador del toolchain | `check-css.mjs` + corrección en el cliente | T52 |
| Vistas previas escuchando en todas las interfaces | `host: 0.0.0.0` por defecto | `preview.mjs`: localhost por defecto; `--lan` con token, `--bind` y aviso de exposición | T48 |
| Playbook Signature Studio exigía «firma antes de construir» y tres territorios; README en 10.1.0 | texto antiguo | Playbooks reescritos; `check-contract` ahora verifica **versión única**, ausencia de reglas contradictorias en playbooks y módulos citados que existan | `check-contract` |
| Cambiar código dejaba expedientes obsoletos | el manifiesto fija el commit | `refresh-run.mjs` (expediente nuevo conservando documentos, `exploration/` y `implementation.json`) | uso real en ambos clientes |
| Sin procedimiento de fuente única | el núcleo vivía dentro del repositorio del sitio de LSS | `export-core.mjs` crea un repositorio propio (ver `PROCEDENCIA.md`) | `autotest.mjs` desde ese repositorio |

**Conocimiento nuevo (módulos internos, una sola skill):** `art-direction` (idea visual, tres escenas, autoría demostrable, qué se toma de cada fuente), `motion-recipes` (con estado de verificación honesto: solo R1 y R2 se ejecutaron), `architecture` (pila, backend, OWASP ASVS 5.0.0 proporcional), profundidad comercial en `copywriting` y `conversion`, plantillas `brief-comercial` y `copy-maestro`.
