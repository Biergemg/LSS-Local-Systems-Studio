# Playbook: Premium Comercial

**Para qué:** sitio comercial/editorial de cliente local o pyme con presupuesto acotado; objetivo = claridad, contacto y velocidad. **Rentable por diseño**: lo que no sirve a ese objetivo no entra.

## Módulos a cargar (exactamente estos)
`research` (ligero) · `creative-direction` (§A–E, §G) · `frontend-engineering` · `seo-technical` · `conversion`. **No** cargar `motion-design` salvo microinteracciones de estado, **ni** `cinematic-web`.

## Gates efectivos
`new-build`: intake → research → concepts → styleframes → (motion no aplica salvo cambios) → assets → impact-analysis → implementation → technical-qa → independent-review (1 revisor humano) → owner-acceptance → publication-authorization. En `revision`/`hotfix` aplican los de `contract.json › modes` (y escalan por riesgo).
Perfil: `humanReviewers: 1`, revisión no ciega obligatoria; la ciega es opcional.

## Decisiones por defecto
* Stack: continuidad Next.js estático (o Astro si el repositorio es nuevo y casi estático); CSS nativo/Tailwind; JS de cliente mínimo.
* Imágenes: auténticas del negocio; formatos modernos; dimensiones explícitas.
* Un único CTA principal (WhatsApp/teléfono) visible sin desplazarse en 390 px; formulario solo si aporta.
* 3 territorios en `concepts` aunque la identidad sea pequeña; styleframes de hero 1440/390 y CTA.

## Presupuesto
Registrar horas reales, licencias y mantenimiento; no inventar cifras. Si la identidad existe y solo se ajusta, usar `revision` y documentarlo en `impact.md`.

## Entregables mínimos
Código verificado por el QA canónico (lint, tipos, build, enlaces, licencias, navegador, axe, Lighthouse), `assets.json` con licencias, `impact.md`, revisión humana firmada, aceptación y autorización firmadas.
