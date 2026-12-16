# Módulo `seo-technical` — SEO técnico y control de afirmaciones

**Cuándo se carga:** cualquier cambio de rutas, metadatos, contenido indexable, datos estructurados, navegación o rendimiento; gate `implementation` en `new-build` y `revision`.
**Regla madre:** implementar ≠ indexar ≠ posicionar. V10 verifica *implementación*; la indexación y el posicionamiento se observan en Search Console con datos reales y **no se prometen**.

## 1. Rastreabilidad (¿puede Google llegar?)
* `robots.txt` bloquea *rastreo*, no *indexación*; para excluir una página usar `noindex` (meta o cabecera) y **no** bloquearla en robots (si no, no se ve el `noindex`).
* Enlaces internos con `<a href>` rastreables (no solo `onClick`); rutas sin parámetros innecesarios; sin cadenas de redirección.
* `sitemap.xml` solo con URL canónicas, indexables y con `200`; es una pista, no una garantía.
* Verificación: respuesta HTTP real de cada ruta (Playwright `[browser]` exige 200/404 correctos) y presencia en `sitemap.xml` (`links` check).

## 2. Indexabilidad
* Una URL canónica por contenido: `<link rel="canonical">` absoluto, autorreferente, coherente con sitemap y enlaces. Evitar canonicals contradictorios.
* Contenido esencial renderizado en HTML servido (no solo tras JS del cliente); evitar contenido duplicado entre variantes (con/sin barra, `www`, `http`).
* `hreflang` solo si hay versiones reales de idioma/región.

## 3. Arquitectura semántica y accesibilidad del contenido
Un `h1` por página, jerarquía de encabezados sin saltos, `<main>`, `<nav>`, textos de enlace descriptivos, `alt` con función (vacío si es decorativo), `lang` correcto (`es-MX`). La misma estructura sirve a lectores de pantalla y a rastreadores. (Probado por `[browser]` y axe.)

## 4. Metadatos
`<title>` único y descriptivo (no relleno de palabras clave), `meta description` útil (no determina ranking; mejora el fragmento), Open Graph/Twitter para compartir, favicon. Sin metadatos inventados (ni valoraciones, ni precios que no existan).

## 5. Datos estructurados (JSON-LD)
* Solo marcar lo que está **visible y es verdadero** en la página; el marcado debe coincidir con el contenido. Para negocio local: `LocalBusiness`/subtipo con nombre, dirección, teléfono y horarios reales; `Organization` con datos reales.
* **Prohibido**: `AggregateRating`/`Review` sin reseñas reales y visibles; `Offer` con precios no publicados.
* Estado de rich results (verificar siempre en la documentación vigente): los resultados enriquecidos de **HowTo** se retiraron (2023) y los de **FAQ** se restringieron en 2023 y, según el aviso de Google, dejaron de mostrarse en 2026. `FAQPage` sigue siendo válido como marcado, pero **no se promete ningún rich result**.
* Validar con la herramienta oficial de resultados enriquecidos y el validador de schema.org; el JSON se valida además con parseo estricto en `links`/build.

## 6. SEO local
Perfil de Negocio de Google verificado y coherente con el sitio (nombre, dirección, teléfono, categorías, horarios); consistencia de datos de contacto en el sitio y en perfiles; páginas de servicio con contenido útil y propio (no páginas de ciudad duplicadas con cambio de nombre). Reseñas: pedirlas a clientes reales; no comprarlas ni redactarlas.

## 7. Rendimiento como factor de experiencia
Core Web Vitals (percentil 75, campo): **LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1** (web.dev). Lighthouse es laboratorio (proxy); el campo viene de CrUX/Search Console tras ≥ 28 días de muestras. Si no hay muestras, el valor es **N/D**, no PASS.

## 8. AEO/GEO y visibilidad en IA — control de afirmaciones
* Postura oficial de Google (documentación "AI features and your website" y la guía de optimización para funciones de IA): **no hay requisitos adicionales ni marcado especial** para aparecer en AI Overviews/AI Mode; aplican los fundamentos de SEO y que la página sea indexable y elegible con fragmento. No hacen falta `llms.txt`, "fragmentación" del contenido ni esquema especial *para las funciones de IA de Google*.
* Prohibido prometer: "apareceremos en ChatGPT/AI Overviews", "posición #1", "tráfico X". Se puede decir qué se implementó y qué se medirá.
* Menciones de marca fabricadas ("inauthentic mentions") son riesgo; no se compran ni se simulan.
* Para otros asistentes de IA no hay estándar equivalente verificado: tratarlo como **hipótesis** (D) y medirlo (referrers, preguntas de clientes), nunca como hecho.

## 9. Verificación de URLs y propiedades (checklist de entrega)
Propiedad verificada en Search Console (acción del titular); `sitemap.xml` enviado; inspección de URL de las rutas clave; 200/301/404 correctos; canonical y `noindex` según diseño; datos estructurados sin errores; `robots.txt` publicado. Documentar en `qa`/`impact` lo verificado **por herramienta oficial** vs. lo pendiente.

## Qué verifica la máquina y qué no
Máquina: rutas y enlaces internos, 200/404, `lang`, un `h1`, anclas, sitemap/robots generados por Next. Humano/externo: indexación, posicionamiento, validez de rich results, perfil de negocio, reseñas.
