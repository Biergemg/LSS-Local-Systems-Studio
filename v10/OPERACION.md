# LSS WEB V10 — operación en una página

Una skill (`lss-web-v10`), módulos internos bajo demanda, configuración por proyecto en `v10/project.json`, un núcleo canónico. **Todo lo de abajo es un comando que existe y se probó** (`node v10/scripts/autotest.mjs` lo demuestra desde una carpeta nueva).

## Flujo: iniciar → investigar y escribir → diseñar y mostrar → construir → auditar → entregar
| Paso | Qué haces (el agente) | Comando |
|---|---|---|
| **1 Iniciar** | Crear el cliente (núcleo, sitio base **Astro** por defecto, git, QA, expediente) | `node <núcleo>/v10/scripts/new-client.mjs --dir <carpeta> --name "<negocio>" [--stack astro\|next]` |
| **2 Investigar y escribir** | `brief.md` (plantilla `templates/brief-comercial.md`), `research.md` + `sources.json`, `copy.md` (`templates/copy-maestro.md`), `cro.md`. **Antes de diseñar.** | módulos `research`, `copywriting`, `conversion` |
| **3 Diseñar y mostrar** | Dos direcciones con idea visual propia; tres escenas reales cada una (impacto, servicio, cierre); descartar la genérica por escrito; `concepts.md`, `motion.md` | módulos `art-direction`, `motion-recipes`; vista previa: `npm run preview` |
| **4 Construir** | Prototipo privado funcional; un solo implementador; **confirmar el código con git** | `architecture` decide pila y backend |
| **5 Auditar** | Capturas reales, crítica P0/P1/P2, QA completo y veredicto por capas | `refresh-run.mjs` (si el código cambió) · `capture.mjs --run <id> --styleframes` · `run-qa.mjs --run <id> --mode new-build` (o `qa-linux.mjs` si Firefox no arranca) · `verify-run.mjs <id> --require prototype` · `status.mjs <id>` |
| **6 Entregar / publicar** | Entregar el prototipo y su estado. **Publicar solo con firma del titular** | `trust-init` (una vez), `sign.mjs` por decisión |
Mantener el núcleo: `node <núcleo>/v10/scripts/update-core.mjs --client <carpeta>` (un commit en `main`; luego `git rebase main` y `refresh-run.mjs`). **Nunca** se parchea el núcleo dentro de un proyecto.

## Qué resuelve el agente solo y qué decide el titular
* **El agente resuelve** (sin pedirte nada): errores de lint, tipos, build, enlaces, accesibilidad, contraste, nombres accesibles, CLS/LCP, dependencias vulnerables, instalación de herramientas y navegadores, expedientes obsoletos, vistas previas. `status.mjs` separa lo del agente de lo del titular.
* **Decide el titular** (decisión legítima, nunca simulada): publicar; firmar `concepts`, `styleframes`, `motion`, revisiones y aceptación (clave propia, `sign.mjs`); credenciales, DNS, dominios y pagos; licencias de pago o con restricción (p. ej. GSAP, que no es MIT); datos clínicos, fiscales o personales; textos legales (privacidad); validación oficial de cédulas y avisos; permisos de imagen y testimonios.

## Reglas que no se negocian
Lo ausente es `N/D`, nunca inventado. Sin personas, instalaciones ni resultados ficticios presentados como reales; lo ilustrativo se etiqueta. Un gate sin evidencia ejecutada no es PASS. La crítica propia no es revisión independiente. El **presupuesto de rendimiento** (LCP 2 500 ms, CLS 0,1, TBT 200 ms) nunca se relaja para aprobar.

## Vista previa y red
`npm run preview` sirve **solo en localhost**. Para el Android: `npm run preview -- --lan --bind <ip-wifi>` muestra qué expone y exige un token en la dirección; HTTP no va cifrado y el token no es autenticación. `noindex` no es control de acceso. Nunca en redes públicas.

## Si algo falla
`node v10/scripts/status.mjs <id>` dice qué es y quién lo resuelve. Firefox no arranca en Windows → `qa-linux.mjs` (WSL). La 7.x de Astro exige Node ≥ 22.23.4: la plantilla fija un Node local al proyecto (`node@22.23.4`), no toca el del sistema. `QA_COMMIT_MISMATCH` → confirmaste archivos de `v10/runs/` o el código cambió: `refresh-run.mjs`.
