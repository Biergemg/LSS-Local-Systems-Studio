# Decisión fundamentada: licencias LGPL de `@img/sharp-*` (libvips)

**Estado: PROPUESTA TÉCNICA — pendiente de revisión del titular.** El check `licenses` sigue fallando a propósito hasta que un humano
registre `reviewedBy`/`reviewedAt` en `v10/qa/license-exceptions.json`. Esto **no es asesoría legal** (no soy abogado); es un análisis de
ingeniería con fuentes y límites declarados.

## 1. Hechos verificados en este repositorio (evidencia de ejecución, grado A para el repo)

| Hecho | Cómo se verificó |
|---|---|
| `sharp@0.34.5` **no es dependencia directa**: llega solo como dependencia opcional de `next@16.2.4`. | `npm ls sharp --all` → `lss-web → next@16.2.4 → sharp@0.34.5`. `package.json` solo declara `next`, `react`, `react-dom` en producción. |
| El código del sitio **no usa** `next/image`, `next/og` ni `ImageResponse`. | Búsqueda en `app/`, `components/`, `lib/`, `data/`: 0 coincidencias. El resumen de Lighthouse muestra `imageKB = 0`. |
| El `package-lock.json` lista 27 paquetes `@img/*`/`sharp`, **todos `optional`** y con restricción de plataforma (`os`). 14 declaran LGPL-3.0-or-later (solos o combinados): `@img/sharp-libvips-{darwin,linux,linuxmusl}-*` (10) y `@img/sharp-win32-{arm64,ia32,x64}` y `@img/sharp-wasm32` (4, `Apache-2.0 AND LGPL-3.0-or-later [AND MIT]`). | Lectura del lockfile (`license`, `optional`, `os`). |
| En esta máquina solo está instalado `@img/sharp-win32-x64` (más `@img/colour`); en un despliegue Linux se instalaría únicamente el par de la plataforma (`linux-x64` + `sharp-libvips-linux-x64`). | Listado de `node_modules/@img`. |

**Consecuencia:** el check de licencias cuenta como “producción” todos los paquetes opcionales de todas las plataformas, aunque en un
despliegue real se instale uno solo. Es conservador a propósito (la plataforma de despliegue no es conocida por el verificador).

## 2. Qué exige realmente la LGPL (fuente: texto SPDX de LGPL-3.0-or-later, grado A; consultado en esta sesión)

* Las obligaciones de la sección 4 (“Combined Works”) se activan al **transmitir (convey)** un *Combined Work*: aviso destacado de que se usa la
  biblioteca, copia de la GPL y de la LGPL, y — según el caso — entregar la fuente mínima correspondiente **o** usar un mecanismo de biblioteca
  compartida adecuado (la persona usuaria puede sustituir la biblioteca por una versión modificada compatible).
* La LGPL **no prohíbe el uso comercial** ni obliga a liberar el código propio de la aplicación (“Application”) si no se combina de forma que
  la convierta en obra derivada de la biblioteca; permite transmitir el Combined Work “bajo términos de su elección” siempre que no se restrinja
  la modificación de la biblioteca ni su ingeniería inversa para depurar tales modificaciones.
* La sección 2 solo afecta si **se modifica** la biblioteca y se transmite la versión modificada.
* *Límite de conocimiento declarado:* la definición de “convey” (GPLv3 §0: la mera interacción de usuarios a través de una red, sin
  transferir una copia, no es transmitir) la recuerdo del texto de GPLv3, que la LGPLv3 incorpora por referencia; **no pude re-verificarla en
  esta sesión** (gnu.org bloquea la lectura automatizada por robots.txt). Debe confirmarla quien revise.
* `sharp` y sus binarios `@img/*` se distribuyen en paquetes npm separados; la propia documentación de `sharp-libvips` indica que las bibliotecas
  compartidas del tarball se publican bajo licencias “compatibles con Apache 2.0” y remite a `THIRD-PARTY-NOTICES.md` del repositorio para el detalle.

## 3. Aplicación a este proyecto (inferencia, no hecho)

| Escenario | ¿Se transmite una copia de libvips a terceros? | Obligaciones LGPL probables |
|---|---|---|
| Sitio servido desde un hosting (p. ej. Vercel): los visitantes reciben HTML/CSS/JS, **no** binarios de libvips; el optimizador de imágenes de Next (que usa sharp) ni siquiera se ejecuta porque no hay `next/image`. | No (hipótesis: el proveedor de hosting actúa como infraestructura propia del titular, no como tercero receptor) | Ninguna obligación de transmisión activa; conservar avisos de licencia incluidos en los paquetes. |
| Se entrega el código fuente + `node_modules`/imagen de contenedor a un cliente o tercero. | Sí | Aviso, copia de LGPL/GPL, y permitir sustituir la biblioteca (ya cumplido por usar paquetes npm reemplazables, enlazado dinámico, sin modificar libvips). |
| Se modifica libvips o se vendoriza un binario propio. | Sí | Aplican §2/§4 completas; **fuera de alcance** de esta decisión. |

## 4. Decisión propuesta

1. **Aceptar** como excepción revisada, con condiciones, los 14 paquetes LGPL listados (opcionales, binarios sin modificar, enlazado dinámico por
   paquete npm reemplazable). Propuesta en `v10/qa/license-exceptions.proposed.json` (NO leída por el verificador hasta que el titular la
   mueva a `license-exceptions.json` y complete `reviewedBy`/`reviewedAt`).
2. **Condiciones de vigencia** (si cualquiera cambia, la excepción deja de ser válida y hay que revisarla): (a) no se modifica libvips ni se
   vendoriza; (b) no se entrega `node_modules` ni imágenes de contenedor a terceros sin incluir los avisos y la LGPL/GPL; (c) cambios de versión
   mayor de `sharp`/`@img/*` se revisan de nuevo; (d) si se empieza a usar `next/image`, se reconfirma el escenario.
3. **Endurecimiento opcional** (decisión del titular, no aplicado): `images: { unoptimized: true }` en `next.config.ts` garantizaría que `sharp`
   nunca se cargue en ejecución mientras no se necesite el optimizador.
4. Si el titular prefiere eliminar el riesgo por completo, la alternativa técnica es no instalar los opcionales (`npm ci --omit=optional` en el
   despliegue), con la verificación correspondiente de que el build y el optimizador no los requieren.

## 5. Qué NO hace este documento

No sustituye una revisión legal; no aprueba la excepción; no cambia el resultado del check. El resultado de `licenses` en el QA real es
**FAIL por falta de aprobación humana**, no por una incompatibilidad demostrada.

## Fuentes

* SPDX — texto LGPL-3.0-or-later (secciones 0, 2, 4): https://spdx.org/licenses/LGPL-3.0-or-later.html (grado A).
* Repositorio `lovell/sharp-libvips` (README: licencias del script y de las bibliotecas): https://github.com/lovell/sharp-libvips (grado A, oficial).
* Documentación de instalación de sharp (binarios precompilados, libvips global opcional): https://sharp.pixelplumbing.com/install (grado A; no trata licencias).
