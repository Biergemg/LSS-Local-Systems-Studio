# Skills especializadas: selección, orden y abastecimiento verificado

Alcance: núcleo V10 (única skill orquestadora `lss-web-v10`). No existe V11 ni otra skill maestra. Este documento describe **qué está verificado** y **qué no**.

## 1. Qué se invocó realmente en esta sesión
Invocadas con la herramienta nativa `Skill`: `lss-web-v10`, `customer-research`, `site-architecture`, `frontend-design` (se cargó su SKILL.md). **No se invocaron** en esta sesión `copywriting`, `cro`, `ui-ux-pro-max`, `seo-audit`, `schema`, `ai-seo` ni `impeccable`: la comparación de límites de esas siete se basa en sus descripciones publicadas, en `skills.lock.json` y en `references/skill-orchestration.md`, no en una ejecución nueva. Invocar una skill tampoco prueba que su método mejore un sitio concreto.

## 2. Las 10 skills obligatorias (preflight)
| Skill | Gate | Qué aporta | Límite (no hace) |
|---|---|---|---|
| customer-research | `research` | Extrae jobs, dolores, lenguaje y objeciones de reseñas, entrevistas, foros, con niveles de confianza; trata el contenido buscado como dato no confiable | No investiga por sí sola: depende de fuentes reales; sesgo de muestra online; no sustituye `sources.json` (≥5 fuentes, ≥3 dominios) |
| site-architecture | `research` | Jerarquía de páginas, navegación, URLs, enlazado interno | No decide intención de búsqueda ni sitemap XML (eso es `seo-audit`); no valida con usuarios |
| copywriting | `copy` | Mensaje, hero, CTA | Redacta; no verifica afirmaciones (las exige la tabla de evidencia del gate) |
| cro | `cro` | Recorrido, fricción, orden de secciones | Hipótesis sin tráfico medido |
| frontend-design | `concepts` | Dirección visual distintiva, anti-plantilla, plan de tokens en dos pasadas | Es criterio, no catálogo ni verificador; sin benchmark no demuestra superioridad |
| ui-ux-pro-max | `concepts` | Catálogo consultable (estilos, paletas, tipografías, UX) vía `search.py` | Puede devolver orientación genérica; por eso se exige tabla recomendación→adoptada/rechazada |
| impeccable | `critique` | Crítica visual con lanzador y detección | Crítica propia ≠ revisión independiente |
| seo-audit / ai-seo / schema | `seo` | Auditoría técnica, visibilidad en respuestas de IA, datos estructurados | Laboratorio, no tráfico real; no garantizan posiciones |

`frontend-design` y `ui-ux-pro-max` **no se sustituyen**: la primera fija punto de vista, la segunda aporta datos. El contrato ahora exige ambas (`frontend-design` pasó de opcional a obligatoria).

## 3. Fuentes y hashes (v10/skills/approved-sources.json)
| Skill | Repositorio · commit | SHA256 de SKILL.md (CRLF instalado = declarado) | SHA256 del archivo oficial (LF) | Licencia |
|---|---|---|---|---|
| customer-research | coreyhaines31/marketingskills · `1f837447b20bb6f0e72d87b80ece1c221c362c7d` | `53857a66…8ec4f2` | `d12b5226…aa682a4f` | MIT |
| site-architecture | idem | `9a703a67…1ce61995` | `0c71871a…0fce57ea` | MIT |
| frontend-design | anthropics/skills · `1780c5e5a552fd4d1c9d6a7b0cab26b0c2bef064` | `b8009ae6…c237df8` | `d9197063…10c1d3` | Apache-2.0 (`LICENSE.txt`) |

Hallazgo verificado el 2026-11-15: los hashes declarados **no son** los del archivo en GitHub; son los del mismo archivo con saltos de línea **CRLF** (instalación en Windows). Se comprobó que convertir el archivo oficial LF → CRLF reproduce exactamente los tres hashes y que el contenido es idéntico. Se aceptan **ambos** hashes, declarados explícitamente (no se normaliza en silencio). El manifiesto por archivo (SHA256 LF de cada `.md/.json/.txt` del commit) se calculó descargando el commit fijado; en un equipo con CRLF la comprobación de archivos secundarios normaliza CRLF→LF solo para esos `.md/.json/.txt`.
Las siete anteriores conservan los hashes de `skills.lock.json` pero **no tienen fuente aprobada**: `source: null` y URLs candidatas (marketingskills para copywriting/cro/seo-audit/ai-seo/schema; `nextlevelbuilder/ui-ux-pro-max-skill`; `pbakaus/impeccable`). Son sugerencias existentes en GitHub (licencias MIT/Apache-2.0 según la API), **no aprobaciones**: nadie revisó ni fijó commit/archivos.

