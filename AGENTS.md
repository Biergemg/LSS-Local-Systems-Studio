<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know
This version may have breaking changes. Before changing Next.js APIs, read the matching guide in node_modules/next/dist/docs/ and check deprecations.
<!-- END:nextjs-agent-rules -->

# LSS WEB V10 — contrato obligatorio de este proyecto

Toda tarea de diseño, construcción, animación, contenido, SEO, CRO, accesibilidad, QA o release web sigue una única **Agent Skill** orquestadora: `lss-web-v10` (copia de `v10/skill/SKILL.md`). Las skills especialistas se invocan realmente; jamás se simulan ni se sustituyen por una referencia textual. El producto se llama solo LSS WEB V10.
1. Leer `v10/README.md`, `v10/contract.json`, `v10/project.json` y la skill local antes de iniciar. Sin núcleo `v10/` → `BLOCKED: CORE_NOT_INSTALLED`.
2. Cuatro etapas: **explorar → construir → validar → publicar**. Explorar y construir (hasta un **prototype** privado funcional) **no exigen firmas**. Publicar sí: firma humana auténtica del titular.
3. El mensaje va antes que el diseño: `copy` y `cro` preceden a `concepts`. Los territorios se construyen y se muestran capturados; un documento no es el entregable.
4. Modos `research` / `new-build` / `revision` / `hotfix` (el mínimo se calcula del diff) y playbooks Premium Comercial / Signature Studio / Cinematic Flagship.
5. Un único agente edita; las revisiones no se autocalifican; el agente **no firma ni aprueba**, no genera claves del titular y no modifica `v10/trust/**`, `v10/scripts/**`, `v10/lib/**`, `v10/qa/**`, `v10/qa.config.json`, la rúbrica ni el contrato.
6. Evidencia: `init-run.mjs` → artefactos en `v10/runs/<id>/` → `capture.mjs` → `run-qa.mjs --mode new-build` → `verify-run.mjs <id> --require prototype`. Los gates sin evidencia ejecutada son `BLOCKED`.
7. Bloqueos y estado: `node v10/scripts/status.mjs <runId>` distingue lo que resuelve el agente de lo que es solo del titular (y solo para publicar).
8. Antes de declarar nada: `node v10/scripts/check-contract.mjs`. La publicación exige firmas humanas verificadas y autorización explícita.
9. Nunca publicar, usar credenciales, instalar software ajeno al QA o cambiar DNS/repositorios remotos sin autorización humana explícita.
10. Un cliente nuevo se crea siempre con `node <núcleo>/v10/scripts/new-client.mjs --dir <carpeta> --name "<negocio>"`; nunca copiando archivos a mano. Un defecto del núcleo se corrige en el repositorio canónico y se propaga con `node <núcleo>/v10/scripts/update-core.mjs --client <carpeta>`; jamás se parchea dentro de la rama de trabajo.
11. No prometer rendimiento, resultados comerciales, testimonios o méritos no observados. Sin fotografía real se usa ilustración **etiquetada como tal**.
12. **Higgsfield OFF por defecto.** Antes de llamar cualquier función de Higgsfield preguntar literalmente «¿Quieres que use Higgsfield para esta tarea (puede requerir suscripción o créditos), o lo dejamos y continúo con la arquitectura gold standard de V10?». Sin autorización clara, continuar sin Higgsfield; no pausar ni degradar el proyecto. Si autoriza: precio y presupuesto por tarea; contrato/suscripción con aprobación separada; `node v10/scripts/higgsfield-gate.mjs` obligatorio. Ver `v10/references/higgsfield-opt-in.md`.
13. No crear V11 ni otra variante del sistema; toda mejora se incorpora a la única skill V10, con pruebas. No declarar nivel élite ni top sin evaluación creativa independiente.
14. **Preflight de skills:** antes de abrir un expediente corre `node v10/scripts/skills-preflight.mjs --agent both` (las 10 skills especializadas, con SKILL.md y sha256 aprobados en `v10/skills/approved-sources.json`); `init-run.mjs` lo ejecuta con `--ensure` automático, sin bypass, y aborta sin efectos si falla. Sin fuente aprobada → `SKILL_SOURCE_REVIEW_REQUIRED`: no instales por otra vía ni inventes aprobaciones. Orden: intake → research (customer-research, site-architecture) → copy → cro → concepts (frontend-design, luego ui-ux-pro-max) → construir → critique (impeccable) → seo → technical-qa → revisión humana.
15. **Skills aplicadas, no solo nombradas (10.4.2):** una sesión por sitio, abierta en su carpeta (si falta `v10/contract.json` → BLOCKED `WRONG_SESSION_ROOT`). Invoca la skill del gate con la herramienta `Skill` ANTES de escribir su documento y otra vez después de cada compactación; el hook `v10/hooks/skill-gate.mjs` (registrado en `.claude/settings.json`) bloquea la escritura si no. Cada decisión cita el archivo que cambia o dice «rechazada» con motivo. El flujo sigue hasta critique y seo (`node v10/scripts/status.mjs <id>`).

## Fuentes de verdad y seguridad
* Oferta, claims y políticas: documentación aprobada por el titular; no inventar pruebas sociales, clientes, resultados ni garantías.
* No tocar secretos, `.env*`, DNS, Vercel, GitHub remoto (incluidas reglas de branch protection), pagos ni licencias sin aprobación explícita.
* Las herramientas de QA viven aisladas en `v10/qa/` con su propio lockfile; no se añaden al build del sitio. Modificar `.github/workflows/` o los lockfiles requiere que el titular lo haya pedido y queda registrado en `impact.md` (riesgo crítico/alto).
* Archivos generados (`next-env.d.ts`, `*.tsbuildinfo`, `.ai-context/session-context.md`) están ignorados y no se versionan; no editarlos a mano.
* Respetar cambios locales preexistentes. Un gate fallido produce reporte verificable y estado `BLOCKED`, nunca un bypass.
* Evidencias, auditorías y artefactos estéticos no son equivalentes; la calidad creativa la evalúa una revisión independiente humana.
