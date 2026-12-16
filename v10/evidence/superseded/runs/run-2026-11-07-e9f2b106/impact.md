# Impacto — remediación de V10 (segunda ronda, tras el QA real)

## Alcance
Respecto a la primera ronda, esta ronda toca además código del sitio público: se añade `app/not-found.tsx` (página 404 con enlace de regreso), se elimina una medición síncrona de diseño en `components/ui/HeroTitle.tsx` (la capa del lente permanece oculta hasta `data-ready`) y se añade una regla CSS en `app/globals.css`. No cambia el contenido comercial, los datos de contacto, las rutas existentes ni la dirección artística. En V10 cambian el clasificador de errores (infraestructura frente a sitio), el tratamiento de los hallazgos `incomplete` de axe como pendientes humanos, las pruebas adversariales (T34–T37; T08 deja de depender de la velocidad del equipo), el CI (versión de la acción de atestación) y la documentación de riesgos y licencias.

## Riesgo
Riesgo: crítico
Se sigue tocando el verificador y el CI, clasificados como críticos por ruta. El riesgo para el sitio publicado es bajo a medio: la 404 es una ruta nueva sin efectos sobre otras, y el cambio de HeroTitle altera solo el momento de la primera pintura de la capa decorativa. Los umbrales de rendimiento no se modificaron; el LCP móvil simulado sigue sobre el presupuesto y queda documentado como riesgo abierto, no resuelto.

## Plan de reversión
La rama se revierte con git revert del commit de remediación o descartando la rama local, ya que no hubo push ni merge. El respaldo histórico externo conserva los archivos retirados y las modificaciones previas del árbol con sus hashes. Las skills globales pueden restaurarse con el script de sincronización desde cualquier commit anterior.
