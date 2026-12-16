# Piloto 01 · Direcciones A, B y C (código fuente)

Rama `pilot/01-cinematic-flagship-20261107`. No toca la web oficial ni `app/`, `components/` ni `data/`. Sin push, merge ni despliegue.

## Qué hay aquí

| Ruta | Contenido |
|---|---|
| `_v1-publicado/{a,b,c}.html` | Originales, byte a byte, tal como se publicaron en la vista privada de la entrega 1. No se editan. Hashes en `_v1-publicado/SHA256SUMS.txt`. |
| `a-plano-secuencia/index.html` | Dirección A, versión vigente (v2). |
| `b-tres-tomas/index.html` | Dirección B, versión vigente (v2). |
| `c-luz-encendida/index.html` | Dirección C, versión vigente (v2). |
| `fonts/` | Fuentes autoalojadas (SIL OFL 1.1) con `SHA256SUMS.txt` y licencias en `fonts/licenses/`. |
| `tools/` | Scripts que reproducen v2 a partir de v1 y generan las vistas previas. |
| `AUDITORIA.md` | Mediciones, observaciones verificables y juicios estéticos, separados. |

Las tres páginas son HTML, CSS y JavaScript sin dependencias ni compilación. Abre cualquier `index.html` por HTTP (por ejemplo `python -m http.server` en esta carpeta y `/a-plano-secuencia/index.html`) para que `../fonts/` cargue.

Procedencia: las tres existían solo como páginas de la vista privada de la entrega 1. Sus fuentes se recuperaron de los archivos exactos que se habían publicado (no se reconstruyeron) y su hash coincide con el que se calculó al publicarlos.

## De v1 a v2 (`tools/patch-v1-to-v2.mjs`)

Cambios, todos aplicados por el script y verificables con `diff`:

1. Google Fonts se sustituye por `@font-face` locales (A: Space Grotesk, Inter Tight, IBM Plex Mono; B: Archivo, Inter Tight; C: Newsreader, Inter Tight). En la primera revisión las fuentes de Google no cargaron y se veían las de respaldo.
2. Se elimina «Hacemos hasta 10 diagnósticos por semana.» (ver `AUDITORIA.md`, sección Oferta comercial).
3. `color-scheme` pasa a `:root` (A y C).
4. A: se quita `will-change:transform` de `.world`, que rasterizaba la escena a escala 1 y la ampliaba (texto borroso y costuras de 1 px en los bordes).
5. B: el titular ocupa el ancho completo del encabezado, porque con Archivo condensada real ocupaba cinco líneas en la columna estrecha.

Nada más cambia: diseño, textos, animaciones, interacciones y comportamiento responsive son los de v1.

## Reproducir

```
node tools/fetch-fonts.mjs .            # descarga fontsource 5.3.0 (versión exacta) y copia los woff2
node tools/patch-v1-to-v2.mjs .         # v1 -> v2
node tools/build-preview.mjs . ../_preview-build        # páginas de vista previa (fuentes en base64, sin <html>)
node tools/build-preview.mjs . ../_preview-build full   # documentos completos para los marcos del comparador
```

Comprobación hecha el 2026-11-07: los scripts se ejecutaron en dos entornos distintos (nube y este equipo) con resultados idénticos byte a byte.

| Archivo | SHA-256 |
|---|---|
| `a-plano-secuencia/index.html` | `71db1ccafb19fda5b8d0f8a78d2ec35983ae703109a057f7a14e104a688e9281` |
| `b-tres-tomas/index.html` | `81c9f484c2e26653eeb2f904fc7199b9f01a03c78451e91ce2f649b0edc8c846` |
| `c-luz-encendida/index.html` | `c2c677a5a0f798f2a70c18d4189f3c451dfdf774cbe889142fe2716de288cac3` |
| vista previa A (`a.html`) | `213cd8258926f5cddf7f9c2f12357e3630f5e2efad17d2140bcaeef69a86ab40` |
| vista previa B (`b.html`) | `0e18586511e8164f39d02ba4245a60813a810253660d10497d5eb0e7de26a10d` |
| vista previa C (`c.html`) | `8404df4c2bdcd6994519abb3956ccb7d22890d68735988c8dbbacb22553485f9` |

`.gitattributes` desactiva la conversión de saltos de línea en esta carpeta para que los hashes sigan siendo verificables.

## Vistas previas privadas (7 nov 2026)

Son artefactos privados: solo los abre quien tenga acceso desde el menú Compartir.

- A: https://claude.ai/artifact/9GeGDsquSyP7owDwTwkLhc
- B: https://claude.ai/artifact/TPkchySTwHNJbYjR8Z56wh
- C: https://claude.ai/artifact/Peq3MjCFpW6HijvbAhQr7E
- Comparador (escritorio y móvil, con mediciones): https://claude.ai/artifact/97NAzjCcUCWoh37Dp8q6TT

Las vistas previas llevan las fuentes incrustadas en base64 porque la plataforma bloquea cualquier otro origen de fuentes; el código del repositorio las carga como archivos.
