# Ejecución real de Agent Skills — brecha creativa élite → remediación (2026-11-14)

Rama de la sesión: `audit/agent-skill-elite-20261114` (preexistente; no se creó otra). Alcance editado: solo `v10/references`, `v10/playbooks`, `v10/docs`. **No se tocó** `v10/scripts`, `v10/lib`, `v10/contract.json`, la rúbrica, `v10/trust`, `v10/skill/SKILL.md`, Clientes, remotos ni credenciales. Higgsfield: **no invocado, no instalado, no pagado**. **Dentro de la sesión** no hubo commit ni push.

> **Estado posterior a la sesión (integración, fuera de ella):** la remediación documentada aquí se confirmó después con el commit `fbda659ada5202fb1936fdb2790cf5f155308bff` (`feat(V10): apply executed Agent Skills to creative direction and quality gates`) y se integró en `main` por *fast-forward*. La rama de auditoría original fue borrada; no hubo push ni remoto. Verificado al corregir este informe con `git cat-file -t` (el objeto es un `commit`) y `git branch --contains fbda659` (lo contiene `main`). Este informe se corrige en una rama temporal propia, solo para precisión documental. El resto del texto describe lo ocurrido durante la sesión y se conserva como estaba.

> Este informe **no** declara nivel élite, top 1 % ni aprobación artística. Documenta qué se cambió en las fuentes y qué evidencia existe.

## 1. Skills realmente invocadas (verificable en la transcripción de la sesión)
| Skill | Mecanismo | Resultado observado |
|---|---|---|
| `lss-web-v10` | herramienta nativa `Skill` (primera acción) | Devolvió su SKILL.md (sistema 10.4.1) |
| `ui-ux-pro-max` | herramienta nativa `Skill` | Devolvió su SKILL.md; **además** se ejecutó su procedimiento (ver §2) |
| `impeccable` | herramienta nativa `Skill` | Devolvió su SKILL.md; **además** se ejecutó su lanzador (ver §2) |

No se invocaron `copywriting`, `cro`, `seo-audit`, `ai-seo`, `schema` (no aplican: no hay sitio ni gates `copy/cro/seo` en esta tarea). **No se usó `skill-run.mjs` ni se creó un expediente `v10/runs/<id>/`**: no hay registro `skills/` ni hash de procedimiento en el repositorio; la procedencia es solo la transcripción. Es evidencia de rastro, no prueba criptográfica.

Intentos fallidos (para transparencia): en el primer turno todos los comandos de ejecución fueron bloqueados por permisos y no se hizo nada; en este turno el primer `search.py` falló con `python` aliado a `python3` inexistente en Git Bash (`Exit code 126`), y se repitió con la ruta completa del ejecutable.

## 2. Comandos ejecutados y resultados
| Comando (resumen) | Resultado |
|---|---|
| `"…/Python312/python.exe" "…/ui-ux-pro-max/scripts/search.py" "studio editorial portfolio storytelling brand" --design-system --variance 8 --motion 6 --density 3 -p "V10 gap" -f markdown` | Salió con sistema de diseño: patrón *Scroll-Triggered Storytelling*; estilo *Brutalism*; tipografía Inter (titular) + Playfair Display (cuerpo); preset GSAP *Stagger List*. No se persistió (sin `--persist`) |
| `… search.py "mobile first breakpoint hierarchy" --domain ux -n 4` | 4 resultados; relevante: probar en 320/375/414/768/1024/1440 |
| `… search.py "scroll storytelling reduced motion pin" --domain gsap -n 3` | 3 resultados; relevante: pin ≤ 1–2 secciones, `scrub` 0,5–1,5, `matchMedia` reduce |
| `sh "…/impeccable/scripts/impeccable" context` | Salió: `NO_PRODUCT_MD` / `PRODUCT_INIT_REQUIRED` (el repo no es una superficie de UI), `MANUAL_DETECTOR_REQUIRED`, `UPDATE_AVAILABLE` (instalada 4.8.0, última 4.9.0; **no se actualizó**) |
| `node v10/scripts/check-contract.mjs` (antes y después de editar) | `V10 CONTRACT PASS …` exit 0, ambas veces |
| `npm run v10:check` (antes y después) | `CONTRACT PASS`, `HIGGSFIELD_POLICY_PASS`, `AGENT_SKILLS_CODEX_PASS`, exit 0 |
| `git diff --check` | exit 2 con avisos de «trailing whitespace» **solo** en archivos con fin de línea CRLF (`benchmark.md`, `creative-direction.md`, `motion-design.md`, `cinematic-flagship.md`, `premium-commercial.md`; `git ls-files --eol` → `i/crlf w/crlf`): es el CR del estilo preexistente del archivo, que Git marca en líneas añadidas |
| `git -c core.whitespace=cr-at-eol diff --check` | exit 0 (sin espacios sobrantes reales) |

