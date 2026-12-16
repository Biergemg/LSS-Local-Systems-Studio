# Afirmaciones operativas pendientes de confirmación

Estado: **pendientes**. Ninguna de las dos se publica en el sitio integrado (`data/claims.ts` es el único punto de control).
Un texto que aparece en el sitio anterior no cuenta como respaldo.

## 1. Cupo de diagnósticos

- **Texto original (sitio anterior):** «Hacemos hasta 10 diagnósticos por semana.» (`CTA_SECTION.micro` en `data/content.ts`, toma final).
- **Hecho verificado:** aparecía solo ahí y en las páginas piloto v1 derivadas del sitio. En el repositorio no hay política de cupo, registro ni documento que la respalde (ver `pilot/01/directions/AUDITORIA.md`).
- **Qué se publica ahora:** nada (se retira la frase). La línea queda: «WhatsApp abre una conversación con LSS; respondemos personalmente.» (esa segunda afirmación tampoco está acreditada en el repositorio; ver «Relacionadas»).
- **Para publicarla:** la titular confirma que el límite es real y lo respalda un documento o registro propio (por ejemplo, una política de cupo semanal). Una cifra distinta de 10 se publica igual, con el mismo respaldo.
- **Alternativas sin promesa nueva si se desea un cierre en esa línea:** ninguna es necesaria; la oferta ya dice «sin costo» y «sin obligación».

## 2. Calendario conectado con confirmación de la cita

- **Texto original (sitio anterior):** «Un botón y un mensaje inicial que ordenan la conversación, y un calendario conectado con confirmación de la cita.» (`SERVICE.items[3].d`; se muestra en la sección «Qué incluye», ítem 04, y en la toma «Agendan»).
- **Hecho verificado:** no hay evidencia en el repositorio de que LSS entregue un calendario conectado ni una confirmación automática de la cita.
- **Qué se publica ahora:** «Un botón y un mensaje inicial que ordenan la conversación. Si ya usas una agenda, tu sitio lleva un botón hacia ella.» Repite lo que las preguntas frecuentes y la página de servicio ya prometen («si usas una agenda, tu sitio lleva un botón hacia ella»); no añade nada.
- **Para publicarla:** la titular describe qué se entrega realmente (qué herramienta de agenda, quién la configura, qué significa «confirmación») y se redacta con ese alcance, por escrito, sin automatismos que no existan.

## Relacionadas, no modificadas (decisión de la titular)

- **La palabra «agenda» como entregable** («WhatsApp y agenda listos», título y descripción del sitio, JSON-LD, pie de página). Si la agenda no es un entregable propio, conviene redactar «tu agenda» como «el botón hacia tu agenda».
- **Imagen 3D de la toma «Agendan»** (`public/visor/engine.js`, rejilla de horarios con una celda que se confirma). Es una metáfora visual aprobada; muestra un horario confirmado. No se cambió por la instrucción de no rediseñar.
- **«Respondemos personalmente».** Promesa operativa sin respaldo en el repositorio; no estaba en la lista de pendientes y no se tocó.
- **«Tu página… en su propio subdominio»** y «hospedaje administrado por LSS»: ofertas del sitio anterior no verificadas en esta revisión.
