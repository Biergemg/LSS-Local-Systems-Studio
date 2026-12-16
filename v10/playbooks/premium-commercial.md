# Playbook: Premium Comercial

**Para qué:** sitio comercial/editorial de cliente local o pyme con presupuesto acotado; objetivo = claridad, contacto y velocidad. **Rentable por diseño**: lo que no sirve a ese objetivo no entra.

## Módulos a cargar (exactamente estos)
`research` (ligero) · `copywriting` · `conversion` · `creative-direction` (§A–E, §G) · `frontend-engineering` · `seo-technical`. **No** cargar `motion-design` salvo microinteracciones de estado, **ni** `cinematic-web`.

## Gates efectivos
`new-build`: intake → research → **copy → cro** → concepts → styleframes → (motion: solo microinteracciones) → assets → impact-analysis → implementation → critique → technical-qa → independent-review (1 revisor humano) → owner-acceptance → publication-authorization. Hasta `technical-qa` (prototipo privado funcional) **no hay firmas**; las firmas condicionan la publicación. En `revision`/`hotfix` aplican los de `contract.json › modes` (y escalan por riesgo).
Perfil: `humanReviewers: 1`, revisión no ciega obligatoria; la ciega es opcional.

## Decisiones por defecto
* Stack: continuidad Next.js estático (o Astro si el repositorio es nuevo y casi estático); CSS nativo/Tailwind; JS de cliente mínimo.
* Imágenes: auténticas del negocio; formatos modernos; dimensiones explícitas.
* Un único CTA principal (WhatsApp/teléfono) visible sin desplazarse en 390 px; formulario solo si aporta.
* **Mínimo 2 territorios** genuinamente distintos en `concepts` (tercero opcional; antes decía 3, en contradicción con `creative-direction §B`), con la prueba de distinción de `art-direction §1d` aunque la identidad sea pequeña; **6 keyframes por territorio** (3 escenas × 1440 y 390, igual que `art-direction §1c`; se ajusta el esfuerzo —HTML estático de baja fidelidad, sin pulir ni animar; los dos anchos de cada escena se exigen—, nunca el número ni los gates) y styleframes de hero 1440/390 y CTA. La jerarquía móvil es propia (`art-direction §1e`).

## Presupuesto
Registrar horas reales, licencias y mantenimiento; no inventar cifras. Si la identidad existe y solo se ajusta, usar `revision` y documentarlo en `impact.md`.

## Entregables mínimos
Código verificado por el QA canónico (lint, tipos, build, enlaces, licencias, navegador, axe, Lighthouse), `assets.json` con licencias, `impact.md`, revisión humana firmada, aceptación y autorización firmadas.
