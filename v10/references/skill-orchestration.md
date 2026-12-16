# Orquestación de skills especializadas (contrato restaurado desde V8)

**Causa del fallo corregido (verificada).** V8 ordenaba «INVOCAR skill X» por fase y exigía rastro (SKILL.md, versión, entrada, salida, log). V10 10.3.1 conservó los *nombres* en `art-direction.md`, pero declaró de Impeccable «No se toma: su orquestación como skill» y de UI/UX Pro Max solo su «vocabulario»; el contrato no tenía ningún gate que exigiera ejecutar nada. Resultado: copy, CRO, UI/UX e Impeccable se resumían a mano y la validación aprobaba igualmente. Esta regla lo impide a nivel de contrato.

**Estándar:** todas las capacidades especializadas se consumen como **Agent Skills** (archivos `SKILL.md` y procedimientos reales), no como prompts improvisados. **No confundir skill con agente independiente:** la invocación de una skill no demuestra revisión humana ni un segundo agente autónomo.

**Quién manda.** La skill `lss-web-v10` es el **único orquestador**: decide cuándo se invoca cada especializada y con qué entrada. Las especializadas trabajan bajo ese encargo y no toman el control del proyecto (no deciden el flujo, los gates ni la publicación).

## Matriz (gate → skill → qué debe ejecutarse)
| Gate | Skill | Obligatoria | Procedimiento ejecutable | Entrada concreta | Salida |
|---|---|---|---|---|---|
| `research` | `customer-research`, `site-architecture` | sí | no | brief + fuentes (`sources.json`) | `research.md` (evidencia VOC con confianza; arquitectura e intención de búsqueda) |
| `copy` | `copywriting` | sí | no (instrucciones) | `research.md` + brief del cliente | `copy.md` |
| `cro` | `cro` | sí | no | `copy.md` | `cro.md` |
| `concepts` | `frontend-design` | **sí** | no | brief + plan de tokens | `concepts.md`; complementa, no reemplaza, a ui-ux-pro-max |
| `concepts` | `ui-ux-pro-max` | sí | **sí**: `search.py` (--design-system, dominios style/typography/color/ux) | brief del sector + posicionamiento | `concepts.md` con tokens y decisiones |
| `critique` | `impeccable` | sí | **sí**: lanzador `scripts/impeccable` (contexto + detección) | capturas y código | `critique.md` con hallazgos y correcciones |
| `seo` | `seo-audit`, `ai-seo`, `schema` | sí | no | páginas construidas | `seo.md` + cambios en el código |

## Preflight de abastecimiento (antes de cualquier gate)
`node v10/scripts/skills-preflight.mjs --agent both` verifica las 10 skills contra `v10/skills/approved-sources.json` (SKILL.md real, nombre, sha256 aprobado, sin colisión). `new-client.mjs` e `init-run.mjs` lo ejecutan antes de crear carpetas o expedientes, siempre con `--ensure` automático y `--agent both` (sin bypass). `--ensure` instala solo fuentes aprobadas (commit y sha256 por archivo; extensiones md/json/txt; sin symlinks); sin fuente aprobada o sin red → `SKILL_SOURCE_REVIEW_REQUIRED` con URLs candidatas para revisión humana. Detalle y límites: `v10/docs/SKILLS-ORDEN-ABASTECIMIENTO.md`.

## Procedimiento por skill (en este orden; sin saltos)
1. **Invocar** con la herramienta `Skill` (mecanismo de Claude Code). Eso deja un `tool_use` con id `toolu_…` en la transcripción.
2. **Ejecutar** su procedimiento real con `node v10/scripts/skill-run.mjs exec --run <id> --gate <g> --skill <s> -- <comando>` (guarda comando, exit y log con hash).
3. **Producir** la salida (el documento del gate) aplicando lo que la skill indicó, y cambiar el sitio.
4. **Registrar** con `skill-run.mjs record …`: SKILL.md (ruta+sha256+versión), invocación, procedimientos, entrada, salida, ≥3 decisiones, archivos implementados y cómo se comprobó.
5. `skill-run.mjs check --run <id>`; el verificador (`v10/lib/skills.mjs`) rechaza: registro ausente, SKILL.md alterado o no incluido en `v10/skills/skills.lock.json`, invocación no encontrada, procedimiento sin log válido, salida igual a la entrada, decisiones insuficientes, archivo implementado inexistente en el commit.

## De recomendación de la skill a corrección concreta (regla de uso de la salida)
Una salida de especialista no se pega ni se cita: cada recomendación que se adopta termina en **un cambio rastreable** (archivo y línea del sitio o del documento del gate) y cada una que se rechaza queda con su motivo en el registro de decisiones. Procedimiento: (a) `search.py "<brief del sector>" --design-system [--variance N --motion N --density N] -p "<proyecto>"` y, por separado, `--domain ux|typography|color|gsap` con 2–5 términos; (b) verificar que el resultado corresponde al sector (el catálogo puede devolver estilos genéricos); (c) tabla *recomendación → adoptada/rechazada → cambio o motivo* en `concepts.md`; (d) para `critique`, ejecutar el lanzador de Impeccable (`context` al inicio, `detect --json` al final sobre la UI terminada) y cerrar cada hallazgo con una captura nueva. Si el lanzador pide `PRODUCT.md` y la tarea no es una superficie nueva, se ofrece `init` y no se bloquea. Un resultado vacío se reintenta una vez; después se declara «sin coincidencia verificada» y no se presenta orientación general como dato del catálogo.
Notas de entorno comprobadas el 2026-11-14 (Windows): `python` en Git Bash puede estar aliado a un `python3` inexistente; usar la ruta completa al ejecutable de Python 3 y rutas con barras `/`. No es defecto de la skill.

## Compatibilidad de procedencia
Claude Code: la herramienta nativa `Skill` deja un registro comprobable en JSONL. Codex: la carga nativa `$skill-name` / `.agents/skills/.../SKILL.md` se comprueba con `skill-run.mjs record --agent codex --transcript <rollout.jsonl>`: debe existir una llamada nativa que lea el `SKILL.md` de esa skill **y la salida de esa misma llamada debe contener su frontmatter**. No basta mencionarla en prosa, ni un tool call sin respuesta. El verificador enlaza el `call_id` con la transcripción real; sin coincidencia, `SKILL_PROVENANCE_UNVERIFIED`. Esta prueba acredita lectura y aplicación trazable junto con implementación/QA, no independencia creativa ni infalsificabilidad criptográfica. No fingir llamadas de Claude Code desde Codex.

## Qué NO cuenta como ejecución
Nombrar la skill en un documento; copiar su vocabulario; un resumen interno; una invocación anterior de **otra** skill (p. ej. `lss-web-v10`); un log creado a mano (el hash no lo ata a la invocación, por eso la invocación se comprueba en la transcripción).

## Skills no disponibles
Si una skill **opcional** no está instalada como skill invocable: `skill-run.mjs unavailable` con las rutas comprobadas y el motivo (≥30 caracteres). Una skill **obligatoria** ausente bloquea el gate (`SKILL_REQUIRED_UNAVAILABLE`): se instala; no se simula. Que el SKILL.md exista en un marketplace sin estar habilitado **no** es invocación.

## Alcance honesto
Es evidencia de rastro, no prueba criptográfica: quien edite la transcripción podría falsificarla. Complementa —no sustituye— la revisión humana independiente.