**No ejecutado:** `npm run v10:adversarial`, `autotest.mjs`, `sync-skills.mjs --check` por separado (`check-contract` ya informa «skills sincronizadas»; `SKILL.md` no se modificó), `impeccable detect` (no hay UI cambiada; el propio lanzador pide ejecutarlo una vez sobre UI terminada), capturas, Lighthouse/Playwright/axe.

## 3. Matriz auditada de debilidades (antes del cambio) → remediación
Ubicaciones referidas al estado previo (rama en `ee4070c`). «Consecuencia» es inferencia del texto leído, no un defecto observado en un cliente.

| # | Debilidad | Dónde | Consecuencia | Remediación (ubicación nueva) |
|---|---|---|---|---|
| 1 | Distinción de territorios = «≥ 3 de 5 ejes» | `creative-direction.md §B` | Dos territorios pueden diferir en retícula/paleta/densidad pero contar la misma historia | `art-direction §1d` (5 pruebas) + párrafo «Umbral operativo» en `creative-direction §B` |
| 2 | Playbook pide 3 territorios, contrato/módulo piden mínimo 2 | `premium-commercial.md` «Decisiones por defecto» | Instrucción contradictoria; el agente elige la lectura cómoda | Corregido a mínimo 2 + prueba de distinción; keyframes unificados en 6 por territorio (ver §5b) |
| 3 | Dirección de arte posterior a componentes: los styleframes son capturas del prototipo ya construido | `creative-direction.md §H`, `art-direction.md §1` | Se decide el look al construir componentes; la poda llega tarde | `art-direction §1b` (orden duro), `§1c` (6 keyframes/territorio 1440+390 + tira de transición), `creative-direction §H2` |
| 4 | Jerarquía responsive solo como «retícula en 1440 y 390» | `creative-direction.md §C`; `critique §3` pregunta 5 | El móvil puede ser el escritorio apilado y pasar | `art-direction §1e`; preguntas 23–27 en `critique §3` |
| 5 | «Firma funcional» sin especificación ni prueba | `creative-direction.md §B` | Un efecto decorativo puede pasar por firma | `art-direction §1f` (entrada→transformación→salida, 3 estados, prueba de retirada, medición) |
| 6 | Perfil cinematic orientado a Blender→glTF→Three; evidencia propia dice que Three no se justifica para servicios locales | `cinematic-web.md §3–4`, `motion-recipes.md` tabla de evidencia | Empuja a coste/JS alto; sin ruta intermedia ni dependencia de Higgsfield | `cinematic-web §9` (escalera CSS/SVG → plano propio → render propio → glTF medido) + sección en `cinematic-flagship.md` |
| 7 | Solo autocrítica; la pasada de IA independiente se menciona sin procedimiento | `critique.md` encabezado; `review-protocol §1` | Sesgo de autoevaluación | `critique §3b` (contexto limpio, solo paquete anónimo + rúbrica, `review/ai-critic.json`, no cuenta) |
| 8 | Movimiento no derivado de keyframes; sin coreografía móvil ni gesto firma | `motion-design.md §7` | Storyboard descriptivo, animación añadida al final | `motion-design §7b` |
| 9 | Benchmark definido, **no ejecutado**; sin condiciones explícitas para usar «élite» | `benchmark.md`, `benchmark/PROTOCOL.md` | Riesgo de redacción inflada | `benchmark.md` «Mérito élite» (5 condiciones, escalera de redacción, estado `PENDIENTE`) |
| 10 | Salida de especialistas sin regla de trazabilidad a cambios | `skill-orchestration.md` | Recomendaciones citadas, no aplicadas; el catálogo puede devolver estilos inadecuados | `skill-orchestration` «De recomendación … a corrección»; `art-direction §3b` (9 reglas) |
| 11 | La captura canónica no incluye 1024 px | `critique.md §1` (capturas 390/768/1440; `capture.mjs` está fuera del alcance) | Rango intermedio sin evidencia | **Sin cambio de script.** Declarado en `art-direction §3b.3`: revisar a mano o con captura adicional |
| 12 | El verificador solo exige encabezados de `concepts.md`/`motion.md` | `contract.json` (líneas 49, 57) | Las secciones nuevas (Keyframes, Prueba de distinción, Jerarquía responsive, Experiencia firma) **no las comprueba la máquina** | **Sin cambio de contrato** (prohibido). Se declaran como exigidas por `critique` e `independent-review` |

## 4. Qué cambió en las fuentes (archivos modificados)
`v10/references/art-direction.md` (§1b–1f, §3b) · `creative-direction.md` (§B umbral, §C, §H2) · `motion-design.md` (§7b) · `cinematic-web.md` (§9) · `critique.md` (preguntas 23–27, §3b) · `benchmark.md` (mérito élite) · `skill-orchestration.md` (regla de uso y nota de entorno) · `v10/playbooks/signature-studio.md` · `cinematic-flagship.md` · `premium-commercial.md` · este informe. `git diff --stat` previo al informe: 10 archivos, +90/−2.

