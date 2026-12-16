# Licencias LGPL de `@img/sharp-*` (libvips) — situación real

**Estado: ANÁLISIS DE INGENIERÍA, no asesoría legal. No se solicita ninguna excepción genérica. No se creó `license-exceptions.json` ni
`deploy-targets.json`: confirmar la plataforma de despliegue y revisar la licencia son decisiones del titular.**
El check `licenses` sigue en **FAIL** hasta que el titular las tome (es falta de revisión humana, no una incompatibilidad demostrada).
Versión 2 (2026-11-07): sustituye al borrador anterior de 14 paquetes. Datos crudos: `v10/evidence/lockfile-optional-inventory.json`.

Etiquetas: **H** hecho verificado en este repositorio · **I** inferencia · **Hip** hipótesis · **L** límite de conocimiento.

## 1. Hechos del lockfile (H; `package-lock.json` v3, `next@16.2.4`)

| Concepto | Valor |
|---|---|
| Paquetes de producción (no `dev`) | 52 (16 no opcionales, 36 **opcionales**) |
| `@img/*` | 25 (14 con `LGPL-3.0-or-later`, 11 `Apache-2.0`/`MIT`) |
| `@next/swc-*` | 8, **todos opcionales**, MIT |
| `sharp@0.34.5` | `Apache-2.0`; **no es dependencia directa**: llega como dependencia opcional de `next` |
| Campo `libc` en el lockfile | **ausente** (`null`); glibc/musl solo se distinguen por el nombre (`…linuxmusl-…`, `…-gnu`, `…-musl`) |
| Instalado en esta máquina | `@img/sharp-win32-x64` y `@img/colour` (más `@next/swc-win32-x64-msvc`) |
| `next/image`, `next/og`, `ImageResponse` en `app/`, `components/`, `lib/`, `data/` | 0 coincidencias; Lighthouse: `imageKB = 0` |

## 2. Exposición real por plataforma de despliegue (H, derivado del lockfile)

Cada plataforma instala **exactamente un** paquete LGPL; las otras 13 entradas LGPL del lockfile no se instalan en ella.

| Objetivo (npm: os / cpu / libc) | Paquete LGPL que se instalaría | Licencia declarada |
|---|---|---|
| linux / x64 / glibc | `@img/sharp-libvips-linux-x64` (+ `@img/sharp-linux-x64`, Apache-2.0) | LGPL-3.0-or-later |
| linux / x64 / musl | `@img/sharp-libvips-linuxmusl-x64` | LGPL-3.0-or-later |
| linux / arm64 / glibc · musl | `@img/sharp-libvips-linux-arm64` · `…linuxmusl-arm64` | LGPL-3.0-or-later |
| darwin / arm64 · x64 | `@img/sharp-libvips-darwin-arm64` · `…-darwin-x64` | LGPL-3.0-or-later |
| win32 / x64 (esta máquina) | `@img/sharp-win32-x64` | Apache-2.0 AND LGPL-3.0-or-later |
| win32 / arm64 · ia32 | `@img/sharp-win32-arm64` · `@img/sharp-win32-ia32` | Apache-2.0 AND LGPL-3.0-or-later |
| wasm32 | `@img/sharp-wasm32` | Apache-2.0 AND LGPL-3.0-or-later AND MIT |
| linux arm · ppc64 · riscv64 · s390x | `@img/sharp-libvips-linux-<cpu>` | LGPL-3.0-or-later |

**Consecuencia:** pedir una excepción para «los 14 paquetes» sería **injustificado**: para un único objetivo basta una excepción de **un** paquete.
El borrador anterior (`license-exceptions.proposed.json`, 14 paquetes) se **retira** en esta versión.

## 3. Corrección de falso positivo implementada (CORREGIDO, local; pruebas T38 y T39)

`v10/qa/scripts/check-licenses.mjs` admite un alcance por plataforma **solo si el titular lo confirma**:
`v10/qa/deploy-targets.json` con `{confirmedBy, confirmedAt, targets:[{os,cpu,libc?}]}`.