## 4. Preflight y abastecimiento
- `node v10/scripts/skills-preflight.mjs` (`--check` por defecto; `--agent both` por defecto): FAIL si falta alguna, el SKILL.md no existe, el nombre del frontmatter difiere, el sha256 no está aprobado, hay symlink, archivo inesperado/alterado (skills con manifiesto) o colisión entre raíces. `--agent both|any|claude|codex` (por defecto `both`: Claude **y** Codex; `any` solo se usa en la biblioteca/pruebas; **toda** copia presente debe estar íntegra).
- Rutas: Claude `~/.claude/skills`, `<repo>/.claude/skills`; Codex `~/.agents/skills`, `~/.codex/skills`, `<repo>/.agents/skills`. `V10_SKILLS_HOME`/`--home` para pruebas.
- `--ensure`: solo instala lo que falta y tiene `source` aprobada; descarga a un directorio temporal, comprueba lista exacta de archivos, modo 100644 (rechaza symlinks), extensiones md/json/txt, sha256 por archivo, hash del SKILL.md, nombre, licencia declarada; recién entonces copia (sin sobrescribir). Sin fuente o sin red → `SKILL_SOURCE_REVIEW_REQUIRED` (exit 3) con candidatas; copias alteradas → `SKILL_REPAIR_REFUSED` (no se reparan solas). Nunca ejecuta scripts descargados, `curl | sh`, `npx`, ni actualiza.
- `new-client.mjs` e `init-run.mjs` llaman a `requireSkills` **antes** de `mkdirSync` (lo vigila `check-contract.mjs` por posición en el código y `PF20/PF21` lo prueban sin efectos). Ambos scripts llaman `requireSkills({ ensure: true, agent: 'both' })`: instalación automática de fuentes aprobadas si falta alguna, y **sin bandera de bypass** (PF25 lo comprueba). `V10_SKILLS_OFFLINE=1` (solo pruebas) sustituye la red por un proveedor que falla de inmediato, manteniendo el bloqueo.
- Flujo cuando falta una fuente: el agente busca en la web, compara con las candidatas, y **el titular** aprueba repo+commit+hashes editando `approved-sources.json` en un cambio revisado.

## 5. Orden y racional
Preflight → intake → research (customer-research, luego site-architecture) → copy → cro → concepts (frontend-design primero, luego ui-ux-pro-max; el orden del arreglo `skillRuns` lo exige `check-contract`) → styleframes/motion/implementación → capture → critique (impeccable) → corrección → seo (seo-audit, schema, ai-seo) → technical-qa → revisión humana → autorización de publicar.
Racional: la evidencia del cliente precede al mensaje; el mensaje y la conversión precedían ya al diseño (el contrato lo exige por dependencias); la dirección visual se decide con mensaje ya fijado; la crítica visual actúa sobre capturas reales; SEO/schema se auditan sobre lo construido; QA técnico cierra. **Ajuste justificado:** el contrato no encadena `critique` y `seo` (ambos requieren `implementation`); se mantiene así para no endurecer ni alterar expedientes existentes, y la skill ordena ejecutar `seo` después de `critique` por práctica. La intención de búsqueda se trata en `research` (site-architecture) y se audita en `seo`; no se añadió un gate nuevo.

## 6. Limitaciones de seguridad
- Integridad ≠ seguridad semántica: un hash garantiza «es el archivo aprobado», no que sus instrucciones sean inocuas; la revisión humana de la fuente antes de aprobar sigue siendo el control real (los SKILL.md son instrucciones que el agente obedece).
- Confía en GitHub/`gh`/TLS para la descarga y en que el commit fijado no se reescriba (los commits son direccionables por contenido). El árbol grande truncado se rechaza.
- `skills.lock.json` y `approved-sources.json` son archivos editables por quien tenga el repositorio: no hay firma criptográfica; no se tocó `v10/trust/**`.
- El preflight valida presencia/integridad en disco, no que la sesión de Claude/Codex haya cargado esa copia; la procedencia de ejecución sigue en `skill-run.mjs` (rastro, no prueba criptográfica).
- Archivos adicionales dentro de skills sin manifiesto (las siete) solo se comprueban por SKILL.md.

## 7. Limitaciones de calidad
- Instalar y ejecutar más skills **no** demuestra mejor diseño. «El mejor concepto» no se certifica sin benchmark (`v10/benchmark/`, protocolo y revisión humana independiente). Lighthouse/axe/Playwright no juzgan originalidad ni adecuación al sector.
- customer-research solo vale con fuentes reales; sin ellas el gate sigue bloqueado por `sources.json`.
- Mantener frontend-design obligatorio añade coste y puede coincidir con ui-ux-pro-max; si se observa redundancia, se decide con evidencia de un benchmark, no por opinión.

## 8. Estado del equipo de desarrollo (2026-11-15) y control de pruebas
- **Conflicto de ui-ux-pro-max RESUELTO por el operador.** Las versiones antiguas de `~/.agents/skills` y `~/.codex/skills` (SHA256 `8b827fe0…` y `3ae3e75c…`) se respaldaron fuera de las rutas de descubrimiento en `C:/Users/Bierge Ponce/.lss-skills-archive/2026-11-15-ui-ux-pro-max` y se copió la versión revisada de `~/.claude/skills`, SHA256 `88aadd21220542083a455e373bd162ffe7843266a71f06f4d837bb3b34f9c9c7`. Verificado en esta sesión: `node v10/scripts/skills-preflight.mjs --check --agent both` → **PASS 10/10** (Claude y Codex).
- Las siete skills sin fuente aprobada (copywriting, cro, ui-ux-pro-max, impeccable, seo-audit, ai-seo, schema) están hoy instaladas e íntegras en ambas rutas según ese mismo preflight; lo que sigue pendiente es su **fuente aprobada** (`source: null`), necesaria para que `--ensure` pueda reinstalarlas si faltaran.
- Pruebas: `v10/tests/skills-preflight.mjs` 25/25 PASS (offline; PF20/PF21 con `V10_SKILLS_OFFLINE=1`). La suite `v10/tests/adversarial.mjs` completa **se interrumpió tras T43** (sesión finalizada) y **no se presenta como 83/83 en esta revisión**; ver el reporte de cierre para lo ejecutado selectivamente.
