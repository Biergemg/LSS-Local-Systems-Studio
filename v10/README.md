# LSS WEB V10 — núcleo de producción

**Estado inicial: INSTALADO / NO CERTIFICADO.** La instalación del protocolo no demuestra calidad artística, rendimiento, SEO, accesibilidad ni superioridad frente a otros sistemas.

Una skill, dos interfaces de descubrimiento (Claude Code y Codex), un contrato de proyecto, módulos de lectura selectiva y verificadores ejecutables. La skill tiene el mismo contenido en ambas carpetas; las diferencias son errores.

## Uso
- Iniciar una nueva sesión en este repositorio; el agente lee `AGENTS.md` o `CLAUDE.md`.
- Invocar expresamente `lss-web-v10` si el cliente no la selecciona automáticamente.
- Seleccionar nivel: Premium Comercial, Signature Studio o Cinematic Flagship según presupuesto, necesidad de diseño y riesgos.
- Modos de trabajo: research (sin edición), new-build, revision, hotfix.
- Crear un expediente en `v10/runs/<id>/` desde `v10/templates/run-manifest.example.json` y emitir artefactos reales para cada gate aplicable.
- Gate fallido = no avanzar. Opiniones estéticas y pruebas de usuarios requieren humanos.
- Comprobar infraestructura: `npm run v10:check` y `npm run v10:test`.
- Para un proyecto nuevo: desde este repositorio ejecutar `node v10/scripts/bootstrap-project.mjs <ruta-proyecto>` (simulación) y solo tras autorización `node v10/scripts/bootstrap-project.mjs <ruta-proyecto> --apply` (copia archivos sin instalar paquetes).
- Una entrega exige `node v10/scripts/check-release.mjs v10/runs/<id>/manifest.json` y autorización del titular. No publicar automáticamente.

## Organización
- `contract.json`: fases, modos y permisos de aprobación.
- `references/`: métodos creativos, comerciales, motion, ingeniería, investigación y QA.
- `playbooks/`: stacks graduados por complejidad.
- `scripts/`: verificador del contrato, verificador de release y pruebas negativas.
- `templates/`: manifest y hoja de evaluación; son plantillas, nunca evidencia ejecutada.
- `runs/`: expedientes reales de cada proyecto (se crean bajo demanda, no se inventan).

## Criterios que no son intercambiables
La validación automática verifica propiedades observables; la aprobación humana juzga estética y negocio; el rendimiento de laboratorio no equivale a CWV de campo. Ninguna valoración IA constituye auditoría humana independiente.

## Alcance
La migración del sistema operativo no despliega ni cambia el sitio público. CI remoto puede necesitar integración adicional y aprobación del titular. Los scripts de release solo bloquean procesos que los ejecuten: no pueden imponer políticas a servicios externos sin configurar una regla CI obligatoria.
