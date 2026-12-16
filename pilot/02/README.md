# Piloto 01 · Ronda 2 (prototipos de dirección, no producción)

- `a-visor/index.html` — A 2.0 «Visor» (sha256 `e367c2bf1679e9ba6c64aad2f23a984811601c7185b9c5570f80b4bd8711c153`, 41 220 bytes)
- `c-vecindario/index.html` — C 2.0 «Vecindario» (sha256 `69be10322065a26aceb18debd29f31e5117ec75823a7ba9d9e9e35feb6c4f47c`, 44 603 bytes)
- `fonts/` — fuentes OFL (fontsource 5.3.0): Instrument Serif, Space Grotesk, IBM Plex Mono 500, Newsreader, Inter Tight. Licencias en `../01/directions/fonts/licenses/`; Instrument Serif: SIL OFL 1.1 (paquete `@fontsource/instrument-serif@5.3.0`).
- `tools/build-preview.mjs` — genera las vistas previas (fuentes en base64) para publicarlas como artefactos: `node tools/build-preview.mjs . <salida>`.
- `ART-DIRECTION.md` — dirección artística, auditoría adversarial y diagnóstico.

Dependencias externas: Three.js r128 (cdnjs) y postprocesado `three@0.128.0` (jsDelivr). Sin ellas la página cae a texto.
Ronda 1 (`pilot/01/directions/`) y producción no se tocan.
