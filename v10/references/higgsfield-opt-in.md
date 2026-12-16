# Higgsfield: consentimiento explícito, cero gasto por defecto

**Política única de LSS WEB V10:** Higgsfield es opcional y está **OFF** por defecto. No es una dependencia del perfil cinematográfico ni una condición de calidad. Sin autorización vigente no se instalan herramientas, consultan modelos, ejecutan presets, generan videos, construyen webs, utilizan créditos ni contratan suscripciones.

## Pregunta exacta antes de cualquier uso pertinente

> ¿Quieres que use Higgsfield para esta tarea (puede requerir suscripción o créditos), o lo dejamos y continúo con la arquitectura gold standard de V10?

Si el usuario no responde, dice que no o indica que todavía no puede pagar, **no invocar Higgsfield**. Continuar inmediatamente el proyecto con Agent Skills especializados, activos propios o licenciados, CSS/GSAP/Three.js según necesidad, Blender si está disponible, prototipos privados y QA real. No insistir en cada microtarea: preguntar solo ante una nueva tarea donde aporte valor material.

## Si el usuario autoriza usarlo en la tarea actual

1. Consultar y comunicar precio vigente, diferencia entre suscripción y créditos, estimación de gasto y límite máximo. Si no se conoce el costo, no ejecutar.
2. Exigir consentimiento explícito de la persona usuaria para esa tarea concreta. Para contratar o renovar suscripción exigir consentimiento **separado**, con su propia cita textual.
3. Guardar un registro en el expediente no público, por ejemplo `v10/runs/<id>/higgsfield-consent.json`:

```json
{
  "choice": "use_higgsfield",
  "taskId": "cliente-tarea-especifica",
  "source": "direct-user-message",
  "explicitApproval": true,
  "userQuote": "Sí, autorizo Higgsfield para esta tarea",
  "authorizedAt": "2026-11-14T00:00:00Z",
  "priceChecked": true,
  "maxUsd": 20,
  "subscriptionApproved": false
}
```

4. Antes de CUALQUIER invocación:
   `node v10/scripts/higgsfield-gate.mjs --task <id> --estimated-usd <coste> --decision v10/runs/<id>/higgsfield-consent.json`
   - Para suscripción añadir `--subscription` y registrar además `subscriptionApproved: true` y `subscriptionUserQuote` (cita de autorización separada).
   - Con consentimiento ausente, límite insuficiente, costo desconocido, scope distinto o elección de continuar sin proveedor, código de salida **2**, sin permiso de usar Higgsfield.
   - Código de salida **0** solo autoriza ese uso concreto, bajo el presupuesto declarado.
5. No reutilizar autorizaciones de proyectos o tareas anteriores; no inventar citas ni origen del consentimiento. La autorización caduca a las 72 horas y siempre se limita al identificador de la tarea. Un registro declarativo no prueba criptográficamente que el usuario lo haya escrito.

## Gold standard sin Higgsfield

El proyecto no queda bloqueado por no pagar. El stack de V10 continúa con dirección de arte, especialistas verificados mediante Agent Skills, herramientas locales justificadas, secuencias CSS/GSAP, Three.js/Blender solo cuando aporten valor, accesibilidad, rendimiento y revisión estética independiente. El resultado élite no se declara por poseer tecnología: se verifica frente a piezas y usuarios reales.

## Alcance del control

Agent Skills y este script **no son un sandbox que impida llamadas directas a terceros**. La regla operacional obliga al agente a ejecutar el gate; el control económico definitivo depende de los permisos reales del servicio y de la ausencia de cargos autorizados. No prometer garantías absolutas.
