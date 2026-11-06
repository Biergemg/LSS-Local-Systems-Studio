# Ingeniería web
- Elegir Astro para contenido poco interactivo y React/Next.js cuando hay razones de aplicación, integración o continuidad. Confirmar versiones y documentación local.
- Responsive real: 320, 390, 768, 1440; aumentar o ajustar por producto, zoom 200 %, teclado, pantalla táctil.
- Accesibilidad: WCAG 2.2 AA aplicable, semántica, foco no oculto, navegación sin ratón, contraste, lector de pantalla, `prefers-reduced-motion`.
- QA: build, lint, typecheck, tests de interacción, Playwright, axe y pruebas manuales. Nunca convertir axe=0 en AA certificado.
- Rendimiento: instrumentar LCP, INP, CLS; distinguir laboratorio Lighthouse y campo p75/28d; marcar N/D si faltan muestras.
- SEO: robots, canonical, sitemap, semántica, metadatos, JSON-LD factual, URLs verificables; no prometer visibilidad ni rich results.
- Seguridad: secretos fuera del repo, dependencia y licencia auditadas, consentimiento para tracking y release autorizado.
- Para cada cambio: archivo, aserción, resultado y evidencia contextualizada por commit.
