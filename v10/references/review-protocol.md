# Módulo `review-protocol` — revisión estética independiente y ciega

**Cuándo se carga:** gate `independent-review` (perfiles según `contract.json › profiles`: Premium 1 revisor; Signature y Cinematic ≥ 3, ciega). Rúbrica fija en el commit: `v10/rubric/rubric.json` (12 criterios, escala 1–5 con anclas 1/3/5).

## 1. Principio
Lighthouse y axe no miden excelencia estética. La estética se evalúa **por humanos independientes**, con paquete anónimo y rúbrica predeclarada. El constructor **no** se certifica a sí mismo; una IA puede aportar una crítica, que se reporta **aparte** (`review/ai-critic.json`) y **no cuenta** para el umbral ni para el acuerdo.

## 2. Paquete anónimo (lo prepara el constructor)
Sin código, sin prompts, sin autojustificación, sin nombres de herramientas ni de sistema generador. Incluye: capturas reales desktop 1440, tablet 768, móvil 390 y 320; grabación de interacción (menú, CTA, scroll) y de movimiento reducido; prueba de teclado; referencias fijas (atlas) **sin etiquetar cuál es la pieza evaluada** cuando el protocolo de benchmark lo requiera. Se registra `packageDigest` (SHA-256 del paquete).

## 3. Revisores
* **Humanos distintos del constructor** y entre sí. Su identidad criptográfica es una clave en `allowed_signers` con rol `reviewer` (las etiquetas de archivo no cuentan: dos archivos firmados con la misma clave = un revisor).
* Declaran **conflicto de interés**: ¿conocían el sistema generador? ¿reconocen referencias? (`conflictOfInterest`).
* Trabajan **solos y sin ver** las puntuaciones de otros hasta firmar.
* Perfil ciego: `blindProtocol: true` en cada declaración.

## 4. Declaración firmada (`review/reviewer-*.json`)
`statement`: `schema "lss-web-v10/review/1"`, `runId`, `rubricDigest` (SHA-256 de la rúbrica del commit), `materialDigest` (el código revisado), `scores{criterio:1–5}`, `rationale{criterio:texto ≥ 60 caracteres}`, `conflictOfInterest`, `conclusion` (`APPROVED|REJECTED`), `blindProtocol`, `issuedAt`. `signature`: `ssh-keygen -Y sign -n lss-web-v10` sobre el JSON canónico.

## 5. Agregación (la hace el verificador, no el agente)
* Cuenta solo declaraciones con firma válida, rúbrica y código vigentes, sin duplicar revisor.
* Mediana por criterio ≥ umbral (3); ninguna puntuación ≤ 1 (defecto crítico); ningún `REJECTED`.
* **Acuerdo entre revisores:** alfa de Krippendorff (intervalo) ≥ 0,667 (convención: ≥ 0,80 fiable, 0,667–0,80 tentativo). Con pocos revisores y rango estrecho el alfa es inestable: se reporta junto con *n*; un alfa bajo **bloquea** y exige discutir criterios o añadir revisores, no "promediar".
* Sin anclas de confianza humanas configuradas, el estado máximo es `EVIDENCE_READY` + `AUTHENTICITY_NOT_CERTIFIED`.

## 6. Sesgos que el protocolo combate (nombrados)
Halo (una pieza brillante contamina el resto) · anclaje (primera referencia) · familiaridad (lo visto muchas veces) · confirmación (querer que el sistema funcione) · autoridad (deferir al revisor senior) · conformidad (ajustarse al grupo; por eso se puntúa a solas) · autoevaluación (el constructor puntúa su obra) · Goodhart (optimizar la rúbrica en vez de la calidad: la rúbrica se congela antes de construir).

## 7. Reglas de integridad
Riesgos críticos bloquean. Las discrepancias entre reportes se resuelven con el artefacto fuente, no escogiendo la medición más favorable. Si el revisor humano no pudo observar un dispositivo o interacción, lo declara; no puntúa lo no observado.

## Qué verifica la máquina y qué no
Máquina: firmas, roles, unicidad, rúbrica/código vigentes, rango de puntuaciones, longitud de justificación, acuerdo, ciego declarado. **Humano:** toda la valoración estética.