## 5. Lo que sigue sin probar (límites)
* **Ningún cambio se ha ejercido en un proyecto.** No se corrió `new-client`/`init-run` ni se produjeron keyframes, territorios o capturas con estas reglas; no se sabe si son aplicables sin fricción ni si mejoran el resultado.
* **Las reglas nuevas no las impone la máquina** (ver fila 12): dependen de la disciplina del orquestador y de revisores humanos.
* **Benchmark ciego humano: PENDIENTE.** Faltan ≥ 3 revisores independientes con clave `reviewer`, observación del atlas, presupuesto para B1–B3 y persona de aleatorización (`PROTOCOL.md`). No hay ninguna puntuación ni posición.
* **Revisión humana externa de la calidad artística: no realizada.** Los cambios son de proceso; no demuestran mejor diseño.
* Salidas de `search.py` se tomaron como insumo; su relevancia para un sector concreto (p. ej. *Brutalism*, Inter/Playfair) es dudosa y se documentó como tal. El lanzador de Impeccable no produjo hallazgos de diseño (no había UI).
* Impeccable 4.9.0 disponible; no se actualizó (alteraría la skill en uso; solo a petición expresa).
* Dentro de la sesión, las referencias editadas y este informe no estaban confirmados (sin commit). **Integración posterior:** las referencias y los playbooks se confirmaron en `fbda659` y están en `main`; esa integración no añade pruebas de eficacia: sigue sin probarse en un proyecto, sin benchmark humano y sin evaluación externa.

## 5b. Auditoría correctiva final (misma sesión, misma rama; en la sesión, sin commit)
**Estado de este apartado:** describe lo ocurrido **durante la sesión local**, cuando los cambios estaban solo en el árbol de trabajo de `audit/agent-skill-elite-20261114`. La integración posterior (commit `fbda659`, *fast-forward* a `main`) ocurrió fuera de la sesión; ver la nota de la cabecera.

1. **Contradicción corregida.** `art-direction §1c` exigía 6 keyframes por territorio (3 escenas × 2 anchos) y `premium-commercial.md` permitía 4. Ahora el playbook exige **6 por territorio**, con los dos anchos por escena; lo que se ajusta es el **esfuerzo** (HTML estático de baja fidelidad, sin pulir ni animar), no el número ni los gates. Coinciden `art-direction §1c` (6), `creative-direction §H2` (6), `signature-studio.md` (6) y `premium-commercial.md` (6). La tabla §3 fila 2 de este informe quedó así: corrección de «3 territorios» → mínimo 2 **y** keyframes unificados en 6.
2. **Coherencia cruzada de los 10 archivos editados** (revisión por búsqueda de texto y lectura de encabezados, no por un script nuevo): todas las referencias internas resuelven a encabezados existentes (`art-direction §1b–1f, §2, §3b`; `creative-direction §B, §G, §H2`; `critique §3b`; `motion-design §7b`; `cinematic-web §9`; `review-protocol §2`; `higgsfield-opt-in.md`). Mínimo de territorios: 2 en `creative-direction §B`, en `contract.json` (encabezados Territorio A/B) y en los tres playbooks; no queda «3 territorios» en referencias ni playbooks. Higgsfield aparece solo como OFF. Ningún documento afirma nivel élite; `benchmark.md` lo define como `PENDIENTE`. Observación sin cambio: `v10/docs/AUDIT-V8-V10.md` (histórico) llama «Keyframes desktop/móvil» a las capturas del prototipo; es otro artefacto (styleframes) distinto de los keyframes de exploración y no se editó.
3. **Fin de línea (sin normalización masiva).** `git ls-files --eol` muestra que `benchmark.md`, `creative-direction.md`, `motion-design.md`, `cinematic-flagship.md` y `premium-commercial.md` son `i/crlf w/crlf` **ya en el índice** (preexistentes); los otros cinco editados y este informe están en LF. Resultados:
   * `git diff --check` (normal): **falla** (exit 2), con «trailing whitespace» solo sobre líneas añadidas en esos cinco archivos CRLF: Git trata el CR como espacio sobrante.
   * `git -c core.whitespace=cr-at-eol diff --check`: **pasa** (exit 0): sin espacios sobrantes reales.
   Motivo: las ediciones respetaron el CRLF de cada archivo para no mezclar finales de línea. Convertirlos habría producido un diff de archivo completo y es una decisión de gobernanza fuera del alcance.
4. Validación final de esta corrección: ver los resultados reportados al cierre de la sesión (`npm run v10:check`, `git -c core.whitespace=cr-at-eol diff --check`, `git diff --check` normal, `git ls-files --eol`).

## 6. Siguiente acción recomendada
Piloto en un cliente nuevo de prueba (`new-client.mjs`) aplicando §1b–1f y registrando horas, retrabajo y hallazgos de `critique`; después ejecutar el benchmark ciego con revisores humanos. Si se quieren las secciones nuevas como requisito de máquina, es decisión humana de gobernanza (`contract.json`), fuera del alcance de esta ejecución.