* Sin archivo, JSON inválido, `confirmedBy` vacío o sin `confirmedAt`/`targets` ⇒ se evalúan **todas** las plataformas (comportamiento anterior) y se avisa.
* Con objetivos válidos, los paquetes **opcionales** que no aplican a ningún objetivo salen del alcance; los no opcionales y los opcionales sin
  restricción de plataforma siempre cuentan; sin `libc` declarada se cuentan glibc y musl (conservador).
* Una licencia no permitida **dentro** del alcance sigue exigiendo una excepción con `reviewedBy`, `reviewedAt` y `rationale`. El alcance nunca aprueba.
* *Límite:* ni `deploy-targets.json` ni `license-exceptions.json` están firmados criptográficamente; un actor con control del repositorio podría
  fabricarlos. La frontera de confianza es la revisión humana del commit y los pins firmados (cambiar `check-licenses.mjs` queda como deriva de pins
  hasta que el titular los firme).

## 4. Retractación de una recomendación previa

El borrador anterior sugería `npm ci --omit=optional`. **Es insegura**: los 8 `@next/swc-*` (compilador nativo de Next) también son opcionales (H, lockfile).
Omitir todos los opcionales puede impedir el build; no se probó, por lo que queda como **Hip de riesgo alto: no recomendada**.

## 5. Qué exige la LGPL (texto primario) y cómo se aplica aquí

* Las obligaciones de la sección 4 de LGPL-3.0 (*Combined Works*) se activan al **transmitir (convey)** una obra combinada. GPL-3.0 §0 (que LGPL-3.0
  incorpora por referencia), verificado en esta sesión en una copia textual de la licencia: *«To "convey" a work means any kind of propagation that
  enables other parties to make or receive copies. Mere interaction with a user through a computer network, with no transfer of a copy, is not
  conveying.»* (grado A/B para el texto; la interpretación es **I**). Esto cierra el límite de conocimiento del borrador anterior.
* **I**: servir HTML/CSS/JS a visitantes desde un hosting **no transmite** copias de libvips a los visitantes. **Hip**: el proveedor de hosting actúa
  como infraestructura del titular y no como tercero receptor; depende del contrato y del proveedor. **L**: no puedo confirmarlo jurídicamente.
* Sí se transmitiría si se entrega a un cliente/tercero el árbol `node_modules`, una imagen de contenedor o un binario con libvips: entonces aplican
  aviso, copia de LGPL/GPL y posibilidad de sustitución de la biblioteca (los paquetes npm son reemplazables y enlazan dinámicamente; sin modificar).
* Modificar o vendorizar libvips queda fuera de esta decisión.

## 6. Qué se pide al titular (REQUIERE TITULAR)

1. **Confirmar la(s) plataforma(s) de despliegue** (os/cpu/libc) y crear `v10/qa/deploy-targets.json` con su nombre y fecha.
2. Con eso, decidir **una** excepción por paquete realmente instalado (p. ej. un solo `@img/sharp-libvips-*`), con `rationale`, `reviewedBy` y
   `reviewedAt`, en `v10/qa/license-exceptions.json`. Condiciones de vigencia: no modificar libvips; no entregar `node_modules`/imagen a terceros sin
   avisos; revisar de nuevo ante cambio mayor de `sharp`/`@img/*` o si se empieza a usar `next/image`.
3. Opcional: `images: { unoptimized: true }` en `next.config.ts` evita que el optimizador de imágenes cargue sharp en ejecución (no elimina el paquete instalado).
4. Si el sitio se entrega empaquetado a terceros, consultar a una persona con competencia legal antes de decidir.

## Fuentes

* SPDX, LGPL-3.0-or-later: https://spdx.org/licenses/LGPL-3.0-or-later.html (A).
* Texto de GPL-3.0 §0 (copia textual): https://chromium.googlesource.com/chromiumos/third_party/coreboot/+/refs/heads/release-R96-14268.B/LICENSES/GPL-3.0-only.txt (A/B, copia).
* `lovell/sharp-libvips`: https://github.com/lovell/sharp-libvips (A). Instalación de sharp: https://sharp.pixelplumbing.com/install (A).
* Datos del repositorio: `package-lock.json`, `v10/evidence/lockfile-optional-inventory.json`.
