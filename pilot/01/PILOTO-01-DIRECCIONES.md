# Piloto 01 — LSS Web V10 / Cinematic Flagship — Entrega 1 (tres direcciones)

Fecha: 2026-11-07. Rama: `pilot/01-cinematic-flagship-20261107`. Reversión: etiqueta `pre-piloto-01-20261107` (commit `e3628c4`). Producción no modificada.

## Ruta de reversión
- Descartar el piloto: `git switch feat/lss-web-v10-hardening-20261106` (la rama del piloto queda intacta para consulta).
- Volver al punto previo exacto: `git switch --detach pre-piloto-01-20261107`.
- Nada se ha publicado, empujado ni desplegado.

## Dónde están los prototipos
Actualizado en la entrega 2: el código fuente de las tres direcciones está en `pilot/01/directions/` (originales byte a byte en `_v1-publicado/`, versiones corregidas en `a-plano-secuencia/`, `b-tres-tomas/`, `c-luz-encendida/`). Ver `pilot/01/directions/README.md` y `AUDITORIA.md`. La versión de esta entrega 1 decía que las fuentes no se habían copiado; ya no es cierto.

## Auditoría del sitio actual (hechos del repositorio)
- Identidad: negro técnico, blanco estructural, verde señal `#00ff88` solo como indicador; 90° y 45°, sin curvas, degradados ni sombras; logotipo = cuatro esquinas de encuadre + línea de señal en L; Space Grotesk + Inter Tight.
- Propuesta: sitio, página del servicio principal, Google coherente, WhatsApp y agenda, dominio/hospedaje/correo, para clínicas y negocios por cita; diagnóstico sin costo por WhatsApp (+52 833 326 3389). Sin precios, garantías de resultado ni casos publicados (`data/content.ts`).
- Estructura: hero → statement (3 pasos) → servicio (5) → proceso (4 + 3 garantías) → CTA → FAQ (5) → footer; página de servicio `/servicios/presencia-digital`.
- Inferencia: la secuencia buscar→entender→escribir→agendar se explica pero no se vive; el logotipo es un visor y no se usa como cámara; «Local» no tiene expresión visual.
- Para confirmar con el titular: «Hacemos hasta 10 diagnósticos por semana» está en `data/content.ts:102` (sitio actual). Entrega 2: en el repositorio no hay política de cupo, registro ni documento que lo respalde (los términos dicen que no hay reserva de capacidad); se retiró de los tres prototipos y sigue en el sitio actual, sin tocar. El aviso de consentimiento (`TrackingConsent`) debe conservarse; cualquier cambio es REQUIERE TITULAR.

## Referencias (grado C, autodeclaradas; sesgo de supervivencia)
- Lusion (Medium): prototipa antes de producir; descarta ideas inviables; optimiza tiempo real desde el inicio.
- Basement Studio (Codrops): concepto nacido del objeto (la tipografía); movimiento 2D; rendimiento como parte del diseño.
- Immersive Garden (Awwwards): recorrido narrativo tras bambalinas; 3D con coste de GPU controlado.
Decisiones derivadas: concepto desde lo que LSS hace, tecnología después, sin WebGL salvo que aporte. Evidencia de que alguna dirección convierta más: insuficiente.

## Las tres direcciones
- A · Plano secuencia (oscura; scroll): el visor del logotipo es la cámara; una toma; 27 KB, vanilla, ~81 líneas JS.
- B · Tres tomas (papel claro; interactiva): las tres pruebas del diagnóstico como claqueta/cuenta de 5 s; arma el mensaje de WhatsApp; 22 KB, ~55 líneas JS.
- C · Luz encendida (noche; exploración): ciudad extruida a 45°, buscar con una luz; color = estado; canvas 2D; 25 KB, ~151 líneas JS; redefine paleta y tipografía.

## Comparación (juicio del autor; sin evaluación independiente)
| Criterio | A | B | C |
|---|---|---|---|
| Originalidad | Media-alta | Alta | Media |
| Composición | Alta | Alta | Media-alta |
| Cinematografía | Alta | Media | Alta |
| Claridad comercial | Alta | Alta | Media |
| Accesibilidad | Media-alta | Alta | Media-alta |
| Coste técnico | Bajo-medio | Bajo | Medio |

## Recomendación
Sustituida en la entrega 2: no se elige dirección; la valoración artística condicional está en `pilot/01/directions/AUDITORIA.md`. Selección final: titular.

## Límites
Verificado en Chromium 1440 y 390 px, sin errores de consola ni desbordes. Las fuentes de Google no cargaron en el entorno de prueba de la entrega 1; corregido en la entrega 2 con fuentes autoalojadas (SIL OFL 1.1). Sin QA de V10, sin revisión humana de accesibilidad, sin medición de rendimiento real. El LCP de A es una hipótesis.
