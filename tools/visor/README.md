# tools/visor

Herramientas para regenerar, de forma reproducible, los archivos generados de `public/visor/` (ver `docs/INTEGRACION-VISOR.md`):

- `build-three.mjs` — concatena three r128 + complementos usados (MIT) en `public/visor/three-bundle.js`.
- `port-engine.mjs` — porta el motor de `pilot/03/a-visor-21/index.html` a `public/visor/engine.js` (cada reemplazo debe coincidir exactamente una vez; si el piloto cambia, falla en vez de generar algo distinto).
- `capture-posters.mjs` — genera los carteles de respaldo con el motor real.

No forman parte del build del sitio.
