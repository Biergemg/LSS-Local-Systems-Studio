# Banner de consentimiento (`TrackingConsent`) — análisis previo a cualquier cambio

**Estado: ANÁLISIS. No se modificó el banner.** Cualquier cambio queda como **REQUIERE TITULAR** (impacto legal y de producto).
No es asesoría legal; es un análisis de ingeniería con límites declarados. Corte: 2026-11-07.

Etiquetas: **H** hecho verificado en el repo/medición local · **I** inferencia · **Hip** hipótesis · **E** especulación.
Evidencia: **A** oficial/primaria · **C** registro de medición propia (diagnóstico de laboratorio, N pequeño, no certificación).

## 1. Qué hace hoy (H; `components/ui/TrackingConsent.tsx`, `app/globals.css`, `app/layout.tsx`)

* Estado con `useSyncExternalStore`; clave `localStorage` `lss-tracking-consent-v2`; la instantánea de servidor es `pending` (SSR no renderiza nada);
  tras hidratar, si no hay decisión previa, se monta el aviso (`div.privacy-consent`).
* Google Analytics y Meta Pixel **solo se inyectan tras aceptar** (`yes`). Revocar borra cookies y recarga la página.
* CSS (`globals.css` ≈ líneas 206–227 y 424–443): aviso en posición fija y ocultación del botón flotante de WhatsApp mientras el aviso está visible.
* **No existe ninguna prueba automatizada del consentimiento:** `v10/qa/tests/site.spec.mjs` no contiene `consent`, `privacy-consent` ni `lss-tracking`.
  Es la parte legalmente más sensible del sitio y la única sin red de pruebas. (H)

## 2. Relación con el rendimiento móvil (H/C; ver `PERF-DIAGNOSIS.md`)

* En `/`, el elemento LCP es el párrafo del aviso (`body.min-h-full > div.privacy-consent > div > p`), que **solo existe tras la hidratación**.
  Corrida mediana de Lighthouse: LCP 3443 ms = inicio de la tarea larga de hidratación (3061 ms) + su duración (382 ms). (H)
* Visitante nuevo vs recurrente, throttling aplicado (CPU×4, 150 ms, 1,47 Mbps; N=6): LCP de `/` **3372 ms vs 1956 ms**; FCP idéntico (1964 vs 1956 ms).
  El aviso añade ≈1,4 s al LCP de la portada solo a visitantes nuevos. (C)
* Lighthouse siempre carga con perfil limpio ⇒ siempre mide «visitante nuevo». Eso **no es un artefacto**: describe la primera visita real, que es la que ve el aviso. (I)
* **Límite importante:** `/servicios/presencia-digital` también excede el presupuesto móvil (LCP 2909 ms, TBT 305 ms) y allí el aviso **no** es el LCP (es `p.lede`, SSR).
  Cambiar el aviso, por sí solo, **no aprueba** el presupuesto móvil. (H)

## 3. Marco legal (A para el texto; la aplicación es inferencia)

* Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP), reforma publicada en el DOF el 2025-03-20; autoridad: Secretaría
  Anticorrupción y Buen Gobierno. Regla general de consentimiento tácito (art. 7); aviso de privacidad simplificado para recolección por medios electrónicos
  (art. 16). El texto consultado **no contiene reglas explícitas sobre cookies**. (A para el texto; I para su aplicación; verificar la redacción vigente con quien tenga competencia legal.)
* El diseño actual (**opt-in previo**: ningún script de medición antes de «aceptar») es **más estricto** que lo que exige el marco mexicano y es compatible con
  regímenes de opt-in (p. ej. público de la UE bajo ePrivacy/RGPD). (I; **Hip**: relevante solo si el sitio se dirige a ese público.)
* Consecuencia: cualquier opción que conserve «ningún tercero antes del sí» **no reduce** el nivel de cumplimiento actual. Una opción que cargue GA/Meta antes del
  consentimiento **sí lo reduce** y queda descartada.

## 4. Opciones

| Opción | Qué cambia | Efecto esperado en el LCP de `/` (visitante nuevo) | Riesgos | Veredicto |
|---|---|---|---|---|
| **O0** Mantener | Nada | 3,4 s simulado (presupuesto 2,5 s) | El aviso aparece tras hidratar; LCP sobre presupuesto | Línea base honesta |
| **O1** Renderizar el aviso en el HTML del servidor + guion en línea en `<head>` que lee `localStorage` y marca `data-consent` antes del primer pintado; CSS lo oculta a recurrentes. Lógica de GA/Meta **intacta** | El aviso se pinta con el primer contenido, no tras hidratar | **Hip**: se acercaría a los proxys medidos (JS bloqueado 2114 ms; recurrente 1956 ms). **Sin medir**: exige prototipo | Guion en línea (futura CSP), parpadeo si falla el guion, sin JS el aviso es inerte, reabrir contraste/accesibilidad del aviso y el botón de WhatsApp | Mejora real de UX y claridad (aviso visible desde el inicio). **No resuelve** servicios ni TBT. Requiere pruebas de consentimiento previas |
| **O2** Reducir/reubicar el aviso para que deje de ser el LCP | Tamaño, posición o texto | Cambia *qué* elemento es LCP, no la experiencia | **Goodhart**: optimiza el número, no al usuario; puede degradar la legibilidad del aviso | **Rechazada** |
| **O3** Cargar GA/Meta sin esperar | — | — | Reduce el nivel de cumplimiento (§3) | **Rechazada** |

## 5. Condiciones previas si el titular autoriza O1 (no ejecutadas)

1. Escribir primero pruebas E2E de consentimiento sobre el comportamiento **actual** (sin consentimiento: 0 peticiones a `googletagmanager`/`facebook`; aceptar: se cargan y persiste;
   rechazar: no se cargan; revocar: se borran cookies; persistencia entre visitas; botón de WhatsApp oculto mientras el aviso está visible).
2. Prototipo en copia de trabajo; medir con el mismo Lighthouse y laboratorio, sin tocar presupuestos; comparar contra la línea base de `PERF-DIAGNOSIS.md`.
3. Reabrir contraste y accesibilidad del aviso (revisión humana; ver `HUMAN-REVIEW-KIT.md`).
4. El titular firma el cambio; solo entonces se integra y se invalida el QA anterior (cambia el digest de material).

## 6. Decisiones que se piden al titular

* ¿Autoriza prototipar O1 (con pruebas de consentimiento previas)? Sí / No.
* ¿Hay público en la UE u otra jurisdicción con opt-in obligatorio? Define si O0/O1 bastan legalmente. **Revisión legal: titular/abogado.**
